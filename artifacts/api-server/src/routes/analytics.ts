import { Router } from 'express';
import { authMiddleware } from '../middlewares/auth';
import prisma from '../lib/prisma';

const router = Router();

router.get('/vendor', authMiddleware, async (req: any, res, next) => {
  try {
    const business = await prisma.business.findUnique({
      where: { ownerId: req.userId },
      include: {
        _count: { select: { reviews: true, followers: true, leads: true, products: true, services: true } },
        reviews: { select: { rating: true } },
        leads: { orderBy: { createdAt: 'desc' }, take: 30 },
      },
    });
    if (!business) return res.json({ success: true, data: null });
    const avgRating = business.reviews.length ? business.reviews.reduce((a, r) => a + r.rating, 0) / business.reviews.length : 0;
    const leadsByType = business.leads.reduce((acc: any, lead) => {
      acc[lead.type] = (acc[lead.type] || 0) + 1;
      return acc;
    }, {});
    res.json({ success: true, data: { business: { id: business.id, name: business.name, status: business.status }, counts: business._count, avgRating: Math.round(avgRating * 10) / 10, leadsByType } });
  } catch (e) { next(e); }
});

export default router;
