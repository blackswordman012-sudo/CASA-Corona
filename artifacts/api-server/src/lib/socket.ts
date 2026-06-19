import { Server as IOServer } from 'socket.io';
import { verifyAccessToken } from './jwt';
import prisma from './prisma';

export function setupSocket(io: IOServer) {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) return next(new Error('No token'));
      const payload = verifyAccessToken(token);
      (socket as any).userId = payload.userId;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = (socket as any).userId;

    socket.on('join_session', (sessionId: string) => {
      socket.join(`session:${sessionId}`);
    });

    socket.on('send_message', async ({ sessionId, content, type = 'text' }) => {
      try {
        const session = await prisma.chatSession.findUnique({ where: { id: sessionId }, include: { participants: true } });
        if (!session || !session.participants.some(p => p.userId === userId)) return;

        const message = await prisma.message.create({
          data: { sessionId, senderId: userId, content, type, status: 'sent' },
          include: { sender: { select: { id: true, firstName: true, lastName: true, avatar: true } } },
        });

        await prisma.chatSession.update({ where: { id: sessionId }, data: { lastMessageAt: new Date() } });
        io.to(`session:${sessionId}`).emit('new_message', message);
      } catch {}
    });

    socket.on('typing', ({ sessionId, isTyping }) => {
      socket.to(`session:${sessionId}`).emit('user_typing', { userId, isTyping });
    });

    socket.on('disconnect', () => {});
  });
}
