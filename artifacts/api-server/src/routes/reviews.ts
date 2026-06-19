import { Router } from 'express';
import { authMiddleware, optionalAuth } from '../middlewares/auth';
import { AppError } from '../middlewares/errorHandler';
import prisma from '../lib/prisma';

const router = Router();

router.get('/', optionalAuth, async (req: any, res, next) => {
  try {
    const { businessId, page = 1, limit = 20 } = req.query;
    if (!businessId) throw new AppError('businessId required', 400);
    const [data, total] = await Promise.all([
      prisma.review.findMany({
        where: { businessId: businessId as string, visible: true },
        include: { user: { select: { firstName: true, lastName: true, avatar: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (Number(page) - 1) * Number(limit),
        take: Number(limit),
      }),
      prisma.review.count({ where: { businessId: businessId as string, visible: true } }),
    ]);
    res.json({ success: true, data, total });
  } catch (e) { next(e); }
});

router.post('/', authMiddleware, async (req: any, res, next) => {
  try {
    const { businessId, rating, title, text, images } = req.body;
    const existing = await prisma.review.findFirst({ where: { userId: req.userId, businessId } });
    if (existing) throw new AppError('You already reviewed this business', 409);
    const review = await prisma.review.create({
      data: { userId: req.userId, businessId, rating, title, text, images: images || [] },
      include: { user: { select: { firstName: true, lastName: true, avatar: true } } },
    });
    res.status(201).json({ success: true, data: review });
  } catch (e) { next(e); }
});

router.put('/:id', authMiddleware, async (req: any, res, next) => {
  try {
    const review = await prisma.review.findUnique({ where: { id: req.params.id } });
    if (!review) throw new AppError('Review not found', 404);
    if (review.userId !== req.userId && !['ADMIN', 'SUPER_ADMIN'].includes(req.userRole)) throw new AppError('Unauthorized', 403);
    const updated = await prisma.review.update({ where: { id: req.params.id }, data: req.body });
    res.json({ success: true, data: updated });
  } catch (e) { next(e); }
});

router.delete('/:id', authMiddleware, async (req: any, res, next) => {
  try {
    const review = await prisma.review.findUnique({ where: { id: req.params.id } });
    if (!review) throw new AppError('Review not found', 404);
    if (review.userId !== req.userId && !['ADMIN', 'SUPER_ADMIN'].includes(req.userRole)) throw new AppError('Unauthorized', 403);
    await prisma.review.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (e) { next(e); }
});

router.post('/:id/reply', authMiddleware, async (req: any, res, next) => {
  try {
    const { reply } = req.body;
    const review = await prisma.review.findUnique({ where: { id: req.params.id }, include: { business: true } });
    if (!review) throw new AppError('Review not found', 404);
    if (review.business.ownerId !== req.userId) throw new AppError('Unauthorized', 403);
    const updated = await prisma.review.update({ where: { id: req.params.id }, data: { vendorReply: reply, vendorReplyAt: new Date() } });
    res.json({ success: true, data: updated });
  } catch (e) { next(e); }
});

router.get('/my', authMiddleware, async (req: any, res, next) => {
  try {
    const reviews = await prisma.review.findMany({
      where: { userId: req.userId },
      include: { business: { select: { name: true, slug: true, logo: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, data: reviews });
  } catch (e) { next(e); }
});

export default router;
