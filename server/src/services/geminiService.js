import { z } from 'zod';
import { env } from '../config/env.js';

export const documentAnalysisSchema = z.object({
  isQualifiedCaretaker: z.boolean().default(false),
  authenticityScore: z.number().min(0).max(100).default(0),
  candidateName: z.string().nullable(),
  qualification: z.string().nullable(),
  institution: z.string().nullable(),
  courseOrDegree: z.string().nullable(),
  certificateNumber: z.string().nullable(),
  issueDate: z.string().nullable(),
  expiryDate: z.string().nullable(),
  organization: z.string().nullable(),
  relevantSkills: z.array(z.string()).default([]),
  missingInformation: z.array(z.string()).default([]),
  inconsistencies: z.array(z.string()).default([]),
  suspiciousIndicators: z.array(z.string()).default([]),
  recommendation: z.enum(['approve', 'manual_review', 'reject', 'resubmit']),
  summary: z.string(),
});

const ASSISTANT_SYSTEM_PROMPT = `You are CARE X PILOT AI for CAREX PILOT, a healthcare caregiving coordination marketplace.
You may help with: platform guidance, caretaker search assistance, booking steps, subscription plan explanations (Free ₹0, Premium ₹199/month, Family Care ₹499/month, Instant Care ₹99), and general non-diagnostic caregiving tips.
STRICT SAFETY RULES:
- Never diagnose medical conditions.
- Never prescribe medications or change dosages.
- Never replace licensed doctors, nurses, or emergency medical professionals.
- Never provide false reassurance during urgent symptoms. For any emergency (chest pain, breathing trouble, unconsciousness, severe bleeding, stroke signs), clearly direct the user to call local emergency services (e.g., 112 / 108 in India) immediately.
- Keep responses concise, plain, and specific.`;

const FALLBACK_MODELS = [
  'gemini-flash-lite-latest',
  'gemini-3.1-flash-lite',
  'gemini-3-flash-preview',
  'gemini-flash-latest',
];

async function callGeminiWithFallback(requestBody, timeoutMs = 20000) {
  const candidates = [
    ...new Set([env.GEMINI_MODEL, ...FALLBACK_MODELS].filter(Boolean).map((m) => m.replace(/^models\//, ''))),
  ];

  let lastStatus = 0;
  for (const model of candidates) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(timeoutMs),
        body: JSON.stringify(requestBody),
      });

      if (res.ok) {
        return { data: await res.json(), modelName: model };
      }
      lastStatus = res.status;
      // Retry next fallback model on deprecated (404), overloaded (503/500), or per-model quota (429)
      if (![404, 429, 500, 503].includes(res.status)) {
        throw new Error(`Gemini API (${model}) returned HTTP ${res.status}`);
      }
    } catch (err) {
      if (err?.name === 'TimeoutError' || err?.name === 'AbortError') {
        lastStatus = 504;
        continue;
      }
      throw err;
    }
  }

  throw new Error(`Gemini API returned HTTP ${lastStatus || 503}`);
}

/**
 * Calls Gemini REST API with JSON output and strict Zod validation.
 * Runs in clearly labelled [MOCK] mode when GEMINI_API_KEY is unset.
 */
export async function analyzeCaretakerDocument({ buffer, mimeType, documentType, caretakerName }) {
  if (!env.GEMINI_API_KEY) {
    // Explicit [MOCK] mode — never pretends to be real AI analysis
    const mockParsed = documentAnalysisSchema.parse({
      isQualifiedCaretaker: false,
      authenticityScore: 0,
      candidateName: caretakerName || null,
      qualification: documentType.replaceAll('_', ' '),
      institution: null,
      courseOrDegree: null,
      certificateNumber: null,
      issueDate: null,
      expiryDate: null,
      organization: null,
      relevantSkills: [],
      missingInformation: [
        '[MOCK] No live GEMINI_API_KEY configured — automatic OCR/extraction did not run.',
        'Administrator must visually inspect the uploaded file directly.',
      ],
      inconsistencies: [],
      suspiciousIndicators: [],
      recommendation: 'manual_review',
      summary:
        '[MOCK] Simulated recommendation only because GEMINI_API_KEY is not configured. Admin visual review is required before approving.',
    });

    return {
      parsed: mockParsed,
      isMock: true,
      modelName: 'mock-document-analyzer',
    };
  }

  const prompt = `Inspect this uploaded caretaker certificate (${documentType}) for candidate "${caretakerName}".
Determine whether this document genuinely demonstrates relevant healthcare, nursing, caregiving, physiotherapy, first-aid, BLS/ACLS, medical degree/diploma, or valid government ID qualifications for a CareX Pilot caretaker.
Extract fields into strict JSON matching this schema:
{
  "isQualifiedCaretaker": boolean,
  "authenticityScore": number (0 to 100),
  "candidateName": string|null,
  "qualification": string|null,
  "institution": string|null,
  "courseOrDegree": string|null,
  "certificateNumber": string|null,
  "issueDate": string|null,
  "expiryDate": string|null,
  "organization": string|null,
  "relevantSkills": string[],
  "missingInformation": string[],
  "inconsistencies": string[],
  "suspiciousIndicators": string[],
  "recommendation": "approve" | "manual_review" | "reject" | "resubmit",
  "summary": string
}
Set "isQualifiedCaretaker": true and "recommendation": "approve" ONLY if the document clearly appears to be a legitimate nursing, medical, caregiving, first-aid, rehabilitation, or healthcare qualification certificate with readable details and no red flags. Otherwise set "isQualifiedCaretaker": false and explain clearly in "summary" and "inconsistencies" / "missingInformation".`;

  const base64Data = buffer.toString('base64');

  const { data: body, modelName } = await callGeminiWithFallback(
    {
      contents: [
        {
          parts: [
            { text: prompt },
            { inline_data: { mime_type: mimeType, data: base64Data } },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: 'application/json',
      },
    },
    25000
  );

  const rawText = (body?.candidates?.[0]?.content?.parts?.[0]?.text || '{}')
    .replace(/^```json\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  const parsedJson = JSON.parse(rawText);
  const validated = documentAnalysisSchema.parse(parsedJson);

  return {
    parsed: validated,
    isMock: false,
    modelName,
  };
}

/**
 * CareX AI Assistant backend handler (Section 18).
 */
export async function generateAssistantReply({ message, history = [] }) {
  const safeInput = String(message || '').trim().slice(0, 1000);
  const emergencyPattern = /\b(chest pain|can't breathe|cannot breathe|unconscious|stroke|seizure|severe bleeding|heart attack|suicide|emergency)\b/i;

  if (emergencyPattern.test(safeInput)) {
    return {
      reply:
        'If this is a medical emergency, please call your local emergency number immediately (112 or 108 in India) or go to the nearest hospital emergency department. CAREX PILOT and Instant Care are not emergency medical services.',
      isEmergency: true,
      isMock: !env.GEMINI_API_KEY,
      modelName: env.GEMINI_API_KEY ? env.GEMINI_MODEL : 'safety-rule',
    };
  }

  if (!env.GEMINI_API_KEY) {
    const lower = safeInput.toLowerCase();
    let reply =
      '[MOCK] Gemini API is not configured yet, so this is a built-in help guide response. ';
    if (lower.includes('plan') || lower.includes('price') || lower.includes('subscription') || lower.includes('cost')) {
      reply +=
        'Plans: Free (₹0, basic search + 5 smart matches/day), Premium (₹199/month, priority matching, unlimited searches, AI assistant), and Family Care (₹499/month, up to 6 patient profiles, priority matching). Instant Care is ₹99 per request.';
    } else if (lower.includes('book') || lower.includes('appointment')) {
      reply +=
        'To book: open Find Caretakers, compare verified caretakers and their match breakdown, choose Book Appointment, pick date/time and notes, and submit. Normal bookings confirm when the caretaker accepts (unless payment-for-booking is enabled).';
    } else if (lower.includes('verify') || lower.includes('document')) {
      reply +=
        'Caretakers upload PDF/JPG/PNG certificates and ID proofs in their dashboard. Documents go through AI-assisted extraction (mock mode without Gemini key) and final Administrator approval before the Verified badge appears.';
    } else if (lower.includes('instant')) {
      reply +=
        'Instant Care is ₹99 per request for priority caretaker discovery. Availability is not guaranteed and it is not an emergency medical service. If nobody accepts within 15 minutes, it expires and triggers the refund workflow.';
    } else {
      reply +=
        'I can explain how to find and compare caretakers, book appointments, manage subscriptions, or use Instant Care. Note: I do not diagnose conditions or prescribe medicines.';
    }
    return {
      reply,
      isEmergency: false,
      isMock: true,
      modelName: 'mock-assistant',
    };
  }

  const contents = [
    ...history.slice(-6).map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: String(m.content || '').slice(0, 800) }],
    })),
    { role: 'user', parts: [{ text: safeInput }] },
  ];

  const { data, modelName } = await callGeminiWithFallback(
    {
      system_instruction: { parts: [{ text: ASSISTANT_SYSTEM_PROMPT }] },
      contents,
      generationConfig: {
        temperature: 0.4,
        maxOutputTokens: 1024,
      },
    },
    20000
  );

  const reply =
    data?.candidates?.[0]?.content?.parts?.[0]?.text ||
    'I could not generate a response right now. Please try rephrasing your question.';

  return {
    reply: reply.slice(0, 2000),
    isEmergency: false,
    isMock: false,
    modelName,
  };
}
