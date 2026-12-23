import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { db } from '../config/db.js';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { createHttpError } from '../middleware/errorHandler.js';
import { sha256Hex } from '../utils/crypto.js';
import { createNotification, logAdminAction } from './auditService.js';
import { notifyOwnerDocumentSubmission } from './emailQueueService.js';
import { analyzeCaretakerDocument } from './geminiService.js';

const ALLOWED_EXT = new Set(['.pdf', '.jpg', '.jpeg', '.png']);
const DOC_TYPES = new Set([
  'degree_certificate',
  'caregiving_certificate',
  'training_certificate',
  'experience_certificate',
  'id_proof',
  'other',
]);

function detectFileTypeByMagic(buffer) {
  if (!buffer || buffer.length < 8) return null;
  if (buffer.subarray(0, 5).toString('ascii') === '%PDF-') {
    return { mime: 'application/pdf', ext: '.pdf' };
  }
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: 'image/jpeg', ext: '.jpg' };
  }
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return { mime: 'image/png', ext: '.png' };
  }
  return null;
}

export function validateDocumentFile(documentType, file) {
  if (!DOC_TYPES.has(documentType)) {
    throw createHttpError(400, 'Select a valid certificate category.');
  }
  if (!file?.buffer) {
    throw createHttpError(400, 'Caretakers must upload a valid qualification certificate (PDF, JPG, or PNG).');
  }

  const origExt = path.extname(file.originalname || '').toLowerCase();
  if (!ALLOWED_EXT.has(origExt)) {
    throw createHttpError(400, 'Only PDF, JPG, JPEG, and PNG files are allowed.');
  }

  const detected = detectFileTypeByMagic(file.buffer);
  if (!detected) {
    throw createHttpError(
      400,
      'File contents do not match a valid PDF, JPG, or PNG document.'
    );
  }
  return detected;
}

export async function uploadCaretakerDocument(userId, userName, documentType, file) {
  const detected = validateDocumentFile(documentType, file);

  const caretaker = await db('caretakers').where({ user_id: userId }).first();
  if (!caretaker) throw createHttpError(404, 'Caretaker profile not found.');

  const docsDir = path.join(env.privateStorageAbsDir, 'documents');
  await fs.mkdir(docsDir, { recursive: true });

  const storedFilename = `${crypto.randomUUID()}${detected.ext}`;
  const destPath = path.join(docsDir, storedFilename);
  await fs.writeFile(destPath, file.buffer);

  const documentId = crypto.randomUUID();
  const safeOriginal = path.basename(file.originalname || 'document').slice(0, 180);
  const fileHash = sha256Hex(file.buffer);

  await db('caretaker_documents').insert({
    id: documentId,
    caretaker_id: caretaker.id,
    document_type: documentType,
    original_filename: safeOriginal,
    stored_filename: storedFilename,
    mime_type: detected.mime,
    file_size_bytes: file.buffer.length,
    sha256_hash: fileHash,
    status: 'uploaded',
    virus_scan_status: env.CLAMAV_HOST ? 'pending_scan' : 'not_configured',
  });

  // Run AI analysis (or [MOCK] simulator when GEMINI_API_KEY is absent)
  let verificationRecord = null;
  try {
    const analysis = await analyzeCaretakerDocument({
      buffer: file.buffer,
      mimeType: detected.mime,
      documentType,
      caretakerName: userName,
    });

    const aiRecommendedApprove =
      !analysis.isMock &&
      analysis.parsed.isQualifiedCaretaker === true &&
      analysis.parsed.recommendation === 'approve' &&
      (analysis.parsed.suspiciousIndicators || []).length === 0;

    const verId = crypto.randomUUID();
    await db('document_verifications').insert({
      id: verId,
      document_id: documentId,
      caretaker_id: caretaker.id,
      extracted_json: JSON.stringify({
        candidateName: analysis.parsed.candidateName,
        qualification: analysis.parsed.qualification,
        institution: analysis.parsed.institution,
        courseOrDegree: analysis.parsed.courseOrDegree,
        certificateNumber: analysis.parsed.certificateNumber,
        issueDate: analysis.parsed.issueDate,
        expiryDate: analysis.parsed.expiryDate,
        organization: analysis.parsed.organization,
        relevantSkills: analysis.parsed.relevantSkills,
      }),
      analysis_json: JSON.stringify({
        summary: analysis.parsed.summary,
        isQualifiedCaretaker: analysis.parsed.isQualifiedCaretaker,
        authenticityScore: analysis.parsed.authenticityScore,
        aiRecommendedApprove,
        geminiCertified: false,
      }),
      issues_json: JSON.stringify({
        missingInformation: analysis.parsed.missingInformation,
        inconsistencies: analysis.parsed.inconsistencies,
        suspiciousIndicators: analysis.parsed.suspiciousIndicators,
      }),
      ai_recommendation: analysis.parsed.recommendation,
      is_mock_ai: analysis.isMock,
      model_name: analysis.modelName,
      admin_notes: null,
    });

    // Always route to Administrator for final Accept / Reject decision after Gemini AI inspection
    const nextDocStatus = 'admin_review_pending';

    await db('caretaker_documents')
      .where({ id: documentId })
      .update({ status: nextDocStatus });

    // Only update caretaker status if not already verified by an admin on another document
    if (caretaker.verification_status !== 'verified') {
      await db('caretakers')
        .where({ id: caretaker.id })
        .update({
          verification_status: 'admin_review_pending',
          updated_at: db.fn.now(),
        });
    }

    // Notify Caretaker that Gemini AI finished checking & sent the request to Admin
    const docLabel = documentType.replaceAll('_', ' ');
    await createNotification({
      userId,
      type: 'document_ai_reviewed',
      title: 'Certificate Checked by Gemini AI — Sent to Admin',
      body: `Gemini AI reviewed your ${docLabel} (Score: ${analysis.parsed.authenticityScore ?? 0}%, Recommendation: ${analysis.parsed.recommendation}). Your request is now awaiting Administrator approval.`,
      link: '/caretaker',
    }).catch(() => {});

    // Send live approval request notification to ALL active Administrators
    const admins = await db('users')
      .select('id')
      .where({ role: 'admin', is_active: true, is_blocked: false });
    const aiLabel = analysis.isMock
      ? '[MOCK AI] Manual review needed'
      : `${analysis.parsed.isQualifiedCaretaker ? 'Qualified' : 'Flagged'} · Recommends ${String(
          analysis.parsed.recommendation || 'manual_review'
        ).toUpperCase()} (${analysis.parsed.authenticityScore ?? 0}%)`;

    await Promise.allSettled(
      admins.map((adm) =>
        createNotification({
          userId: adm.id,
          type: 'admin_verification_request',
          title: `Caretaker Verification Request: ${userName}`,
          body: `${userName} submitted ${docLabel}. Gemini AI: ${aiLabel}. Open Credential Verifications to Approve or Reject.`,
          link: '/admin',
        })
      )
    );

    verificationRecord = await db('document_verifications').where({ id: verId }).first();
  } catch (err) {
    logger.error('document_ai_analysis_failed', { documentId, error: err });
    await db('caretaker_documents')
      .where({ id: documentId })
      .update({ status: 'admin_review_pending' });
    if (caretaker.verification_status !== 'verified') {
      await db('caretakers')
        .where({ id: caretaker.id })
        .update({ verification_status: 'admin_review_pending', updated_at: db.fn.now() });
    }
    const admins = await db('users')
      .select('id')
      .where({ role: 'admin', is_active: true, is_blocked: false });
    await Promise.allSettled(
      admins.map((adm) =>
        createNotification({
          userId: adm.id,
          type: 'admin_verification_request',
          title: `Caretaker Verification Request: ${userName}`,
          body: `${userName} submitted ${documentType.replaceAll('_', ' ')}. Manual Admin review needed.`,
          link: '/admin',
        })
      )
    );
  }

  // Notify owner (non-blocking)
  notifyOwnerDocumentSubmission({
    caretakerName: userName,
    documentTypes: [documentType],
  }).catch(() => {});

  const doc = await db('caretaker_documents').where({ id: documentId }).first();
  return { document: doc, verification: verificationRecord };
}

export async function listMyDocuments(userId) {
  const caretaker = await db('caretakers').where({ user_id: userId }).first();
  if (!caretaker) throw createHttpError(404, 'Caretaker profile not found.');

  const docs = await db('caretaker_documents as d')
    .leftJoin('document_verifications as v', 'v.document_id', 'd.id')
    .select(
      'd.id',
      'd.document_type',
      'd.original_filename',
      'd.mime_type',
      'd.file_size_bytes',
      'd.status',
      'd.virus_scan_status',
      'd.created_at',
      'v.extracted_json',
      'v.analysis_json',
      'v.issues_json',
      'v.ai_recommendation',
      'v.is_mock_ai',
      'v.model_name',
      'v.admin_decision',
      'v.admin_notes',
      'v.reviewed_at'
    )
    .where('d.caretaker_id', caretaker.id)
    .orderBy('d.created_at', 'desc');

  return docs;
}

export async function getAuthorizedDocumentFile(documentId, user) {
  const doc = await db('caretaker_documents as d')
    .join('caretakers as c', 'c.id', 'd.caretaker_id')
    .select('d.*', 'c.user_id as owner_user_id')
    .where('d.id', documentId)
    .first();

  if (!doc) throw createHttpError(404, 'Document not found.');

  if (user.role !== 'admin' && doc.owner_user_id !== user.id) {
    throw createHttpError(403, 'You are not authorized to download this document.');
  }

  const safeStored = path.basename(doc.stored_filename);
  const fullPath = path.join(env.privateStorageAbsDir, 'documents', safeStored);
  await fs.access(fullPath).catch(() => {
    throw createHttpError(404, 'Stored document file is missing.');
  });

  return { doc, fullPath };
}

export async function listAdminVerificationQueue(statusFilter) {
  let q = db('caretaker_documents as d')
    .join('caretakers as c', 'c.id', 'd.caretaker_id')
    .join('users as u', 'u.id', 'c.user_id')
    .leftJoin('document_verifications as v', 'v.document_id', 'd.id')
    .select(
      'd.id',
      'd.caretaker_id',
      'd.document_type',
      'd.original_filename',
      'd.mime_type',
      'd.file_size_bytes',
      'd.status',
      'd.virus_scan_status',
      'd.created_at',
      'u.id as caretaker_user_id',
      'u.full_name as caretaker_name',
      'u.email as caretaker_email',
      'c.verification_status as caretaker_status',
      'v.id as verification_id',
      'v.extracted_json',
      'v.analysis_json',
      'v.issues_json',
      'v.ai_recommendation',
      'v.is_mock_ai',
      'v.model_name',
      'v.admin_decision',
      'v.admin_notes',
      'v.reviewed_at'
    )
    .orderBy('d.created_at', 'desc');

  if (statusFilter && statusFilter !== 'all') {
    q = q.where('d.status', statusFilter);
  }
  return q.limit(200);
}

export async function decideDocumentVerification({ documentId, adminId, decision, notes = '', ip = '' }) {
  const validDecisions = new Set(['approved', 'rejected', 'resubmission_required']);
  if (!validDecisions.has(decision)) {
    throw createHttpError(400, 'Invalid verification decision.');
  }

  const doc = await db('caretaker_documents as d')
    .join('caretakers as c', 'c.id', 'd.caretaker_id')
    .select('d.*', 'c.user_id as caretaker_user_id')
    .where('d.id', documentId)
    .first();
  if (!doc) throw createHttpError(404, 'Document not found.');

  const newStatus = decision === 'approved' ? 'verified' : decision;

  await db.transaction(async (trx) => {
    await trx('caretaker_documents')
      .where({ id: documentId })
      .update({ status: newStatus, updated_at: trx.fn.now() });

    const existingVer = await trx('document_verifications')
      .where({ document_id: documentId })
      .first();

    if (existingVer) {
      await trx('document_verifications')
        .where({ id: existingVer.id })
        .update({
          reviewed_by: adminId,
          admin_decision: decision,
          admin_notes: notes || null,
          reviewed_at: trx.fn.now(),
          updated_at: trx.fn.now(),
        });
    } else {
      await trx('document_verifications').insert({
        id: crypto.randomUUID(),
        document_id: documentId,
        caretaker_id: doc.caretaker_id,
        reviewed_by: adminId,
        admin_decision: decision,
        admin_notes: notes || null,
        reviewed_at: trx.fn.now(),
      });
    }

    // Update caretaker profile badge status
    await trx('caretakers')
      .where({ id: doc.caretaker_id })
      .update({ verification_status: newStatus, updated_at: trx.fn.now() });
  });

  await logAdminAction({
    adminId,
    action: `document_${decision}`,
    entityType: 'caretaker_document',
    entityId: documentId,
    details: { caretakerId: doc.caretaker_id, documentType: doc.document_type, notes },
    ip,
  });

  await createNotification({
    userId: doc.caretaker_user_id,
    type: decision === 'approved' ? 'document_approved' : 'document_rejected',
    title:
      decision === 'approved'
        ? 'Document Approved — You Are Verified'
        : decision === 'resubmission_required'
          ? 'Document Resubmission Requested'
          : 'Document Rejected',
    body:
      decision === 'approved'
        ? `Your ${doc.document_type.replaceAll('_', ' ')} has been approved. Your Verified badge is now active.`
        : `Status updated for ${doc.document_type.replaceAll('_', ' ')}. ${notes || 'Please check your dashboard.'}`,
    link: '/caretaker',
  });

  return db('caretaker_documents').where({ id: documentId }).first();
}
