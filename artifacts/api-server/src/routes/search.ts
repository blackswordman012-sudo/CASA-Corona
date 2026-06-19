import { Router } from 'express';
import prisma from '../lib/prisma';

const router = Router();

router.get('/', async (req: any, res, next) => {
  try {
    const { q, category, city, state, page = 1, limit = 20 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);
    const where: any = { status: 'APPROVED' };
    if (q) where.OR = [
      { name: { contains: q, mode: 'insensitive' } },
      { description: { contains: q, mode: 'insensitive' } },
      { shortBio: { contains: q, mode: 'insensitive' } },
    ];
    if (category) where.category = { slug: category };
    if (city) where.city = { contains: city, mode: 'insensitive' };
    if (state) where.state = { contains: state, mode: 'insensitive' };
    const [data, total] = await Promise.all([
      prisma.business.findMany({ where, skip, take: Number(limit), include: { category: true, reviews: { select: { rating: true } }, _count: { select: { reviews: true } } }, orderBy: [{ featured: 'desc' }, { createdAt: 'desc' }] }),
      prisma.business.count({ where }),
    ]);
    const result = data.map(b => {
      const avg = b.reviews.length ? b.reviews.reduce((a, r) => a + r.rating, 0) / b.reviews.length : 0;
      return { ...b, rating: Math.round(avg * 10) / 10, reviewCount: b.reviews.length, reviews: undefined };
    });
    res.json({ success: true, data: result, total, page: Number(page), perPage: Number(limit) });
  } catch (e) { next(e); }
});

router.get('/suggestions', async (req: any, res, next) => {
  try {
    const { q } = req.query;
    if (!q || (q as string).length < 2) return res.json({ success: true, data: [] });
    const businesses = await prisma.business.findMany({
      where: { status: 'APPROVED', OR: [{ name: { contains: q as string, mode: 'insensitive' } }, { city: { contains: q as string, mode: 'insensitive' } }] },
      select: { name: true, slug: true, city: true, category: { select: { name: true } } },
      take: 8,
    });
    res.json({ success: true, data: businesses });
  } catch (e) { next(e); }
});

export default router;
