import { Router } from 'express';
import { authMiddleware } from '../middlewares/auth';
import { AppError } from '../middlewares/errorHandler';
import prisma from '../lib/prisma';

const router = Router();

router.post('/', authMiddleware, async (req: any, res, next) => {
  try {
    const business = await prisma.business.findUnique({ where: { ownerId: req.userId } });
    if (!business) throw new AppError('Business not found', 404);
    const product = await prisma.product.create({ data: { ...req.body, businessId: business.id } });
    res.status(201).json({ success: true, data: product });
  } catch (e) { next(e); }
});

router.put('/:id', authMiddleware, async (req: any, res, next) => {
  try {
    const product = await prisma.product.findUnique({ where: { id: req.params.id }, include: { business: true } });
    if (!product) throw new AppError('Product not found', 404);
    if (product.business.ownerId !== req.userId) throw new AppError('Unauthorized', 403);
    const updated = await prisma.product.update({ where: { id: req.params.id }, data: req.body });
    res.json({ success: true, data: updated });
  } catch (e) { next(e); }
});

router.delete('/:id', authMiddleware, async (req: any, res, next) => {
  try {
    const product = await prisma.product.findUnique({ where: { id: req.params.id }, include: { business: true } });
    if (!product) throw new AppError('Product not found', 404);
    if (product.business.ownerId !== req.userId) throw new AppError('Unauthorized', 403);
    await prisma.product.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (e) { next(e); }
});

export default router;
