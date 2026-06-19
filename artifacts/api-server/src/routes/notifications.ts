import { Router } from 'express';
import { authMiddleware } from '../middlewares/auth';
import prisma from '../lib/prisma';

const router = Router();

router.get('/', authMiddleware, async (req: any, res, next) => {
  try {
    const notifications = await prisma.notification.findMany({
      where: { userId: req.userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    const unreadCount = await prisma.notification.count({ where: { userId: req.userId, read: false } });
    res.json({ success: true, data: notifications, unreadCount });
  } catch (e) { next(e); }
});

router.post('/:id/read', authMiddleware, async (req: any, res, next) => {
  try {
    await prisma.notification.update({ where: { id: req.params.id }, data: { read: true, readAt: new Date() } });
    res.json({ success: true });
  } catch (e) { next(e); }
});

router.post('/read-all', authMiddleware, async (req: any, res, next) => {
  try {
    await prisma.notification.updateMany({ where: { userId: req.userId, read: false }, data: { read: true, readAt: new Date() } });
    res.json({ success: true });
  } catch (e) { next(e); }
});

export default router;
