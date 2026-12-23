import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { Router } from 'express';
import multer from 'multer';
import sharp from 'sharp';
import { z } from 'zod';
import { db } from '../config/db.js';
import { env } from '../config/env.js';
import * as authController from '../controllers/authController.js';
import { authenticate, optionalAuth, requireCsrf } from '../middleware/auth.js';
import { createHttpError } from '../middleware/errorHandler.js';
import {
  loginLimiter,
  passwordResetLimiter,
  registerLimiter,
} from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from '../validation/authSchemas.js';

const router = Router();
const avatarUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.MAX_UPLOAD_MB * 1024 * 1024 },
});

function parseOptionalCertificateUpload(req, res, next) {
  if (req.is('multipart/form-data')) {
    return avatarUpload.single('certificate')(req, res, next);
  }
  return next();
}

router.get('/csrf', optionalAuth, authController.getCsrf);
router.get('/me', authenticate, authController.getMe);

// Basic profile update for Admin (or any user updating display name / phone)
const accountProfileSchema = z.object({
  fullName: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  phone: z.string().trim().max(25).optional().or(z.literal('')).nullable(),
});

router.put(
  '/me',
  authenticate,
  requireCsrf,
  validate({ body: accountProfileSchema }),
  async (req, res, next) => {
    try {
      await db('users')
        .where({ id: req.user.id })
        .update({
          full_name: req.body.fullName,
          phone: req.body.phone || null,
          updated_at: db.fn.now(),
        });
      const updated = await db('users')
        .select('id', 'role', 'full_name', 'email', 'phone', 'profile_photo_path')
        .where({ id: req.user.id })
        .first();
      res.json({
        user: {
          id: updated.id,
          role: updated.role,
          fullName: updated.full_name,
          email: updated.email,
          phone: updated.phone,
          photoUrl: updated.profile_photo_path ? `/api/media/photos/${updated.profile_photo_path}` : null,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// Profile photo upload for ANY signed-in user (Patient, Caretaker, Admin)
router.post(
  '/me/photo',
  authenticate,
  requireCsrf,
  avatarUpload.single('photo'),
  async (req, res, next) => {
    try {
      const file = req.file;
      if (!file?.buffer) throw createHttpError(400, 'Please select a JPG, PNG, or WebP image.');
      const b = file.buffer;
      const isJpeg = b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
      const isPng = b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
      const isWebp =
        b.subarray(0, 4).toString('ascii') === 'RIFF' &&
        b.subarray(8, 12).toString('ascii') === 'WEBP';
      if (!isJpeg && !isPng && !isWebp) {
        throw createHttpError(400, 'Only valid JPG, PNG, or WebP profile images are allowed.');
      }

      const photosDir = path.join(env.privateStorageAbsDir, 'photos');
      await fs.mkdir(photosDir, { recursive: true });
      const safeName = `${crypto.randomUUID()}.webp`;
      const destPath = path.join(photosDir, safeName);

      await sharp(file.buffer)
        .rotate()
        .resize(480, 480, { fit: 'cover', position: 'attention' })
        .webp({ quality: 82 })
        .toFile(destPath);

      const oldUser = await db('users').select('profile_photo_path').where({ id: req.user.id }).first();
      if (oldUser?.profile_photo_path) {
        await fs.unlink(path.join(photosDir, path.basename(oldUser.profile_photo_path))).catch(() => {});
      }

      await db('users')
        .where({ id: req.user.id })
        .update({ profile_photo_path: safeName, updated_at: db.fn.now() });

      if (req.user.role === 'caretaker') {
        await db('caretakers')
          .where({ user_id: req.user.id })
          .update({ profile_photo_path: safeName, updated_at: db.fn.now() });
      }

      res.json({ photoUrl: `/api/media/photos/${safeName}` });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/register',
  registerLimiter,
  optionalAuth,
  requireCsrf,
  parseOptionalCertificateUpload,
  validate({ body: registerSchema }),
  authController.register
);

router.post(
  '/login',
  loginLimiter,
  optionalAuth,
  requireCsrf,
  validate({ body: loginSchema }),
  authController.login
);

router.post('/logout', authenticate, requireCsrf, authController.logout);

router.post(
  '/forgot-password',
  passwordResetLimiter,
  optionalAuth,
  requireCsrf,
  validate({ body: forgotPasswordSchema }),
  authController.forgotPassword
);

router.post(
  '/reset-password',
  passwordResetLimiter,
  optionalAuth,
  requireCsrf,
  validate({ body: resetPasswordSchema }),
  authController.resetPasswordHandler
);

// Explicit deny if anyone probes an admin signup endpoint
router.post('/register/admin', (_req, res) => {
  res.status(403).json({ error: 'Public administrator registration is disabled.' });
});

export default router;
