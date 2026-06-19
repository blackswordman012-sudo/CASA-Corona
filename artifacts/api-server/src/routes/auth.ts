import { Router } from 'express';
import { authMiddleware } from '../middlewares/auth';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../lib/jwt';
import { hashPassword, verifyPassword, generateOTP } from '../lib/password';
import prisma from '../lib/prisma';
import { AppError } from '../middlewares/errorHandler';
import { Role } from '@prisma/client';

const router = Router();

router.post('/register', async (req: any, res, next) => {
  try {
    const { email, password, firstName, lastName, phone, city, state } = req.body;
    const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (existing) throw new AppError('Email already registered', 409);
    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: { email: email.toLowerCase(), passwordHash, firstName, lastName, phone, city, state, role: Role.CUSTOMER, emailVerified: new Date() },
    });
    const accessToken = generateAccessToken({ userId: user.id, email: user.email, role: user.role });
    const refreshToken = generateRefreshToken({ userId: user.id, email: user.email, role: user.role });
    await prisma.userSession.create({ data: { userId: user.id, refreshToken, expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) } });
    res.status(201).json({ success: true, data: { user: { id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName, role: user.role }, accessToken, refreshToken } });
  } catch (e) { next(e); }
});

router.post('/login', async (req: any, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (!user || !user.passwordHash) throw new AppError('Invalid credentials', 401);
    if (user.accountLocked && user.lockedUntil && user.lockedUntil > new Date()) throw new AppError('Account temporarily locked', 423);
    const isValid = await verifyPassword(password, user.passwordHash);
    if (!isValid) {
      const attempts = user.failedLoginAttempts + 1;
      const data: any = { failedLoginAttempts: attempts };
      if (attempts >= 5) { data.accountLocked = true; data.lockedUntil = new Date(Date.now() + 30 * 60 * 1000); }
      await prisma.user.update({ where: { id: user.id }, data });
      throw new AppError('Invalid credentials', 401);
    }
    await prisma.user.update({ where: { id: user.id }, data: { failedLoginAttempts: 0, accountLocked: false, lockedUntil: null, lastLoginAt: new Date() } });
    await prisma.loginHistory.create({ data: { userId: user.id, ipAddress: req.ip, userAgent: req.headers['user-agent'], success: true } });
    const accessToken = generateAccessToken({ userId: user.id, email: user.email, role: user.role });
    const refreshToken = generateRefreshToken({ userId: user.id, email: user.email, role: user.role });
    await prisma.userSession.create({ data: { userId: user.id, refreshToken, expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) } });
    res.json({ success: true, data: { user: { id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName, avatar: user.avatar, role: user.role }, accessToken, refreshToken } });
  } catch (e) { next(e); }
});

router.post('/refresh', async (req: any, res, next) => {
  try {
    const { refreshToken } = req.body;
    const payload = verifyRefreshToken(refreshToken);
    const session = await prisma.userSession.findUnique({ where: { refreshToken } });
    if (!session || session.expiresAt < new Date()) throw new AppError('Invalid refresh token', 401);
    const user = await prisma.user.findUnique({ where: { id: payload.userId } });
    if (!user) throw new AppError('User not found', 404);
    const newAccessToken = generateAccessToken({ userId: user.id, email: user.email, role: user.role });
    res.json({ success: true, data: { accessToken: newAccessToken } });
  } catch (e) { next(e); }
});

router.post('/logout', authMiddleware, async (req: any, res, next) => {
  try {
    const { refreshToken } = req.body;
    await prisma.userSession.deleteMany({ where: { userId: req.userId, refreshToken } });
    res.json({ success: true, data: { message: 'Logged out' } });
  } catch (e) { next(e); }
});

router.post('/forgot-password', async (req: any, res, next) => {
  try {
    const { email } = req.body;
    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (user) {
      const otp = generateOTP();
      await prisma.otpCode.create({ data: { email, code: otp, purpose: 'password_reset', expiresAt: new Date(Date.now() + 30 * 60 * 1000) } });
    }
    res.json({ success: true, data: { message: 'If account exists, reset code sent' } });
  } catch (e) { next(e); }
});

router.post('/reset-password', async (req: any, res, next) => {
  try {
    const { email, code, newPassword } = req.body;
    const otpRecord = await prisma.otpCode.findFirst({ where: { email, code, purpose: 'password_reset', used: false, expiresAt: { gt: new Date() } } });
    if (!otpRecord) throw new AppError('Invalid or expired code', 400);
    const passwordHash = await hashPassword(newPassword);
    await prisma.user.update({ where: { email }, data: { passwordHash, failedLoginAttempts: 0, accountLocked: false, lockedUntil: null } });
    await prisma.otpCode.update({ where: { id: otpRecord.id }, data: { used: true } });
    res.json({ success: true, data: { message: 'Password reset successfully' } });
  } catch (e) { next(e); }
});

router.get('/me', authMiddleware, async (req: any, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: { id: true, email: true, firstName: true, lastName: true, phone: true, avatar: true, bio: true, city: true, state: true, country: true, role: true, emailVerified: true, createdAt: true, business: { select: { id: true, slug: true, name: true, status: true } } },
    });
    res.json({ success: true, data: user });
  } catch (e) { next(e); }
});

router.put('/profile', authMiddleware, async (req: any, res, next) => {
  try {
    const { firstName, lastName, phone, bio, city, state, avatar } = req.body;
    const user = await prisma.user.update({ where: { id: req.userId }, data: { firstName, lastName, phone, bio, city, state, avatar } });
    res.json({ success: true, data: user });
  } catch (e) { next(e); }
});

router.post('/change-password', authMiddleware, async (req: any, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await prisma.user.findUnique({ where: { id: req.userId } });
    if (!user?.passwordHash) throw new AppError('No password set', 400);
    const isValid = await verifyPassword(currentPassword, user.passwordHash);
    if (!isValid) throw new AppError('Current password incorrect', 401);
    const passwordHash = await hashPassword(newPassword);
    await prisma.user.update({ where: { id: req.userId }, data: { passwordHash } });
    res.json({ success: true, data: { message: 'Password changed' } });
  } catch (e) { next(e); }
});

router.get('/google', (req, res) => {
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID || '',
    redirect_uri: `${process.env.API_URL || ''}/api/v1/auth/google/callback`,
    response_type: 'code',
    scope: 'openid email profile',
    access_type: 'offline',
  });
  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
});

router.get('/google/callback', async (req: any, res, next) => {
  try {
    const { code } = req.query;
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code: code as string,
        client_id: process.env.GOOGLE_CLIENT_ID || '',
        client_secret: process.env.GOOGLE_CLIENT_SECRET || '',
        redirect_uri: `${process.env.API_URL || ''}/api/v1/auth/google/callback`,
        grant_type: 'authorization_code',
      }),
    });
    const tokens = await tokenRes.json() as any;
    const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', { headers: { Authorization: `Bearer ${tokens.access_token}` } });
    const googleUser = await userInfoRes.json() as any;
    let user = await prisma.user.findUnique({ where: { email: googleUser.email.toLowerCase() } });
    if (!user) {
      user = await prisma.user.create({ data: { email: googleUser.email.toLowerCase(), googleId: googleUser.id, firstName: googleUser.given_name, lastName: googleUser.family_name, avatar: googleUser.picture, role: Role.CUSTOMER, emailVerified: new Date() } });
    }
    const accessToken = generateAccessToken({ userId: user.id, email: user.email, role: user.role });
    const refreshToken = generateRefreshToken({ userId: user.id, email: user.email, role: user.role });
    await prisma.userSession.create({ data: { userId: user.id, refreshToken, expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) } });
    const frontendUrl = process.env.FRONTEND_URL || '';
    res.redirect(`${frontendUrl}/auth/callback?access_token=${accessToken}&refresh_token=${refreshToken}`);
  } catch (e) { next(e); }
});

export default router;
