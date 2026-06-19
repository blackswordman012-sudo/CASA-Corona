import { Router } from 'express';
import { authMiddleware, optionalAuth } from '../middlewares/auth';
import { requireAdmin } from '../middlewares/roleCheck';
import { slugify } from '../lib/slugify';
import { AppError } from '../middlewares/errorHandler';
import prisma from '../lib/prisma';

const router = Router();

const businessInclude = {
  category: true,
  owner: { select: { firstName: true, lastName: true, avatar: true } },
  reviews: { select: { rating: true } },
  _count: { select: { reviews: true, services: true, products: true, portfolio: true, followers: true } },
};

function calcRating(reviews: { rating: number }[]) {
  if (!reviews.length) return 0;
  return Math.round((reviews.reduce((a, r) => a + r.rating, 0) / reviews.length) * 10) / 10;
}

router.get('/', optionalAuth, async (req: any, res, next) => {
  try {
    const { category, city, state, search, featured, verified, sortBy, page = 1, limit = 20 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);
    const where: any = { status: 'APPROVED' };
    if (category) where.category = { slug: category };
    if (city) where.city = { equals: city, mode: 'insensitive' };
    if (state) where.state = { equals: state, mode: 'insensitive' };
    if (featured === 'true') where.featured = true;
    if (verified === 'true') where.verified = true;
    if (search) where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
      { city: { contains: search, mode: 'insensitive' } },
    ];
    const orderBy: any = sortBy === 'name' ? [{ name: 'asc' }] : [{ featured: 'desc' }, { createdAt: 'desc' }];
    const [data, total] = await Promise.all([
      prisma.business.findMany({ where, orderBy, skip, take: Number(limit), include: businessInclude }),
      prisma.business.count({ where }),
    ]);
    const result = data.map(b => ({ ...b, rating: calcRating(b.reviews), reviewCount: b.reviews.length, reviews: undefined }));
    res.json({ success: true, data: result, total, page: Number(page), perPage: Number(limit) });
  } catch (e) { next(e); }
});

router.get('/:slug', optionalAuth, async (req: any, res, next) => {
  try {
    const business = await prisma.business.findUnique({
      where: { slug: req.params.slug },
      include: {
        category: true,
        owner: { select: { firstName: true, lastName: true, avatar: true } },
        services: { where: { isActive: true }, orderBy: { isPopular: 'desc' } },
        products: { where: { isActive: true }, take: 20 },
        portfolio: { orderBy: { createdAt: 'desc' }, take: 30 },
        reviews: { include: { user: { select: { firstName: true, lastName: true, avatar: true } } }, orderBy: { createdAt: 'desc' }, take: 20 },
        subscription: true,
        _count: { select: { reviews: true, followers: true } },
      },
    });
    if (!business) throw new AppError('Business not found', 404);
    const rating = calcRating(business.reviews);
    const isSaved = req.userId ? !!(await prisma.savedItem.findUnique({ where: { userId_itemType_itemId: { userId: req.userId, itemType: 'business', itemId: business.id } } })) : false;
    const isFollowing = req.userId ? !!(await prisma.follow.findUnique({ where: { userId_businessId: { userId: req.userId, businessId: business.id } } })) : false;
    res.json({ success: true, data: { ...business, rating, isSaved, isFollowing } });
  } catch (e) { next(e); }
});

router.post('/', authMiddleware, async (req: any, res, next) => {
  try {
    const { name, city, state, ...rest } = req.body;
    if (!name || !city || !state) throw new AppError('Name, city and state required', 400);
    const existing = await prisma.business.findUnique({ where: { ownerId: req.userId } });
    if (existing) throw new AppError('You already have a business registered', 409);
    const baseSlug = slugify(name);
    let slug = baseSlug;
    let counter = 1;
    while (await prisma.business.findUnique({ where: { slug } })) { slug = `${baseSlug}-${counter++}`; }
    const business = await prisma.business.create({ data: { ...rest, name, city, state, ownerId: req.userId, slug, status: 'PENDING' } });
    await prisma.user.update({ where: { id: req.userId }, data: { role: 'VENDOR' } });
    res.status(201).json({ success: true, data: business });
  } catch (e) { next(e); }
});

router.put('/:id', authMiddleware, async (req: any, res, next) => {
  try {
    const business = await prisma.business.findUnique({ where: { id: req.params.id } });
    if (!business) throw new AppError('Business not found', 404);
    if (business.ownerId !== req.userId && !['ADMIN', 'SUPER_ADMIN'].includes(req.userRole)) throw new AppError('Unauthorized', 403);
    const updated = await prisma.business.update({ where: { id: req.params.id }, data: req.body });
    res.json({ success: true, data: updated });
  } catch (e) { next(e); }
});

router.post('/:id/approve', authMiddleware, requireAdmin, async (req: any, res, next) => {
  try {
    const business = await prisma.business.update({ where: { id: req.params.id }, data: { status: 'APPROVED', verified: true, approvedAt: new Date(), approvedBy: req.userId } });
    await prisma.notification.create({ data: { userId: business.ownerId, type: 'APPROVAL', title: 'Business Approved!', body: `Your business "${business.name}" is now live.`, data: { businessId: business.id } } });
    res.json({ success: true, data: business });
  } catch (e) { next(e); }
});

router.post('/:id/reject', authMiddleware, requireAdmin, async (req: any, res, next) => {
  try {
    const { reason } = req.body;
    const business = await prisma.business.update({ where: { id: req.params.id }, data: { status: 'REJECTED', suspensionReason: reason } });
    await prisma.notification.create({ data: { userId: business.ownerId, type: 'APPROVAL', title: 'Business Rejected', body: `Reason: ${reason}` } });
    res.json({ success: true, data: business });
  } catch (e) { next(e); }
});

router.post('/:id/view', async (req: any, res, next) => {
  try {
    res.json({ success: true });
  } catch (e) { next(e); }
});

router.post('/:id/follow', authMiddleware, async (req: any, res, next) => {
  try {
    const existing = await prisma.follow.findUnique({ where: { userId_businessId: { userId: req.userId, businessId: req.params.id } } });
    if (existing) {
      await prisma.follow.delete({ where: { id: existing.id } });
      res.json({ success: true, data: { following: false } });
    } else {
      await prisma.follow.create({ data: { userId: req.userId, businessId: req.params.id } });
      res.json({ success: true, data: { following: true } });
    }
  } catch (e) { next(e); }
});

router.post('/:id/save', authMiddleware, async (req: any, res, next) => {
  try {
    const existing = await prisma.savedItem.findUnique({ where: { userId_itemType_itemId: { userId: req.userId, itemType: 'business', itemId: req.params.id } } });
    if (existing) {
      await prisma.savedItem.delete({ where: { id: existing.id } });
      res.json({ success: true, data: { saved: false } });
    } else {
      await prisma.savedItem.create({ data: { userId: req.userId, itemType: 'business', itemId: req.params.id } });
      res.json({ success: true, data: { saved: true } });
    }
  } catch (e) { next(e); }
});

router.get('/my/business', authMiddleware, async (req: any, res, next) => {
  try {
    const business = await prisma.business.findUnique({
      where: { ownerId: req.userId },
      include: { category: true, subscription: true, services: true, products: true, portfolio: true, _count: { select: { reviews: true, followers: true, leads: true } } },
    });
    res.json({ success: true, data: business });
  } catch (e) { next(e); }
});

export default router;
