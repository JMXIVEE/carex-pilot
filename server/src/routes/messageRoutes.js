import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../config/db.js';
import { authenticate, requireCsrf } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createNotification } from '../services/auditService.js';

const router = Router();
router.use(authenticate);

const partnerParamSchema = z.object({
  userId: z.string().uuid('Invalid recipient identifier'),
});

const sendMessageSchema = z.object({
  body: z.string().trim().min(1, 'Message cannot be empty').max(1500, 'Message is too long'),
  appointmentId: z.string().uuid().optional().nullable(),
});

/**
 * GET /api/messages/contacts
 * Lists chat partners for the signed-in user:
 * - Patients: verified caretakers + any caretaker they booked or exchanged messages with
 * - Caretakers: any patient who booked them or exchanged messages with them
 * - Admins: users they have messaged
 */
router.get('/contacts', async (req, res, next) => {
  try {
    const me = req.user;
    const partnerMap = new Map();

    // 1. Existing message partners
    const msgPartners = await db('messages as m')
      .where('m.sender_id', me.id)
      .orWhere('m.recipient_id', me.id)
      .select('m.sender_id', 'm.recipient_id', 'm.body', 'm.is_read', 'm.created_at')
      .orderBy('m.created_at', 'desc')
      .limit(300);

    const lastMsgByPartner = new Map();
    const unreadByPartner = new Map();
    for (const m of msgPartners) {
      const otherId = m.sender_id === me.id ? m.recipient_id : m.sender_id;
      if (!lastMsgByPartner.has(otherId)) {
        lastMsgByPartner.set(otherId, { body: m.body, createdAt: m.created_at });
      }
      if (m.recipient_id === me.id && !m.is_read) {
        unreadByPartner.set(otherId, (unreadByPartner.get(otherId) || 0) + 1);
      }
    }

    const candidateUserIds = new Set(lastMsgByPartner.keys());

    if (me.role === 'admin') {
      // Administrators can initiate direct chat with any active patient or caretaker
      const allUsers = await db('users')
        .select('id')
        .whereIn('role', ['patient', 'caretaker'])
        .where({ is_active: true, is_blocked: false })
        .limit(200);
      for (const r of allUsers) candidateUserIds.add(r.id);
    } else if (me.role === 'patient') {
      // Verified caretakers + caretakers from own bookings + active platform admins
      const verifiedCts = await db('caretakers as c')
        .join('users as u', 'u.id', 'c.user_id')
        .select('u.id')
        .where('c.verification_status', 'verified')
        .where('u.is_active', true)
        .where('u.is_blocked', false)
        .limit(50);
      for (const r of verifiedCts) candidateUserIds.add(r.id);

      const bookedCts = await db('appointments as a')
        .join('caretakers as c', 'c.id', 'a.caretaker_id')
        .select('c.user_id as id')
        .where('a.patient_user_id', me.id);
      for (const r of bookedCts) candidateUserIds.add(r.id);

      const admins = await db('users')
        .select('id')
        .where({ role: 'admin', is_active: true, is_blocked: false })
        .limit(10);
      for (const r of admins) candidateUserIds.add(r.id);
    } else if (me.role === 'caretaker') {
      const ct = await db('caretakers').select('id').where({ user_id: me.id }).first();
      if (ct) {
        const bookedPatients = await db('appointments')
          .select('patient_user_id as id')
          .where({ caretaker_id: ct.id });
        for (const r of bookedPatients) candidateUserIds.add(r.id);
      }
      const admins = await db('users')
        .select('id')
        .where({ role: 'admin', is_active: true, is_blocked: false })
        .limit(10);
      for (const r of admins) candidateUserIds.add(r.id);
    }

    candidateUserIds.delete(me.id);

    if (candidateUserIds.size > 0) {
      const users = await db('users as u')
        .leftJoin('caretakers as c', 'c.user_id', 'u.id')
        .select(
          'u.id',
          'u.full_name',
          'u.role',
          'u.profile_photo_path',
          'c.city as caretaker_city',
          'c.verification_status',
          'c.profile_photo_path as ct_photo'
        )
        .whereIn('u.id', [...candidateUserIds])
        .where('u.is_active', true);

      for (const u of users) {
        const photo = u.profile_photo_path || u.ct_photo;
        const last = lastMsgByPartner.get(u.id) || null;
        partnerMap.set(u.id, {
          userId: u.id,
          fullName: u.full_name,
          role: u.role,
          photoUrl: photo ? `/api/media/photos/${photo}` : null,
          city: u.caretaker_city || null,
          isVerified: u.verification_status === 'verified',
          lastMessage: last?.body || null,
          lastMessageAt: last?.createdAt || null,
          unreadCount: unreadByPartner.get(u.id) || 0,
        });
      }
    }

    const contacts = [...partnerMap.values()].sort((a, b) => {
      if (a.lastMessageAt && b.lastMessageAt) {
        return new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime();
      }
      if (a.lastMessageAt) return -1;
      if (b.lastMessageAt) return 1;
      return a.fullName.localeCompare(b.fullName);
    });

    res.json({ contacts });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/messages/with/:userId
 * Returns conversation thread between req.user and :userId, marking received messages read.
 */
router.get('/with/:userId', validate({ params: partnerParamSchema }), async (req, res, next) => {
  try {
    const meId = req.user.id;
    const otherId = req.params.userId;

    const other = await db('users')
      .select('id', 'full_name', 'role', 'profile_photo_path')
      .where({ id: otherId, is_active: true })
      .first();
    if (!other) return res.status(404).json({ error: 'Chat user not found.' });

    const messages = await db('messages')
      .where((qb) => qb.where({ sender_id: meId, recipient_id: otherId }))
      .orWhere((qb) => qb.where({ sender_id: otherId, recipient_id: meId }))
      .orderBy('created_at', 'asc')
      .limit(200);

    // Mark incoming messages from otherId as read
    await db('messages')
      .where({ sender_id: otherId, recipient_id: meId, is_read: false })
      .update({ is_read: true });

    res.json({
      partner: {
        userId: other.id,
        fullName: other.full_name,
        role: other.role,
        photoUrl: other.profile_photo_path ? `/api/media/photos/${other.profile_photo_path}` : null,
      },
      messages: messages.map((m) => ({
        id: m.id,
        senderId: m.sender_id,
        recipientId: m.recipient_id,
        body: m.body,
        isRead: Boolean(m.is_read),
        createdAt: m.created_at,
        fromMe: m.sender_id === meId,
      })),
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/messages/with/:userId
 * Sends a message stored in MySQL `messages` and notifies the recipient.
 */
router.post(
  '/with/:userId',
  requireCsrf,
  validate({ params: partnerParamSchema, body: sendMessageSchema }),
  async (req, res, next) => {
    try {
      const me = req.user;
      const otherId = req.params.userId;
      if (otherId === me.id) {
        return res.status(400).json({ error: 'You cannot send a message to yourself.' });
      }

      const recipient = await db('users')
        .select('id', 'full_name', 'role', 'is_active', 'is_blocked')
        .where({ id: otherId })
        .first();
      if (!recipient || !recipient.is_active || recipient.is_blocked) {
        return res.status(404).json({ error: 'Recipient not available.' });
      }

      const id = crypto.randomUUID();
      await db('messages').insert({
        id,
        appointment_id: req.body.appointmentId || null,
        sender_id: me.id,
        recipient_id: recipient.id,
        body: req.body.body,
        is_read: false,
      });

      await createNotification({
        userId: recipient.id,
        type: 'chat_message',
        title: `New message from ${me.fullName}`,
        body: req.body.body.slice(0, 120),
        link:
          recipient.role === 'admin'
            ? '/admin'
            : recipient.role === 'caretaker'
            ? '/caretaker'
            : '/patient',
      }).catch(() => {});

      const saved = await db('messages').where({ id }).first();
      res.status(201).json({
        message: {
          id: saved.id,
          senderId: saved.sender_id,
          recipientId: saved.recipient_id,
          body: saved.body,
          isRead: false,
          createdAt: saved.created_at,
          fromMe: true,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
