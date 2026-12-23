import crypto from 'node:crypto';
import { db } from '../config/db.js';
import { coarseIp } from '../utils/crypto.js';

export async function logAdminAction({ adminId, action, entityType, entityId = null, details = {}, ip = '' }) {
  await db('admin_logs').insert({
    id: crypto.randomUUID(),
    admin_id: adminId,
    action,
    entity_type: entityType,
    entity_id: entityId ? String(entityId) : null,
    details_json: JSON.stringify(details),
    ip_coarse: coarseIp(ip),
  });
}

export async function createNotification({ userId, type, title, body, link = null, metadata = null }) {
  await db('notifications').insert({
    id: crypto.randomUUID(),
    user_id: userId,
    type,
    title,
    body,
    link,
    is_read: false,
    metadata_json: metadata ? JSON.stringify(metadata) : null,
  });
}
