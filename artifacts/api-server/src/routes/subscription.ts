import { Router } from 'express';
import { authMiddleware } from '../middlewares/auth';
import prisma from '../lib/prisma';

const router = Router();

router.get('/status', authMiddleware, async (req: any, res, next) => {
  try {
    const business = await prisma.business.findUnique({ where: { ownerId: req.userId }, include: { subscription: true } });
    res.json({ success: true, data: business?.subscription || null });
  } catch (e) { next(e); }
});

router.get('/plans', async (req: any, res, next) => {
  try {
    const settings = await prisma.platformSettings.findUnique({ where: { id: 'singleton' } });
    res.json({ success: true, data: { registrationFee: settings?.registrationFee || 50000, monthlyFee: settings?.monthlyFee || 10000, featuredFee: settings?.featuredFee || 25000, bulk3Discount: settings?.bulk3Discount || 5, bulk6Discount: settings?.bulk6Discount || 10, bulk12Discount: settings?.bulk12Discount || 20, currency: settings?.currency || 'NGN' } });
  } catch (e) { next(e); }
});

router.post('/cancel', authMiddleware, async (req: any, res, next) => {
  try {
    const business = await prisma.business.findUnique({ where: { ownerId: req.userId } });
    if (!business) return res.status(404).json({ success: false, message: 'Business not found' });
    await prisma.subscription.update({ where: { businessId: business.id }, data: { autoRenew: false, cancelledAt: new Date() } });
    res.json({ success: true });
  } catch (e) { next(e); }
});

export default router;
