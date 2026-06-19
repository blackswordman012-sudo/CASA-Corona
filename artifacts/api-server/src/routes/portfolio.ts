import { Router } from 'express';
import { authMiddleware } from '../middlewares/auth';
import { AppError } from '../middlewares/errorHandler';
import prisma from '../lib/prisma';

const router = Router();

router.post('/', authMiddleware, async (req: any, res, next) => {
  try {
    const business = await prisma.business.findUnique({ where: { ownerId: req.userId } });
    if (!business) throw new AppError('Business not found', 404);
    const item = await prisma.portfolioItem.create({ data: { ...req.body, businessId: business.id } });
    res.status(201).json({ success: true, data: item });
  } catch (e) { next(e); }
});

router.delete('/:id', authMiddleware, async (req: any, res, next) => {
  try {
    const item = await prisma.portfolioItem.findUnique({ where: { id: req.params.id }, include: { business: true } });
    if (!item) throw new AppError('Item not found', 404);
    if (item.business.ownerId !== req.userId) throw new AppError('Unauthorized', 403);
    await prisma.portfolioItem.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (e) { next(e); }
});

export default router;
