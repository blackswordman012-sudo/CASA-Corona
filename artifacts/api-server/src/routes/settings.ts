import { Router } from 'express';
import { authMiddleware } from '../middlewares/auth';
import { requireAdmin } from '../middlewares/roleCheck';
import prisma from '../lib/prisma';

const router = Router();

router.get('/public', async (req: any, res, next) => {
  try {
    const settings = await prisma.platformSettings.findUnique({ where: { id: 'singleton' } });
    res.json({ success: true, data: settings });
  } catch (e) { next(e); }
});

router.put('/', authMiddleware, requireAdmin, async (req: any, res, next) => {
  try {
    const settings = await prisma.platformSettings.upsert({ where: { id: 'singleton' }, update: req.body, create: { id: 'singleton', ...req.body } });
    res.json({ success: true, data: settings });
  } catch (e) { next(e); }
});

export default router;
