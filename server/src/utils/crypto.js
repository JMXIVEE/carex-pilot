import crypto from 'node:crypto';

export function sha256Hex(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}

export function randomToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('base64url');
}

export function safeEqualStrings(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Masks the last IPv4 octet or IPv6 suffix so auth logs/emails keep only coarse location data.
 */
export function coarseIp(rawIp) {
  if (!rawIp || typeof rawIp !== 'string') return 'unknown';
  const cleaned = rawIp.replace(/^::ffff:/, '').trim();
  if (cleaned.includes('.')) {
    const parts = cleaned.split('.');
    if (parts.length === 4) return `${parts[0]}.${parts[1]}.${parts[2]}.0/24`;
  }
  if (cleaned.includes(':')) {
    const parts = cleaned.split(':');
    return `${parts.slice(0, 3).join(':')}::/48`;
  }
  return 'unknown';
}

export function parseDeviceLabel(userAgent = '') {
  const ua = String(userAgent);
  let browser = 'Browser';
  if (/Edg\//i.test(ua)) browser = 'Edge';
  else if (/Chrome\//i.test(ua)) browser = 'Chrome';
  else if (/Firefox\//i.test(ua)) browser = 'Firefox';
  else if (/Safari\//i.test(ua)) browser = 'Safari';

  let os = 'Device';
  if (/Windows/i.test(ua)) os = 'Windows';
  else if (/Android/i.test(ua)) os = 'Android';
  else if (/iPhone|iPad/i.test(ua)) os = 'iOS';
  else if (/Mac OS X/i.test(ua)) os = 'macOS';
  else if (/Linux/i.test(ua)) os = 'Linux';

  return `${browser} on ${os}`;
}

export function escapeHtml(input) {
  return String(input ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function stripControlAndNewlines(input, maxLen = 200) {
  return String(input ?? '')
    .replace(/[\r\n\t\0-\x1F\x7F]+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function hasHeaderInjection(input) {
  return /[\r\n\0]/.test(String(input ?? ''));
}

export function generateReceiptRef() {
  const rand = crypto.randomBytes(4).toString('hex').toUpperCase();
  const stamp = new Date().toISOString().slice(2, 10).replaceAll('-', '');
  return `CXP-${stamp}-${rand}`;
}
