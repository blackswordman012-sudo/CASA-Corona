import { Router } from 'express';
import { authMiddleware } from '../middlewares/auth';
import prisma from '../lib/prisma';

const router = Router();

router.get('/', authMiddleware, async (req: any, res, next) => {
  try {
    const savedItems = await prisma.savedItem.findMany({
      where: { userId: req.userId },
      orderBy: { createdAt: 'desc' },
    });
    const businessIds = savedItems.filter(s => s.itemType === 'business').map(s => s.itemId);
    const businesses = await prisma.business.findMany({
      where: { id: { in: businessIds } },
      include: { category: true, reviews: { select: { rating: true } }, _count: { select: { reviews: true } } },
    });
    const result = businesses.map(b => {
      const avg = b.reviews.length ? b.reviews.reduce((a, r) => a + r.rating, 0) / b.reviews.length : 0;
      return { ...b, rating: Math.round(avg * 10) / 10, reviews: undefined };
    });
    res.json({ success: true, data: result });
  } catch (e) { next(e); }
});

export default router;
