import { Router } from 'express';
import { authMiddleware } from '../middlewares/auth';
import { requireAdmin, requireModerator } from '../middlewares/roleCheck';
import prisma from '../lib/prisma';

const router = Router();

router.get('/dashboard', authMiddleware, requireModerator, async (req: any, res, next) => {
  try {
    const [totalUsers, totalBusinesses, pendingApprovals, totalPayments, activeSubscriptions] = await Promise.all([
      prisma.user.count({ where: { deletedAt: null } }),
      prisma.business.count(),
      prisma.business.count({ where: { status: 'PENDING' } }),
      prisma.payment.aggregate({ _sum: { amount: true }, where: { status: 'SUCCESS' } }),
      prisma.subscription.count({ where: { status: 'ACTIVE' } }),
    ]);
    const recentBusinesses = await prisma.business.findMany({ orderBy: { createdAt: 'desc' }, take: 5, include: { category: true, owner: { select: { email: true } } } });
    res.json({ success: true, data: { totalUsers, totalBusinesses, pendingApprovals, totalRevenue: totalPayments._sum.amount || 0, activeSubscriptions, recentBusinesses } });
  } catch (e) { next(e); }
});

router.get('/approvals', authMiddleware, requireModerator, async (req: any, res, next) => {
  try {
    const businesses = await prisma.business.findMany({
      where: { status: 'PENDING' },
      include: { category: true, owner: { select: { firstName: true, lastName: true, email: true, phone: true } } },
      orderBy: { createdAt: 'asc' },
    });
    res.json({ success: true, data: businesses });
  } catch (e) { next(e); }
});

router.get('/businesses', authMiddleware, requireModerator, async (req: any, res, next) => {
  try {
    const { status, page = 1, limit = 20, search } = req.query;
    const where: any = {};
    if (status) where.status = status;
    if (search) where.OR = [{ name: { contains: search, mode: 'insensitive' } }, { email: { contains: search, mode: 'insensitive' } }];
    const [data, total] = await Promise.all([
      prisma.business.findMany({ where, skip: (Number(page) - 1) * Number(limit), take: Number(limit), include: { category: true, owner: { select: { email: true } }, subscription: true, _count: { select: { reviews: true, followers: true } } }, orderBy: { createdAt: 'desc' } }),
      prisma.business.count({ where }),
    ]);
    res.json({ success: true, data, total, page: Number(page), perPage: Number(limit) });
  } catch (e) { next(e); }
});

router.get('/users', authMiddleware, requireAdmin, async (req: any, res, next) => {
  try {
    const { page = 1, limit = 20, search, role } = req.query;
    const where: any = { deletedAt: null };
    if (role) where.role = role;
    if (search) where.OR = [{ email: { contains: search, mode: 'insensitive' } }, { firstName: { contains: search, mode: 'insensitive' } }, { lastName: { contains: search, mode: 'insensitive' } }];
    const [data, total] = await Promise.all([
      prisma.user.findMany({ where, skip: (Number(page) - 1) * Number(limit), take: Number(limit), select: { id: true, email: true, firstName: true, lastName: true, role: true, avatar: true, city: true, state: true, createdAt: true, lastLoginAt: true, business: { select: { id: true, name: true, status: true } } }, orderBy: { createdAt: 'desc' } }),
      prisma.user.count({ where }),
    ]);
    res.json({ success: true, data, total, page: Number(page), perPage: Number(limit) });
  } catch (e) { next(e); }
});

router.put('/users/:id/role', authMiddleware, requireAdmin, async (req: any, res, next) => {
  try {
    const { role } = req.body;
    const user = await prisma.user.update({ where: { id: req.params.id }, data: { role } });
    res.json({ success: true, data: user });
  } catch (e) { next(e); }
});

router.post('/feature/:id', authMiddleware, requireAdmin, async (req: any, res, next) => {
  try {
    await prisma.business.update({ where: { id: req.params.id }, data: { featured: true } });
    res.json({ success: true });
  } catch (e) { next(e); }
});

router.delete('/feature/:id', authMiddleware, requireAdmin, async (req: any, res, next) => {
  try {
    await prisma.business.update({ where: { id: req.params.id }, data: { featured: false } });
    res.json({ success: true });
  } catch (e) { next(e); }
});

router.get('/payments', authMiddleware, requireAdmin, async (req: any, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const [data, total] = await Promise.all([
      prisma.payment.findMany({ skip: (Number(page) - 1) * Number(limit), take: Number(limit), include: { business: { select: { name: true, slug: true } } }, orderBy: { createdAt: 'desc' } }),
      prisma.payment.count(),
    ]);
    res.json({ success: true, data, total, page: Number(page), perPage: Number(limit) });
  } catch (e) { next(e); }
});

export default router;
