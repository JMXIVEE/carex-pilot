import { z } from 'zod';

export const CARE_CATEGORIES = [
  'Elderly Care',
  'Disability Assistance',
  'Personal Care',
  'Companion Care',
  'Mobility Assistance',
  'Medication Assistance',
  'Post-Hospital Support',
  'Daily Assistance',
];

const listField = z
  .union([
    z.array(z.string().trim().min(1).max(80)).max(30),
    z
      .string()
      .max(600)
      .transform((s) =>
        s
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean)
          .slice(0, 30)
      ),
  ])
  .optional()
  .default([]);

export const uuidParamSchema = z.object({
  id: z.string().uuid('Invalid identifier'),
});

export const patientProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(25).optional().or(z.literal('')).nullable(),
  age: z.coerce.number().int().min(0).max(120).nullable().optional(),
  dateOfBirth: z.string().trim().max(20).optional().or(z.literal('')).nullable(),
  gender: z.string().trim().max(30).optional().or(z.literal('')).nullable(),
  address: z.string().trim().max(255).optional().or(z.literal('')).nullable(),
  area: z.string().trim().max(120).optional().or(z.literal('')).nullable(),
  city: z.string().trim().min(2).max(80),
  lat: z.coerce.number().min(-90).max(90).nullable().optional(),
  lng: z.coerce.number().min(-180).max(180).nullable().optional(),
  mobilityRequirements: z.string().trim().max(600).optional().or(z.literal('')).nullable(),
  careAssistanceRequirements: z.string().trim().max(600).optional().or(z.literal('')).nullable(),
  medicationAssistance: z.boolean().optional().default(false),
  personalCareRequirements: z.boolean().optional().default(false),
  preferredCaretaker: z.string().trim().max(120).optional().or(z.literal('')).nullable(),
  preferredTiming: z.string().trim().max(120).optional().or(z.literal('')).nullable(),
  emergencyContact: z.string().trim().max(120).optional().or(z.literal('')).nullable(),
  additionalNotes: z.string().trim().max(1000).optional().or(z.literal('')).nullable(),
});

export const careRequirementSchema = z.object({
  patientId: z.string().uuid().nullable().optional(),
  patientAge: z.coerce.number().int().min(0).max(120).nullable().optional(),
  careType: z.enum(CARE_CATEGORIES),
  requiredSkills: listField,
  preferredGender: z.string().trim().max(30).optional().or(z.literal('')).nullable(),
  preferredDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD date format')
    .nullable()
    .optional()
    .or(z.literal('')),
  preferredStartTime: z
    .string()
    .regex(/^\d{2}:\d{2}(:\d{2})?$/, 'Use HH:MM time format')
    .nullable()
    .optional()
    .or(z.literal('')),
  serviceDurationHours: z.coerce.number().min(0.5).max(24).nullable().optional(),
  area: z.string().trim().max(120).optional().or(z.literal('')).nullable(),
  city: z.string().trim().min(2).max(80),
  lat: z.coerce.number().min(-90).max(90).nullable().optional(),
  lng: z.coerce.number().min(-180).max(180).nullable().optional(),
  specialRequirements: z.string().trim().max(1000).optional().or(z.literal('')).nullable(),
});

export const caretakerProfileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  phone: z
    .string()
    .trim()
    .max(25)
    .regex(/^[+0-9()\-\s]{7,25}$/, 'Enter a valid phone number')
    .optional()
    .or(z.literal('')),
  gender: z.string().trim().max(30).optional().or(z.literal('')).nullable(),
  experienceYears: z.coerce.number().min(0).max(60).optional(),
  skills: listField,
  careCategories: listField,
  qualifications: listField,
  certifications: listField,
  languages: listField,
  serviceLocation: z.string().trim().max(180).optional().or(z.literal('')).nullable(),
  area: z.string().trim().max(120).optional().or(z.literal('')).nullable(),
  city: z.string().trim().min(2).max(80).optional(),
  lat: z.coerce.number().min(-90).max(90).nullable().optional(),
  lng: z.coerce.number().min(-180).max(180).nullable().optional(),
  hourlyRateInr: z.coerce.number().int().min(100).max(10000).optional(),
  dailyRateInr: z.coerce.number().int().min(300).max(50000).optional(),
  about: z.string().trim().max(1200).optional().or(z.literal('')).nullable(),
  isAvailableNow: z.boolean().optional(),
});

export const weeklyAvailabilitySchema = z.object({
  slots: z
    .array(
      z.object({
        dayOfWeek: z.coerce.number().int().min(0).max(6),
        startTime: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/),
        endTime: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/),
        isActive: z.boolean().optional().default(true),
      })
    )
    .max(42),
});

export const availabilityExceptionSchema = z.object({
  exceptionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/).nullable().optional().or(z.literal('')),
  endTime: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/).nullable().optional().or(z.literal('')),
  exceptionType: z.enum(['leave', 'unavailable', 'extra']),
  note: z.string().trim().max(200).optional().or(z.literal('')).nullable(),
});
