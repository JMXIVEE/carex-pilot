import { Router } from 'express';
import multer from 'multer';
import { env } from '../config/env.js';
import { authenticate, requireCsrf, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as caretakerService from '../services/caretakerService.js';
import {
  availabilityExceptionSchema,
  caretakerProfileUpdateSchema,
  uuidParamSchema,
  weeklyAvailabilitySchema,
} from '../validation/coreSchemas.js';

const router = Router();

const photoUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.MAX_UPLOAD_MB * 1024 * 1024 },
});

// Public caretaker profile (no private docs, no exact address, no email/phone)
router.get('/public/:id', validate({ params: uuidParamSchema }), async (req, res, next) => {
  try {
    const caretaker = await caretakerService.getCaretakerPublicById(req.params.id);
    res.json({ caretaker });
  } catch (err) {
    next(err);
  }
});

// Authenticated caretaker self-management routes
router.get('/me', authenticate, requireRole('caretaker'), async (req, res, next) => {
  try {
    const profile = await caretakerService.getCaretakerByUserId(req.user.id);
    res.json({ profile });
  } catch (err) {
    next(err);
  }
});

router.put(
  '/me',
  authenticate,
  requireRole('caretaker'),
  requireCsrf,
  validate({ body: caretakerProfileUpdateSchema }),
  async (req, res, next) => {
    try {
      const profile = await caretakerService.updateCaretakerProfile(req.user.id, req.body);
      res.json({ profile });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/me/photo',
  authenticate,
  requireRole('caretaker'),
  requireCsrf,
  photoUpload.single('photo'),
  async (req, res, next) => {
    try {
      const result = await caretakerService.saveCaretakerPhoto(req.user.id, req.file);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }
);

router.put(
  '/me/availability',
  authenticate,
  requireRole('caretaker'),
  requireCsrf,
  validate({ body: weeklyAvailabilitySchema }),
  async (req, res, next) => {
    try {
      const availability = await caretakerService.replaceWeeklyAvailability(
        req.user.id,
        req.body.slots
      );
      res.json({ availability });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/me/availability/exceptions',
  authenticate,
  requireRole('caretaker'),
  requireCsrf,
  validate({ body: availabilityExceptionSchema }),
  async (req, res, next) => {
    try {
      const exception = await caretakerService.addAvailabilityException(req.user.id, req.body);
      res.status(201).json({ exception });
    } catch (err) {
      next(err);
    }
  }
);

router.delete(
  '/me/availability/exceptions/:id',
  authenticate,
  requireRole('caretaker'),
  requireCsrf,
  validate({ params: uuidParamSchema }),
  async (req, res, next) => {
    try {
      const result = await caretakerService.deleteAvailabilityException(
        req.user.id,
        req.params.id
      );
      res.json(result);
    } catch (err) {
      next(err);
    }
  }
);

export default router;
