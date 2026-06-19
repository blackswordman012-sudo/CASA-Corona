import { Router } from 'express';
import { authMiddleware } from '../middlewares/auth';
import { AppError } from '../middlewares/errorHandler';
import prisma from '../lib/prisma';

const router = Router();

router.post('/start', authMiddleware, async (req: any, res, next) => {
  try {
    const { businessId } = req.body;
    const existing = await prisma.chatSession.findFirst({ where: { businessId, customerId: req.userId, status: 'active' } });
    if (existing) return res.json({ success: true, data: existing });
    const session = await prisma.chatSession.create({
      data: {
        businessId,
        customerId: req.userId,
        participants: { create: [{ userId: req.userId }, { userId: (await prisma.business.findUnique({ where: { id: businessId }, select: { ownerId: true } }))!.ownerId }] },
      },
      include: { business: { select: { name: true, logo: true } }, participants: true },
    });
    await prisma.lead.create({ data: { customerId: req.userId, businessId, type: 'MESSAGE' } });
    res.status(201).json({ success: true, data: session });
  } catch (e) { next(e); }
});

router.get('/sessions', authMiddleware, async (req: any, res, next) => {
  try {
    const sessions = await prisma.chatSession.findMany({
      where: { participants: { some: { userId: req.userId } } },
      include: {
        business: { select: { name: true, logo: true, slug: true } },
        participants: { include: { user: { select: { firstName: true, lastName: true, avatar: true } } } },
        messages: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
      orderBy: { lastMessageAt: 'desc' },
    });
    res.json({ success: true, data: sessions });
  } catch (e) { next(e); }
});

router.get('/messages/:sessionId', authMiddleware, async (req: any, res, next) => {
  try {
    const session = await prisma.chatSession.findUnique({ where: { id: req.params.sessionId }, include: { participants: true } });
    if (!session) throw new AppError('Session not found', 404);
    const isParticipant = session.participants.some(p => p.userId === req.userId);
    if (!isParticipant) throw new AppError('Unauthorized', 403);
    const messages = await prisma.message.findMany({
      where: { sessionId: req.params.sessionId },
      include: { sender: { select: { id: true, firstName: true, lastName: true, avatar: true } } },
      orderBy: { createdAt: 'asc' },
    });
    res.json({ success: true, data: messages });
  } catch (e) { next(e); }
});

router.post('/end', authMiddleware, async (req: any, res, next) => {
  try {
    const { sessionId } = req.body;
    await prisma.chatSession.update({ where: { id: sessionId }, data: { status: 'ended', endedAt: new Date(), endedBy: req.userId } });
    res.json({ success: true });
  } catch (e) { next(e); }
});

export default router;
