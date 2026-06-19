import { Router } from 'express';
import { authMiddleware } from '../middlewares/auth';
import prisma from '../lib/prisma';

const router = Router();

router.get('/', authMiddleware, async (req: any, res, next) => {
  try {
    const follows = await prisma.follow.findMany({
      where: { userId: req.userId },
      include: { business: { include: { category: true, reviews: { select: { rating: true } }, _count: { select: { reviews: true, followers: true } } } } },
      orderBy: { createdAt: 'desc' },
    });
    const result = follows.map(f => {
      const b = f.business;
      const avg = b.reviews.length ? b.reviews.reduce((a, r) => a + r.rating, 0) / b.reviews.length : 0;
      return { ...b, rating: Math.round(avg * 10) / 10, reviews: undefined, followedAt: f.createdAt };
    });
    res.json({ success: true, data: result });
  } catch (e) { next(e); }
});

export default router;
