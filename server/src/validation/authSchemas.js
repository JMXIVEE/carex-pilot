import { z } from 'zod';

const safeName = z
  .string()
  .trim()
  .min(2, 'Full name must be at least 2 characters')
  .max(120, 'Full name is too long')
  .refine((v) => !/[\r\n\0]/.test(v), 'Name contains invalid characters');

const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .email('Enter a valid email address')
  .max(190, 'Email is too long')
  .refine((v) => !/[\r\n\0]/.test(v), 'Email contains invalid characters');

const phoneField = z
  .string()
  .trim()
  .max(25)
  .regex(/^[+0-9()\-\s]{7,25}$/, 'Enter a valid phone number')
  .optional()
  .or(z.literal(''));

const passwordField = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must be 128 characters or fewer')
  .refine((v) => /[A-Za-z]/.test(v) && /[0-9]/.test(v), {
    message: 'Password must include at least one letter and one number',
  });

const stringList = z
  .union([
    z.array(z.string().trim().min(1).max(80)).max(25),
    z
      .string()
      .max(500)
      .transform((s) =>
        s
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean)
          .slice(0, 25)
      ),
  ])
  .optional()
  .default([]);

// Public registration NEVER allows role='admin'.
const patientRegisterSchema = z.object({
  role: z.literal('patient'),
  fullName: safeName,
  email: emailField,
  phone: phoneField,
  password: passwordField,
  confirmPassword: z.string(),
  age: z.coerce.number().int().min(0).max(120).optional().nullable(),
  dateOfBirth: z.string().trim().max(20).optional().or(z.literal('')),
  gender: z.string().trim().max(30).optional().or(z.literal('')),
  address: z.string().trim().max(255).optional().or(z.literal('')),
  area: z.string().trim().max(120).optional().or(z.literal('')),
  city: z.string().trim().min(2, 'City is required').max(80),
  emergencyContact: z.string().trim().max(120).optional().or(z.literal('')),
});

const caretakerRegisterSchema = z.object({
  role: z.literal('caretaker'),
  fullName: safeName,
  email: emailField,
  phone: phoneField,
  password: passwordField,
  confirmPassword: z.string(),
  gender: z.string().trim().max(30).optional().or(z.literal('')),
  experienceYears: z.coerce.number().min(0).max(60).optional().default(0),
  skills: stringList,
  qualifications: stringList,
  certifications: stringList,
  languages: stringList,
  serviceLocation: z.string().trim().max(180).optional().or(z.literal('')),
  area: z.string().trim().max(120).optional().or(z.literal('')),
  city: z.string().trim().min(2, 'City is required').max(80),
  about: z.string().trim().max(1000).optional().or(z.literal('')),
  documentType: z
    .enum([
      'degree_certificate',
      'caregiving_certificate',
      'training_certificate',
      'experience_certificate',
      'id_proof',
      'other',
    ])
    .optional()
    .default('caregiving_certificate'),
});

export const registerSchema = z
  .discriminatedUnion('role', [patientRegisterSchema, caretakerRegisterSchema])
  .refine((d) => d.password === d.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, 'Password is required').max(128),
  // UX hint only — server ALWAYS determines role from database account
  roleHint: z.enum(['patient', 'caretaker', 'admin']).optional(),
  rememberMe: z.boolean().optional().default(false),
});

export const forgotPasswordSchema = z.object({
  email: emailField,
});

export const resetPasswordSchema = z
  .object({
    token: z.string().trim().min(20, 'Invalid or expired reset link').max(200),
    password: passwordField,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });
