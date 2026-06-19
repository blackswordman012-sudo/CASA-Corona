import { Router } from 'express';
import { authMiddleware } from '../middlewares/auth';
import { v2 as cloudinary } from 'cloudinary';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const router = Router();

router.post('/signature', authMiddleware, async (req: any, res, next) => {
  try {
    const timestamp = Math.round(new Date().getTime() / 1000);
    const folder = `casa-corona/${req.userId}`;
    const signature = cloudinary.utils.api_sign_request({ timestamp, folder }, process.env.CLOUDINARY_API_SECRET || '');
    res.json({ success: true, data: { signature, timestamp, folder, cloudName: process.env.CLOUDINARY_CLOUD_NAME, apiKey: process.env.CLOUDINARY_API_KEY } });
  } catch (e) { next(e); }
});

export default router;
