import { Router } from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../config/env.js';

const router = Router();
const SAFE_WEBP_REGEX = /^[0-9a-f-]{36}\.webp$/i;

// Serves ONLY re-encoded WebP profile photos (never private documents).
router.get('/photos/:filename', async (req, res) => {
  const filename = req.params.filename || '';
  if (!SAFE_WEBP_REGEX.test(filename)) {
    return res.status(400).json({ error: 'Invalid photo identifier.' });
  }
  const fullPath = path.join(env.privateStorageAbsDir, 'photos', filename);
  try {
    await fs.access(fullPath);
    res.setHeader('Content-Type', 'image/webp');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.sendFile(fullPath);
  } catch {
    return res.status(404).json({ error: 'Photo not found.' });
  }
});

export default router;
