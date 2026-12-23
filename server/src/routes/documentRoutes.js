import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { env } from '../config/env.js';
import { authenticate, requireCsrf, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  decideDocumentVerification,
  getAuthorizedDocumentFile,
  listAdminVerificationQueue,
  listMyDocuments,
  uploadCaretakerDocument,
} from '../services/documentService.js';
import { uuidParamSchema } from '../validation/coreSchemas.js';

const router = Router();

const docUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.MAX_UPLOAD_MB * 1024 * 1024 },
});

const decisionSchema = z.object({
  decision: z.enum(['approved', 'rejected', 'resubmission_required']),
  notes: z.string().trim().max(1000).optional().default(''),
});

// Caretaker upload & list
router.post(
  '/upload',
  authenticate,
  requireRole('caretaker'),
  requireCsrf,
  docUpload.single('file'),
  async (req, res, next) => {
    try {
      const result = await uploadCaretakerDocument(
        req.user.id,
        req.user.fullName,
        req.body.documentType,
        req.file
      );
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  }
);

router.get('/me', authenticate, requireRole('caretaker'), async (req, res, next) => {
  try {
    const documents = await listMyDocuments(req.user.id);
    res.json({ documents });
  } catch (err) {
    next(err);
  }
});

// Authorized download (owner caretaker or admin ONLY)
router.get(
  '/:id/download',
  authenticate,
  validate({ params: uuidParamSchema }),
  async (req, res, next) => {
    try {
      const { doc, fullPath } = await getAuthorizedDocumentFile(req.params.id, req.user);
      res.setHeader('Content-Type', doc.mime_type);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${doc.original_filename.replace(/["\r\n]/g, '')}"`
      );
      res.sendFile(fullPath);
    } catch (err) {
      next(err);
    }
  }
);

// Admin verification queue & decisions
router.get('/admin/queue', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const documents = await listAdminVerificationQueue(req.query.status);
    res.json({ documents });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/admin/:id/decision',
  authenticate,
  requireRole('admin'),
  requireCsrf,
  validate({ params: uuidParamSchema, body: decisionSchema }),
  async (req, res, next) => {
    try {
      const doc = await decideDocumentVerification({
        documentId: req.params.id,
        adminId: req.user.id,
        decision: req.body.decision,
        notes: req.body.notes,
        ip: req.ip || '',
      });
      res.json({ document: doc });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
