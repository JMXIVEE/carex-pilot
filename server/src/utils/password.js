import argon2 from 'argon2';

const ARGON_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 19456, // 19 MiB (OWASP baseline)
  timeCost: 2,
  parallelism: 1,
};

// Dummy Argon2id hash generated lazily once at boot to equalize timing when email is unknown.
let dummyHashPromise = null;

export async function hashPassword(plainPassword) {
  return argon2.hash(plainPassword, ARGON_OPTIONS);
}

export async function verifyPassword(storedHash, plainPassword) {
  try {
    return await argon2.verify(storedHash, plainPassword);
  } catch {
    return false;
  }
}

export async function verifyDummyPassword(plainPassword) {
  if (!dummyHashPromise) {
    dummyHashPromise = hashPassword('carex-pilot-nonexistent-timing-equalizer');
  }
  const dummy = await dummyHashPromise;
  await verifyPassword(dummy, plainPassword);
  return false;
}
