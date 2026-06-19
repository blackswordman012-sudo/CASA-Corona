import { Router } from 'express';
import { authMiddleware } from '../middlewares/auth';
import { requireAdmin } from '../middlewares/roleCheck';
import { AppError } from '../middlewares/errorHandler';
import prisma from '../lib/prisma';

const router = Router();

router.get('/', async (req: any, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      where: { isActive: true },
      include: { _count: { select: { businesses: { where: { status: 'APPROVED' } } } } },
      orderBy: { order: 'asc' },
    });
    res.json({ success: true, data: categories });
  } catch (e) { next(e); }
});

router.post('/', authMiddleware, requireAdmin, async (req: any, res, next) => {
  try {
    const category = await prisma.category.create({ data: req.body });
    res.status(201).json({ success: true, data: category });
  } catch (e) { next(e); }
});

router.put('/:id', authMiddleware, requireAdmin, async (req: any, res, next) => {
  try {
    const category = await prisma.category.update({ where: { id: req.params.id }, data: req.body });
    res.json({ success: true, data: category });
  } catch (e) { next(e); }
});

router.delete('/:id', authMiddleware, requireAdmin, async (req: any, res, next) => {
  try {
    await prisma.category.update({ where: { id: req.params.id }, data: { isActive: false } });
    res.json({ success: true });
  } catch (e) { next(e); }
});

export default router;
