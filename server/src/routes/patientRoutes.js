import { Router } from 'express';
import { authenticate, requireCsrf, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as patientService from '../services/patientService.js';
import {
  careRequirementSchema,
  patientProfileSchema,
  uuidParamSchema,
} from '../validation/coreSchemas.js';

const router = Router();

router.use(authenticate, requireRole('patient'));

router.get('/profiles', async (req, res, next) => {
  try {
    const profiles = await patientService.listPatientProfiles(req.user.id);
    res.json({ profiles });
  } catch (err) {
    next(err);
  }
});

router.post('/profiles', requireCsrf, validate({ body: patientProfileSchema }), async (req, res, next) => {
  try {
    const profile = await patientService.createPatientProfile(req.user.id, req.body);
    res.status(201).json({ profile });
  } catch (err) {
    next(err);
  }
});

router.put(
  '/profiles/:id',
  requireCsrf,
  validate({ params: uuidParamSchema, body: patientProfileSchema }),
  async (req, res, next) => {
    try {
      const profile = await patientService.updatePatientProfile(
        req.user.id,
        req.params.id,
        req.body
      );
      res.json({ profile });
    } catch (err) {
      next(err);
    }
  }
);

router.delete(
  '/profiles/:id',
  requireCsrf,
  validate({ params: uuidParamSchema }),
  async (req, res, next) => {
    try {
      const result = await patientService.deletePatientProfile(req.user.id, req.params.id);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }
);

router.get('/requirements', async (req, res, next) => {
  try {
    const requirements = await patientService.listCareRequirements(req.user.id);
    res.json({ requirements });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/requirements',
  requireCsrf,
  validate({ body: careRequirementSchema }),
  async (req, res, next) => {
    try {
      const requirement = await patientService.createCareRequirement(req.user.id, req.body);
      res.status(201).json({ requirement });
    } catch (err) {
      next(err);
    }
  }
);

router.put(
  '/requirements/:id',
  requireCsrf,
  validate({ params: uuidParamSchema, body: careRequirementSchema }),
  async (req, res, next) => {
    try {
      const requirement = await patientService.updateCareRequirement(
        req.user.id,
        req.params.id,
        req.body
      );
      res.json({ requirement });
    } catch (err) {
      next(err);
    }
  }
);

router.delete(
  '/requirements/:id',
  requireCsrf,
  validate({ params: uuidParamSchema }),
  async (req, res, next) => {
    try {
      const result = await patientService.deleteCareRequirement(req.user.id, req.params.id);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }
);

export default router;
