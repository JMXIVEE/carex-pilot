import crypto from 'node:crypto';
import readline from 'node:readline';
import { db } from '../config/db.js';
import { hashPassword } from '../utils/password.js';

function ask(rl, question) {
  return new Promise((resolve) => rl.question(question, (ans) => resolve(ans.trim())));
}

function askHidden(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: true,
    });
    const origWrite = rl._writeToOutput;
    rl._writeToOutput = function writeMasked(str) {
      if (str.includes('\n') || str.includes('\r')) {
        origWrite.call(rl, str);
      } else if (rl.stdoutMuted) {
        origWrite.call(rl, '*');
      } else {
        origWrite.call(rl, str);
      }
    };
    rl.stdoutMuted = false;
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write('\n');
      resolve(answer);
    });
    rl.stdoutMuted = true;
  });
}

async function main() {
  console.log('\n=== CAREX PILOT — Administrator Account Creation ===');
  console.log('Administrators cannot be created through public registration.\n');

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  let fullName;
  let email;
  try {
    fullName = await ask(rl, 'Full name: ');
    email = (await ask(rl, 'Email address: ')).toLowerCase();
  } finally {
    rl.close();
  }

  if (fullName.length < 2) {
    console.error('Error: Full name must be at least 2 characters.');
    process.exit(1);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    console.error('Error: Enter a valid email address.');
    process.exit(1);
  }

  const password = await askHidden('Password (min 12 chars, letters + numbers): ');
  const confirm = await askHidden('Confirm password: ');

  if (password !== confirm) {
    console.error('Error: Passwords do not match.');
    process.exit(1);
  }
  if (password.length < 12 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    console.error('Error: Admin password must be at least 12 characters with letters and numbers.');
    process.exit(1);
  }

  const existing = await db('users').where({ email }).first();
  if (existing) {
    console.error('Error: An account with that email already exists.');
    process.exit(1);
  }

  const passwordHash = await hashPassword(password);
  const id = crypto.randomUUID();
  await db('users').insert({
    id,
    role: 'admin',
    full_name: fullName,
    email,
    phone: null,
    password_hash: passwordHash,
    is_active: true,
    is_blocked: false,
    email_verified_at: db.fn.now(),
    is_demo: false,
  });

  console.log(`\nAdministrator account created for ${email} (id: ${id}).`);
  console.log('Log in via /login using the Administrator role option.\n');
}

main()
  .catch((err) => {
    console.error('Failed to create administrator account:', err.message);
    process.exit(1);
  })
  .finally(async () => {
    await db.destroy();
  });
