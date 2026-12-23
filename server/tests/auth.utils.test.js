import assert from 'node:assert/strict';
import test from 'node:test';
import {
  coarseIp,
  escapeHtml,
  hasHeaderInjection,
  parseDeviceLabel,
  safeEqualStrings,
  sha256Hex,
  stripControlAndNewlines,
} from '../src/utils/crypto.js';
import { hashPassword, verifyPassword } from '../src/utils/password.js';
import { registerSchema, loginSchema } from '../src/validation/authSchemas.js';

test('Argon2id hashes passwords and never stores plaintext', async () => {
  const plain = 'CarexTestPass123';
  const hash = await hashPassword(plain);
  assert.ok(hash.startsWith('$argon2id$'), 'Expected Argon2id PHC hash prefix');
  assert.equal(hash.includes(plain), false, 'Hash must not contain plaintext password');
  assert.equal(await verifyPassword(hash, plain), true);
  assert.equal(await verifyPassword(hash, 'WrongPass123'), false);
});

test('Public registration schema rejects admin role', () => {
  const attempt = registerSchema.safeParse({
    role: 'admin',
    fullName: 'Evil Admin',
    email: 'evil@example.com',
    password: 'Password123',
    confirmPassword: 'Password123',
    city: 'Bengaluru',
  });
  assert.equal(attempt.success, false, 'Public admin signup must be rejected');
});

test('Public registration strips unknown fields and validates patient/caretaker', () => {
  const validPatient = registerSchema.safeParse({
    role: 'patient',
    fullName: 'Asha Rao',
    email: 'asha@example.test',
    phone: '+91 9876543210',
    password: 'Password123',
    confirmPassword: 'Password123',
    city: 'Bengaluru',
    isBlocked: false,
    roleOverride: 'admin',
  });
  assert.equal(validPatient.success, true);
  assert.equal('isBlocked' in validPatient.data, false);
  assert.equal('roleOverride' in validPatient.data, false);
});

test('Login schema accepts roleHint as UX hint only', () => {
  const res = loginSchema.safeParse({
    email: 'USER@EXAMPLE.TEST',
    password: 'Password123',
    roleHint: 'caretaker',
    rememberMe: true,
  });
  assert.equal(res.success, true);
  assert.equal(res.data.email, 'user@example.test');
});

test('Email escaping and CRLF header injection guards work', () => {
  assert.equal(escapeHtml('<script>alert("x")</script>'), '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;');
  assert.equal(hasHeaderInjection('Subject\r\nBcc: evil@example.com'), true);
  assert.equal(hasHeaderInjection('Normal Subject'), false);
  assert.equal(stripControlAndNewlines('Hello\r\nWorld\tTest'), 'Hello World Test');
});

test('Coarse IP masking, device label, and safe compare helpers', () => {
  assert.equal(coarseIp('::ffff:192.168.10.42'), '192.168.10.0/24');
  assert.equal(coarseIp('127.0.0.1'), '127.0.0.0/24');
  assert.equal(parseDeviceLabel('Mozilla/5.0 (Windows NT 10.0) Chrome/131.0'), 'Chrome on Windows');
  assert.equal(safeEqualStrings('abc', 'abc'), true);
  assert.equal(safeEqualStrings('abc', 'abd'), false);
  assert.equal(sha256Hex('token').length, 64);
});
