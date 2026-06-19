import { Router } from 'express';
import { authMiddleware } from '../middlewares/auth';
import { AppError } from '../middlewares/errorHandler';
import prisma from '../lib/prisma';
import axios from 'axios';
import crypto from 'crypto';

const router = Router();
const PAYSTACK_BASE = 'https://api.paystack.co';
const paystackHeaders = () => ({ Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`, 'Content-Type': 'application/json' });

router.post('/initialize-registration', authMiddleware, async (req: any, res, next) => {
  try {
    const { businessId } = req.body;
    const business = await prisma.business.findUnique({ where: { id: businessId }, include: { owner: true } });
    if (!business) throw new AppError('Business not found', 404);
    const settings = await prisma.platformSettings.findUnique({ where: { id: 'singleton' } });
    const amount = settings?.registrationFee || 50000;
    const response = await axios.post(`${PAYSTACK_BASE}/transaction/initialize`, {
      email: business.owner.email,
      amount: Math.round(amount * 100).toString(),
      callback_url: `${process.env.FRONTEND_URL}/payment/callback`,
      metadata: { type: 'REGISTRATION', businessId },
    }, { headers: paystackHeaders() });
    const payment = await prisma.payment.create({
      data: { businessId, type: 'REGISTRATION', amount, status: 'PENDING', paystackRef: response.data.data.reference, description: 'Registration fee' },
    });
    res.json({ success: true, data: { reference: response.data.data.reference, authorizationUrl: response.data.data.authorization_url, paymentId: payment.id } });
  } catch (e) { next(e); }
});

router.post('/initialize-subscription', authMiddleware, async (req: any, res, next) => {
  try {
    const { businessId, months = 1, tier = 'BASIC' } = req.body;
    const business = await prisma.business.findUnique({ where: { id: businessId }, include: { owner: true } });
    if (!business) throw new AppError('Business not found', 404);
    const settings = await prisma.platformSettings.findUnique({ where: { id: 'singleton' } });
    const baseFee = tier === 'FEATURED' ? (settings?.featuredFee || 25000) : (settings?.monthlyFee || 10000);
    let discountPercent = 0;
    if (months === 3) discountPercent = settings?.bulk3Discount || 5;
    else if (months === 6) discountPercent = settings?.bulk6Discount || 10;
    else if (months === 12) discountPercent = settings?.bulk12Discount || 20;
    const subtotal = baseFee * months;
    const discount = (subtotal * discountPercent) / 100;
    const total = subtotal - discount;
    const response = await axios.post(`${PAYSTACK_BASE}/transaction/initialize`, {
      email: business.owner.email,
      amount: Math.round(total * 100).toString(),
      callback_url: `${process.env.FRONTEND_URL}/payment/callback`,
      metadata: { type: tier === 'FEATURED' ? 'FEATURED' : 'SUBSCRIPTION', businessId, months, tier },
    }, { headers: paystackHeaders() });
    const payment = await prisma.payment.create({
      data: { businessId, type: tier === 'FEATURED' ? 'FEATURED' : (months > 1 ? 'RENEWAL' : 'SUBSCRIPTION'), amount: total, status: 'PENDING', paystackRef: response.data.data.reference, description: `${tier} subscription for ${months} month(s)` },
    });
    res.json({ success: true, data: { reference: response.data.data.reference, authorizationUrl: response.data.data.authorization_url, paymentId: payment.id, amount: total, discount, discountPercent } });
  } catch (e) { next(e); }
});

router.get('/verify/:reference', authMiddleware, async (req: any, res, next) => {
  try {
    const response = await axios.get(`${PAYSTACK_BASE}/transaction/verify/${req.params.reference}`, { headers: paystackHeaders() });
    const payment = await prisma.payment.findUnique({ where: { paystackRef: req.params.reference } });
    if (!payment) throw new AppError('Payment not found', 404);
    if (response.data.data.status === 'success' && payment.status === 'PENDING') {
      await prisma.payment.update({ where: { id: payment.id }, data: { status: 'SUCCESS', paidAt: new Date(), paystackData: response.data.data } });
      const metadata = response.data.data.metadata || {};
      if (payment.type === 'REGISTRATION') {
        const now = new Date(); const endDate = new Date(now); endDate.setMonth(endDate.getMonth() + 1);
        await prisma.business.update({ where: { id: payment.businessId! }, data: { status: 'APPROVED', verified: true, approvedAt: now } });
        await prisma.subscription.upsert({ where: { businessId: payment.businessId! }, update: { status: 'ACTIVE', startDate: now, endDate, tier: 'BASIC' }, create: { businessId: payment.businessId!, tier: 'BASIC', status: 'ACTIVE', startDate: now, endDate, months: 1, amountPaid: payment.amount } });
      } else if (['SUBSCRIPTION', 'RENEWAL'].includes(payment.type)) {
        const months = metadata.months || 1;
        const now = new Date(); const endDate = new Date(now); endDate.setMonth(endDate.getMonth() + months);
        await prisma.subscription.upsert({ where: { businessId: payment.businessId! }, update: { status: 'ACTIVE', endDate, months, amountPaid: { increment: payment.amount } }, create: { businessId: payment.businessId!, tier: 'BASIC', status: 'ACTIVE', startDate: now, endDate, months, amountPaid: payment.amount } });
      } else if (payment.type === 'FEATURED') {
        const months = metadata.months || 1;
        const endDate = new Date(); endDate.setMonth(endDate.getMonth() + months);
        await prisma.subscription.update({ where: { businessId: payment.businessId! }, data: { tier: 'FEATURED', endDate } });
        await prisma.business.update({ where: { id: payment.businessId! }, data: { featured: true } });
      }
    }
    res.json({ success: true, data: response.data.data });
  } catch (e) { next(e); }
});

router.get('/history', authMiddleware, async (req: any, res, next) => {
  try {
    const business = await prisma.business.findUnique({ where: { ownerId: req.userId } });
    const payments = await prisma.payment.findMany({ where: { businessId: business?.id }, orderBy: { createdAt: 'desc' } });
    res.json({ success: true, data: payments });
  } catch (e) { next(e); }
});

router.post('/webhook', async (req: any, res, next) => {
  try {
    const hash = crypto.createHmac('sha512', process.env.PAYSTACK_WEBHOOK_SECRET || '').update(JSON.stringify(req.body)).digest('hex');
    if (hash !== req.headers['x-paystack-signature']) return res.status(400).json({ success: false });
    if (req.body.event === 'charge.success') {
      const payment = await prisma.payment.findUnique({ where: { paystackRef: req.body.data.reference } });
      if (payment && payment.status === 'PENDING') {
        await prisma.payment.update({ where: { id: payment.id }, data: { status: 'SUCCESS', paidAt: new Date(), paystackData: req.body.data } });
      }
    }
    res.json({ received: true });
  } catch (e) { next(e); }
});

export default router;
