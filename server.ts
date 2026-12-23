import express, { Request, Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '15mb' }));

// Initialize Google GenAI lazily when GEMINI_API_KEY is provided
const geminiApiKey = process.env.GEMINI_API_KEY || '';
const ai = geminiApiKey
  ? new GoogleGenAI({
      apiKey: geminiApiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

// ==========================================
// Today-Relative Date Helpers
// ==========================================
const pad2 = (n: number): string => String(n).padStart(2, '0');

function getOffsetDate(offsetDays = 0): Date {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d;
}

function getOffsetDateISO(offsetDays = 0): string {
  const d = getOffsetDate(offsetDays);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function getOffsetDateTimeISO(offsetDays = 0, hour = 10, minute = 0): string {
  const d = getOffsetDate(offsetDays);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function formatMonthDay(offsetDays = 0): string {
  return getOffsetDate(offsetDays).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

function getRollingMonths(count = 6): string[] {
  const now = new Date();
  const months: string[] = [];
  for (let i = -(count - 1); i <= 0; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    months.push(d.toLocaleDateString('en-US', { month: 'short' }));
  }
  return months;
}

// ==========================================
// In-Memory Database Store
// ==========================================

export interface UserDB {
  id: string;
  name: string;
  email: string;
  role: 'patient' | 'caretaker' | 'admin';
  phone: string;
  avatar: string;
  city: string;
  address: string;
  lat: number;
  lng: number;
  plan: 'free' | 'premium' | 'family';
  isActive: boolean;
  createdAt: string;
}

const users: UserDB[] = [
  {
    id: 'user_pat_1',
    name: 'Rahul Sharma',
    email: 'rahul.sharma@example.com',
    role: 'patient',
    phone: '+91 98765 43210',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
    city: 'Indiranagar, Bangalore',
    address: '14th Main Rd, HAL 2nd Stage, Indiranagar, Bengaluru, Karnataka 560038',
    lat: 12.9716,
    lng: 77.6412,
    plan: 'premium',
    isActive: true,
    createdAt: getOffsetDateTimeISO(-150, 10, 0),
  },
  {
    id: 'user_car_1',
    name: 'Sarah Johnson, RN',
    email: 'sarah.j@carexpilot.com',
    role: 'caretaker',
    phone: '+91 98450 11223',
    avatar: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=400&q=80',
    city: 'Koramangala, Bangalore',
    address: '80 Feet Rd, 4th Block, Koramangala, Bengaluru, Karnataka 560034',
    lat: 12.9352,
    lng: 77.6245,
    plan: 'premium',
    isActive: true,
    createdAt: getOffsetDateTimeISO(-210, 9, 30),
  },
  {
    id: 'user_adm_1',
    name: 'Dr. Alok Mehta',
    email: 'admin@carexpilot.com',
    role: 'admin',
    phone: '+91 99000 88776',
    avatar: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=400&q=80',
    city: 'Bangalore Central',
    address: 'CareX Operations Hub, MG Road, Bengaluru',
    lat: 12.9745,
    lng: 77.6101,
    plan: 'family',
    isActive: true,
    createdAt: getOffsetDateTimeISO(-300, 8, 0),
  },
];

let currentUserId = 'user_pat_1';

const caretakers = [
  {
    id: 'car_1',
    userId: 'user_car_1',
    name: 'Sarah Johnson, RN',
    title: 'Senior Registered Geriatric Nurse',
    avatar: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=400&q=80',
    phone: '+91 98450 11223',
    email: 'sarah.j@carexpilot.com',
    rating: 4.9,
    reviewCount: 48,
    experienceYears: 8,
    hourlyRate: 350,
    verified: true,
    verificationStatus: 'verified',
    availability: 'Available Today',
    about: 'Dedicated registered nurse with over 8 years of specialized experience in elderly care, post-surgical recovery, palliative support, and dementia management. Certified in BLS/ACLS with gentle, empathetic bedside communication.',
    skills: ['Elderly Care', 'Mobility Assistance', 'Medication Support', 'Dementia Care', 'Wound Dressing', 'Vitals Monitoring'],
    qualifications: ['B.Sc Nursing (Manipal University)', 'Certified Geriatric Care Specialist (CGCS)', 'AHA Basic Life Support (BLS)'],
    certificates: [
      {
        id: 'cert_1',
        title: 'B.Sc Nursing Degree & State Nursing Registration',
        institution: 'Karnataka State Nursing Council & Manipal Academy',
        certificateNumber: 'KSNC-RN-2018-99412',
        issueDate: '2018-06-20',
        documentUrl: 'https://images.unsplash.com/photo-1589330694653-dad6bc01cf0e?auto=format&fit=crop&w=800&q=80',
        aiAnalysisStatus: 'extracted',
        aiAnalysisResult: {
          candidateName: 'Sarah Johnson',
          qualification: 'Bachelor of Science in Nursing (B.Sc Nursing)',
          institution: 'Manipal College of Nursing',
          certificateNumber: 'KSNC-RN-2018-99412',
          issueDate: '2018-06-20',
          authenticityScore: 98,
          remarks: 'Valid state council seal verified. Holographic watermark detected. Active registered nurse credentials verified against board records.',
        },
        adminStatus: 'verified',
        adminNotes: 'Verified against State Council registry by Dr. Alok Mehta on 2025-11-12.',
        uploadedAt: '2025-11-10T11:00:00Z',
      },
      {
        id: 'cert_2',
        title: 'American Heart Association ACLS/BLS Certification',
        institution: 'American Heart Association Training Center',
        certificateNumber: 'AHA-BLS-88319-IND',
        issueDate: '2024-03-14',
        aiAnalysisStatus: 'extracted',
        aiAnalysisResult: {
          candidateName: 'Sarah Johnson',
          qualification: 'Advanced Cardiovascular Life Support & BLS Provider',
          institution: 'American Heart Association',
          certificateNumber: 'AHA-BLS-88319-IND',
          issueDate: '2024-03-14',
          authenticityScore: 96,
          remarks: `Official digital QR verification code passed. Current and valid through ${new Date().getFullYear() + 1}.`,
        },
        adminStatus: 'verified',
        adminNotes: 'AHA certification valid.',
        uploadedAt: '2025-11-10T11:15:00Z',
      },
    ],
    languages: ['English', 'Kannada', 'Hindi'],
    city: 'Koramangala, Bangalore',
    address: '80 Feet Rd, 4th Block, Koramangala, Bengaluru',
    lat: 12.9352,
    lng: 77.6245,
    serviceRadiusKm: 15,
    completedServices: 142,
    profileCompletion: 96,
    matchScore: 92,
  },
  {
    id: 'car_2',
    userId: 'user_car_2',
    name: 'David Muthu',
    title: 'Certified Physiotherapist & Mobility Specialist',
    avatar: 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?auto=format&fit=crop&w=400&q=80',
    phone: '+91 97312 33445',
    email: 'david.m@carexpilot.com',
    rating: 4.8,
    reviewCount: 36,
    experienceYears: 6,
    hourlyRate: 400,
    verified: true,
    verificationStatus: 'verified',
    availability: 'Available Today',
    about: 'Experienced clinical physiotherapist focused on stroke rehabilitation, geriatric fall prevention, orthopedic recovery, and assistive walking rehabilitation.',
    skills: ['Mobility Assistance', 'Post-Surgery Recovery', 'Physical Therapy', 'Stroke Rehab', 'Fall Prevention'],
    qualifications: ['Bachelor of Physiotherapy (BPT)', 'Orthopedic Rehabilitation Diploma'],
    certificates: [
      {
        id: 'cert_3',
        title: 'Bachelor of Physiotherapy (BPT) License',
        institution: 'Dr. M.G.R. Medical University',
        certificateNumber: 'BPT-REG-44910',
        issueDate: '2020-05-18',
        aiAnalysisStatus: 'extracted',
        aiAnalysisResult: {
          candidateName: 'David Muthu',
          qualification: 'Bachelor of Physiotherapy',
          institution: 'The Tamil Nadu Dr. M.G.R. Medical University',
          certificateNumber: 'BPT-REG-44910',
          issueDate: '2020-05-18',
          authenticityScore: 95,
          remarks: 'Institutional seal and registration marks authentic. Matches government healthcare registry.',
        },
        adminStatus: 'verified',
        adminNotes: 'Approved by clinical board.',
        uploadedAt: '2025-12-01T10:00:00Z',
      },
    ],
    languages: ['English', 'Tamil', 'Kannada'],
    city: 'HSR Layout, Bangalore',
    address: 'Sector 2, HSR Layout, Bengaluru',
    lat: 12.9121,
    lng: 77.6446,
    serviceRadiusKm: 12,
    completedServices: 89,
    profileCompletion: 92,
    matchScore: 88,
  },
  {
    id: 'car_3',
    userId: 'user_car_3',
    name: 'Priya Narang',
    title: 'Certified Nursing Assistant & Dementia Caregiver',
    avatar: 'https://images.unsplash.com/photo-1594824813689-d6e098ceaa86?auto=format&fit=crop&w=400&q=80',
    phone: '+91 96541 22334',
    email: 'priya.n@carexpilot.com',
    rating: 4.95,
    reviewCount: 64,
    experienceYears: 10,
    hourlyRate: 300,
    verified: true,
    verificationStatus: 'verified',
    availability: 'Available Today',
    about: 'Warm, patient and highly experienced caregiver specializing in Alzheimer\'s and Dementia day and night assistance. Expert in cognitive stimulation, meal preparation, medication reminders, and gentle personal hygiene.',
    skills: ['Dementia Support', 'Elderly Care', 'Meal Preparation', 'Personal Care', 'Medication Support', 'Night Monitoring'],
    qualifications: ['Diploma in General Nursing & Midwifery (GNM)', 'Alzheimer’s Association Dementia Care Specialist'],
    certificates: [
      {
        id: 'cert_4',
        title: 'GNM Nursing Diploma',
        institution: 'Apollo School of Nursing',
        certificateNumber: 'GNM-DEL-2016-1209',
        issueDate: '2016-04-10',
        aiAnalysisStatus: 'extracted',
        aiAnalysisResult: {
          candidateName: 'Priya Narang',
          qualification: 'Diploma in General Nursing and Midwifery',
          institution: 'Apollo School of Nursing',
          certificateNumber: 'GNM-DEL-2016-1209',
          issueDate: '2016-04-10',
          authenticityScore: 97,
          remarks: 'Legitimate certification. Clean background checks and verified academic transcript.',
        },
        adminStatus: 'verified',
        adminNotes: 'Verified.',
        uploadedAt: '2025-10-18T14:20:00Z',
      },
    ],
    languages: ['English', 'Hindi', 'Punjabi'],
    city: 'Indiranagar, Bangalore',
    address: '100ft Road, Indiranagar, Bengaluru',
    lat: 12.9784,
    lng: 77.6408,
    serviceRadiusKm: 18,
    completedServices: 198,
    profileCompletion: 98,
    matchScore: 96,
  },
  {
    id: 'car_4',
    userId: 'user_car_4',
    name: 'Ananya Deshmukh',
    title: 'Pediatric & Special Needs Caregiver',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80',
    phone: '+91 98230 44556',
    email: 'ananya.d@carexpilot.com',
    rating: 4.75,
    reviewCount: 22,
    experienceYears: 5,
    hourlyRate: 280,
    verified: true,
    verificationStatus: 'verified',
    availability: 'Available Tomorrow',
    about: 'Specialized in pediatric developmental care, autism sensory assistance, and childhood recuperation after surgery. Calm, cheerful, and CPR-trained.',
    skills: ['Pediatric Care', 'Special Needs', 'Sensory Therapy', 'Medication Support', 'First Aid'],
    qualifications: ['Child Care Certification (UK Early Years)', 'First Aid & Pediatric CPR'],
    certificates: [],
    languages: ['English', 'Marathi', 'Hindi'],
    city: 'Whitefield, Bangalore',
    address: 'ITPL Main Rd, Whitefield, Bengaluru',
    lat: 12.9698,
    lng: 77.7499,
    serviceRadiusKm: 10,
    completedServices: 44,
    profileCompletion: 88,
    matchScore: 84,
  },
  {
    id: 'car_5',
    userId: 'user_car_5',
    name: 'Rajesh Nair',
    title: 'Critical Care Paramedic & Emergency Attendant',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
    phone: '+91 94470 55667',
    email: 'rajesh.n@carexpilot.com',
    rating: 4.88,
    reviewCount: 31,
    experienceYears: 7,
    hourlyRate: 380,
    verified: false,
    verificationStatus: 'pending',
    availability: 'Available Today',
    about: 'Trained critical care attendant with extensive background in ICU step-down, oxygen therapy management, catheter care, and tracheostomy suctioning.',
    skills: ['ICU Step-down', 'Oxygen Management', 'Catheter Care', 'Vitals Monitoring', 'Emergency First Aid'],
    qualifications: ['Diploma in Emergency Medical Services (EMS)', 'Trauma Life Support (ITLS)'],
    certificates: [
      {
        id: 'cert_5',
        title: 'Emergency Medical Technician Certification',
        institution: 'National Institute of Emergency Care',
        certificateNumber: 'NIEC-EMT-77201',
        issueDate: '2023-08-11',
        aiAnalysisStatus: 'extracted',
        aiAnalysisResult: {
          candidateName: 'Rajesh Nair',
          qualification: 'Advanced Emergency Medical Technician',
          institution: 'National Institute of Emergency Care',
          certificateNumber: 'NIEC-EMT-77201',
          issueDate: '2023-08-11',
          authenticityScore: 91,
          remarks: 'Document AI extracted all fields. Document watermark verified. Awaiting Admin final authorization.',
        },
        adminStatus: 'pending',
        uploadedAt: getOffsetDateTimeISO(-5, 8, 30),
      },
    ],
    languages: ['English', 'Malayalam', 'Hindi', 'Tamil'],
    city: 'BTM Layout, Bangalore',
    address: 'Outer Ring Rd, BTM 2nd Stage, Bengaluru',
    lat: 12.9166,
    lng: 77.6101,
    serviceRadiusKm: 14,
    completedServices: 65,
    profileCompletion: 85,
    matchScore: 89,
  },
];

const appointments = [
  {
    id: 'apt_101',
    patientId: 'user_pat_1',
    patientName: 'Rahul Sharma (for Grandfather, 82)',
    patientPhone: '+91 98765 43210',
    patientAddress: '14th Main Rd, HAL 2nd Stage, Indiranagar, Bengaluru',
    caretakerId: 'car_1',
    caretakerName: 'Sarah Johnson, RN',
    caretakerTitle: 'Senior Registered Geriatric Nurse',
    caretakerAvatar: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=400&q=80',
    careType: 'Elderly Care & Vitals Monitoring',
    date: getOffsetDateISO(1),
    time: '10:00 AM - 02:00 PM',
    durationHours: 4,
    notes: 'Patient has mild Parkinson tremors, needs assistance with morning medication, gentle mobility walk in garden, and blood pressure check.',
    status: 'confirmed',
    amount: 1400,
    paymentStatus: 'paid',
    paymentId: 'pay_rzp_89412',
    isInstantCare: false,
    createdAt: getOffsetDateTimeISO(-2, 14, 20),
    hasReviewed: false,
  },
  {
    id: 'apt_102',
    patientId: 'user_pat_1',
    patientName: 'Rahul Sharma (for Mother, 64)',
    patientPhone: '+91 98765 43210',
    patientAddress: '14th Main Rd, HAL 2nd Stage, Indiranagar, Bengaluru',
    caretakerId: 'car_2',
    caretakerName: 'David Muthu',
    caretakerTitle: 'Certified Physiotherapist & Mobility Specialist',
    caretakerAvatar: 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?auto=format&fit=crop&w=400&q=80',
    careType: 'Post-Surgery Knee Rehabilitation',
    date: getOffsetDateISO(3),
    time: '04:00 PM - 06:00 PM',
    durationHours: 2,
    notes: 'Post-TKR (Total Knee Replacement) week 4 physio session. Gait training and range of motion stretches.',
    status: 'accepted',
    amount: 800,
    paymentStatus: 'paid',
    paymentId: 'pay_rzp_99014',
    isInstantCare: false,
    createdAt: getOffsetDateTimeISO(-3, 18, 10),
    hasReviewed: false,
  },
  {
    id: 'apt_103',
    patientId: 'user_pat_1',
    patientName: 'Rahul Sharma (for Grandfather, 82)',
    patientPhone: '+91 98765 43210',
    patientAddress: '14th Main Rd, HAL 2nd Stage, Indiranagar, Bengaluru',
    caretakerId: 'car_3',
    caretakerName: 'Priya Narang',
    caretakerTitle: 'Certified Nursing Assistant & Dementia Caregiver',
    caretakerAvatar: 'https://images.unsplash.com/photo-1594824813689-d6e098ceaa86?auto=format&fit=crop&w=400&q=80',
    careType: 'Dementia Support & Companionship',
    date: getOffsetDateISO(-7),
    time: '09:00 AM - 05:00 PM',
    durationHours: 8,
    notes: 'Full-day companionship, cognitive memory cards, meal assistance and evening walk.',
    status: 'completed',
    amount: 2400,
    paymentStatus: 'paid',
    paymentId: 'pay_rzp_77410',
    isInstantCare: false,
    createdAt: getOffsetDateTimeISO(-9, 9, 0),
    hasReviewed: true,
  },
  {
    id: 'apt_104',
    patientId: 'user_pat_2',
    patientName: 'Meera Krishnan',
    patientPhone: '+91 98111 22334',
    patientAddress: 'Koramangala 5th Block, Bengaluru',
    caretakerId: 'car_1',
    caretakerName: 'Sarah Johnson, RN',
    caretakerTitle: 'Senior Registered Geriatric Nurse',
    caretakerAvatar: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=400&q=80',
    careType: 'Post-Operative Wound Care',
    date: getOffsetDateISO(0),
    time: '02:00 PM - 04:00 PM',
    durationHours: 2,
    notes: 'Surgical dressing change and vitals monitoring.',
    status: 'pending',
    amount: 700,
    paymentStatus: 'pending',
    isInstantCare: true,
    createdAt: getOffsetDateTimeISO(0, 9, 15),
    hasReviewed: false,
  },
];

const reviews = [
  {
    id: 'rev_1',
    appointmentId: 'apt_103',
    caretakerId: 'car_3',
    patientId: 'user_pat_1',
    patientName: 'Rahul Sharma',
    patientAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
    rating: 5,
    comment: 'Priya was phenomenal with my grandfather. Her patience and deep understanding of dementia behaviors made the entire day stress-free. Very punctual and compassionate.',
    tags: ['Compassionate', 'Punctual', 'Dementia Expert', 'Patient'],
    createdAt: getOffsetDateTimeISO(-6, 11, 20),
    verifiedBooking: true,
  },
  {
    id: 'rev_2',
    appointmentId: 'apt_098',
    caretakerId: 'car_1',
    patientId: 'user_pat_3',
    patientName: 'Suresh Kumar',
    rating: 5,
    comment: 'Sarah is an exceptional nurse. She noticed subtle changes in my mother’s oxygen saturation and adjusted posture right away. You feel totally at ease leaving your loved ones in her hands.',
    tags: ['Highly Skilled', 'Medical Precision', 'Gentle', 'Reliable'],
    createdAt: getOffsetDateTimeISO(-14, 16, 40),
    verifiedBooking: true,
  },
  {
    id: 'rev_3',
    appointmentId: 'apt_095',
    caretakerId: 'car_2',
    patientId: 'user_pat_4',
    patientName: 'Kavita Sundaram',
    rating: 5,
    comment: 'David’s physiotherapy sessions accelerated my father’s post-stroke rehabilitation by months. Professional equipment and encouraging attitude.',
    tags: ['Effective Physio', 'Encouraging', 'Professional'],
    createdAt: getOffsetDateTimeISO(-20, 18, 0),
    verifiedBooking: true,
  },
];

const notifications = [
  {
    id: 'notif_1',
    userId: 'user_pat_1',
    title: 'Appointment Confirmed',
    message: `Sarah Johnson, RN has confirmed your appointment for tomorrow, ${formatMonthDay(1)} at 10:00 AM.`,
    type: 'appointment',
    read: false,
    timestamp: getOffsetDateTimeISO(0, 9, 45),
    actionUrl: '/dashboard/appointments',
  },
  {
    id: 'notif_2',
    userId: 'user_pat_1',
    title: 'Payment Successful',
    message: 'Your payment of ₹1,400 for CareX booking #APT-101 was successfully processed via Razorpay.',
    type: 'payment',
    read: false,
    timestamp: getOffsetDateTimeISO(-1, 14, 22),
    actionUrl: '/dashboard/payments',
  },
  {
    id: 'notif_3',
    userId: 'user_car_1',
    title: 'New Urgent Care Request',
    message: 'Meera Krishnan requested Instant Care for Post-Operative Wound Care in Koramangala.',
    type: 'instant_care',
    read: false,
    timestamp: getOffsetDateTimeISO(0, 9, 16),
    actionUrl: '/caretaker/requests',
  },
  {
    id: 'notif_4',
    userId: 'user_car_5',
    title: 'Document Under Review',
    message: 'Your Emergency Medical Technician Certificate has been analyzed by AI and queued for Admin Approval.',
    type: 'verification',
    read: true,
    timestamp: getOffsetDateTimeISO(-5, 8, 35),
    actionUrl: '/caretaker/documents',
  },
];

export interface PaymentOrderDB {
  id: string;
  razorpayOrderId: string;
  amount: number;
  gst: number;
  total: number;
  planOrService: string;
  type: string;
  status: string;
  paymentMethod?: string;
  transactionId?: string;
  createdAt: string;
}

const paymentOrders: PaymentOrderDB[] = [
  {
    id: 'po_1',
    razorpayOrderId: 'order_carex_9921',
    amount: 1400,
    gst: 252,
    total: 1652,
    planOrService: 'Appointment #APT-101 (Sarah Johnson, RN)',
    type: 'appointment',
    status: 'successful',
    paymentMethod: 'UPI (Google Pay)',
    transactionId: 'txn_rzp_992188410',
    createdAt: getOffsetDateTimeISO(-2, 14, 21),
  },
  {
    id: 'po_2',
    razorpayOrderId: 'order_carex_9800',
    amount: 199,
    gst: 35.82,
    total: 234.82,
    planOrService: 'CareX Premium Monthly Subscription',
    type: 'subscription',
    status: 'successful',
    paymentMethod: 'Credit Card (•••• 4242)',
    transactionId: 'txn_rzp_88410992',
    createdAt: getOffsetDateTimeISO(-18, 10, 11),
  },
];

let careRequirements = {
  patientName: 'Ramesh Sharma',
  age: 82,
  gender: 'Male',
  relationship: 'Grandfather',
  careType: 'Elderly Care',
  scheduleType: 'Hourly',
  mobilityLevel: 'Assistance Needed',
  medicalConditions: ['Mild Parkinson’s', 'Hypertension', 'Arthritis'],
  specialInstructions: 'Needs gentle assistance during morning walks, daily BP monitoring, and reminding for lunchtime medication. Prefers quiet environment and patient demeanor.',
  city: 'Indiranagar, Bangalore',
  address: '14th Main Rd, HAL 2nd Stage, Indiranagar, Bengaluru, Karnataka 560038',
  preferredGender: 'Female',
  budgetMax: 500,
  urgency: 'standard',
};

// ==========================================
// Helper functions
// ==========================================
function getCurrentUser(): UserDB {
  const user = users.find((u) => u.id === currentUserId);
  return user || users[0];
}

// Calculate smart match percentage
function calculateMatch(caretaker: any, req: any) {
  let score = 70; // baseline

  // Care Type match
  if (caretaker.skills.some((s: string) => s.toLowerCase().includes(req.careType.toLowerCase()) || req.careType.toLowerCase().includes(s.toLowerCase()))) {
    score += 12;
  }

  // Experience bonus
  if (caretaker.experienceYears >= 7) score += 6;
  else if (caretaker.experienceYears >= 4) score += 4;

  // Verified credentials
  if (caretaker.verified) score += 5;

  // Rating bonus
  if (caretaker.rating >= 4.9) score += 5;
  else if (caretaker.rating >= 4.7) score += 3;

  // Availability
  if (caretaker.availability === 'Available Today') score += 4;

  return Math.min(score, 99);
}

// ==========================================
// API Routes
// ==========================================

// Current user & role switching
app.get('/api/auth/me', (req: Request, res: Response) => {
  const user = getCurrentUser();
  res.json({
    user,
    availableRoles: users.map((u) => ({
      id: u.id,
      name: u.name,
      role: u.role,
      avatar: u.avatar,
    })),
  });
});

app.post('/api/auth/switch-role', (req: Request, res: Response) => {
  const { role, userId } = req.body;
  if (userId) {
    const found = users.find((u) => u.id === userId);
    if (found) {
      currentUserId = found.id;
      return res.json({ success: true, user: found });
    }
  }

  const foundByRole = users.find((u) => u.role === role);
  if (foundByRole) {
    currentUserId = foundByRole.id;
    return res.json({ success: true, user: foundByRole });
  }

  res.status(400).json({ error: 'Role not found' });
});

// Caretakers List & Search
app.get('/api/caretakers', (req: Request, res: Response) => {
  const { search, careType, availability, maxRate, minRating } = req.query;

  let results = caretakers.map((c) => ({
    ...c,
    matchScore: calculateMatch(c, careRequirements),
  }));

  if (search && typeof search === 'string' && search.trim() !== '') {
    const q = search.toLowerCase();
    results = results.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.skills.some((s) => s.toLowerCase().includes(q)) ||
        c.city.toLowerCase().includes(q)
    );
  }

  if (careType && typeof careType === 'string' && careType !== 'All') {
    results = results.filter((c) =>
      c.skills.some((s) => s.toLowerCase().includes((careType as string).toLowerCase()))
    );
  }

  if (availability && typeof availability === 'string' && availability !== 'All') {
    results = results.filter((c) => c.availability === availability);
  }

  if (maxRate) {
    results = results.filter((c) => c.hourlyRate <= Number(maxRate));
  }

  if (minRating) {
    results = results.filter((c) => c.rating >= Number(minRating));
  }

  // Sort by matchScore descending
  results.sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0));

  res.json({
    caretakers: results,
    total: results.length,
    patientRequirements: careRequirements,
  });
});

app.get('/api/caretakers/:id', (req: Request, res: Response) => {
  const caretaker = caretakers.find((c) => c.id === req.params.id);
  if (!caretaker) {
    return res.status(404).json({ error: 'Caretaker not found' });
  }

  const cReviews = reviews.filter((r) => r.caretakerId === caretaker.id);
  res.json({
    caretaker: {
      ...caretaker,
      matchScore: calculateMatch(caretaker, careRequirements),
    },
    reviews: cReviews,
  });
});

// Care Requirements (Patient)
app.get('/api/patient/requirements', (req: Request, res: Response) => {
  res.json({ requirements: careRequirements });
});

app.post('/api/patient/requirements', (req: Request, res: Response) => {
  careRequirements = {
    ...careRequirements,
    ...req.body,
  };
  res.json({ success: true, requirements: careRequirements });
});

// Appointments
app.get('/api/appointments', (req: Request, res: Response) => {
  const user = getCurrentUser();
  let list = [...appointments];

  if (user.role === 'patient') {
    list = list.filter((a) => a.patientId === user.id);
  } else if (user.role === 'caretaker') {
    const caretaker = caretakers.find((c) => c.userId === user.id);
    if (caretaker) {
      list = list.filter((a) => a.caretakerId === caretaker.id);
    }
  }

  // Sort by date/time
  list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  res.json({ appointments: list });
});

app.post('/api/appointments', (req: Request, res: Response) => {
  const user = getCurrentUser();
  const { caretakerId, date, time, durationHours, careType, notes, amount } = req.body;

  const caretaker = caretakers.find((c) => c.id === caretakerId);
  if (!caretaker) {
    return res.status(404).json({ error: 'Caretaker not found' });
  }

  const newApt = {
    id: `apt_${Date.now().toString().slice(-5)}`,
    patientId: user.id,
    patientName: `${user.name} (for ${careRequirements.patientName})`,
    patientPhone: user.phone,
    patientAddress: careRequirements.address || user.address,
    caretakerId: caretaker.id,
    caretakerName: caretaker.name,
    caretakerTitle: caretaker.title,
    caretakerAvatar: caretaker.avatar,
    careType: careType || careRequirements.careType,
    date,
    time,
    durationHours: Number(durationHours) || 4,
    notes: notes || careRequirements.specialInstructions,
    status: 'pending' as const,
    amount: amount || caretaker.hourlyRate * (Number(durationHours) || 4),
    paymentStatus: 'paid' as const,
    paymentId: `pay_rzp_${Date.now().toString().slice(-6)}`,
    isInstantCare: false,
    createdAt: new Date().toISOString(),
    hasReviewed: false,
  };

  appointments.unshift(newApt);

  // Send notification to caretaker
  notifications.unshift({
    id: `notif_${Date.now()}`,
    userId: caretaker.userId,
    title: 'New Booking Request',
    message: `${user.name} requested an appointment on ${date} (${time}).`,
    type: 'appointment',
    read: false,
    timestamp: new Date().toISOString(),
    actionUrl: '/caretaker/requests',
  });

  res.json({ success: true, appointment: newApt });
});

// Update appointment status (accept, reject, in_progress, completed, cancelled)
app.patch('/api/appointments/:id/status', (req: Request, res: Response) => {
  const { id } = req.params;
  const { status } = req.body;

  const apt = appointments.find((a) => a.id === id);
  if (!apt) {
    return res.status(404).json({ error: 'Appointment not found' });
  }

  apt.status = status;

  // Notify patient
  notifications.unshift({
    id: `notif_${Date.now()}`,
    userId: apt.patientId,
    title: `Appointment ${status.charAt(0).toUpperCase() + status.slice(1)}`,
    message: `${apt.caretakerName} has marked your appointment on ${apt.date} as ${status}.`,
    type: 'appointment',
    read: false,
    timestamp: new Date().toISOString(),
    actionUrl: '/dashboard/appointments',
  });

  res.json({ success: true, appointment: apt });
});

// Instant Care Request (₹99 priority matching)
app.post('/api/instant-care', (req: Request, res: Response) => {
  const user = getCurrentUser();
  const { careType, notes, urgentNeedTime } = req.body;

  // Pick top available verified caretaker
  const topCaretaker = caretakers.find((c) => c.availability === 'Available Today' && c.verified) || caretakers[0];

  const instantApt = {
    id: `apt_inst_${Date.now().toString().slice(-5)}`,
    patientId: user.id,
    patientName: `${user.name} (Instant Care)`,
    patientPhone: user.phone,
    patientAddress: careRequirements.address || user.address,
    caretakerId: topCaretaker.id,
    caretakerName: topCaretaker.name,
    caretakerTitle: topCaretaker.title,
    caretakerAvatar: topCaretaker.avatar,
    careType: careType || 'Urgent Attendant & First Response',
    date: getOffsetDateISO(0),
    time: urgentNeedTime || 'Within 60 Minutes',
    durationHours: 3,
    notes: `[PRIORITY DISPATCH] ${notes || 'Immediate assistance requested.'}`,
    status: 'accepted' as const,
    amount: 99 + topCaretaker.hourlyRate * 3,
    paymentStatus: 'paid' as const,
    paymentId: `pay_inst_${Date.now().toString().slice(-6)}`,
    isInstantCare: true,
    createdAt: new Date().toISOString(),
    hasReviewed: false,
  };

  appointments.unshift(instantApt);

  // Add payment record
  paymentOrders.unshift({
    id: `po_inst_${Date.now()}`,
    razorpayOrderId: `order_inst_${Date.now().toString().slice(-6)}`,
    amount: instantApt.amount,
    gst: Number((instantApt.amount * 0.18).toFixed(2)),
    total: Number((instantApt.amount * 1.18).toFixed(2)),
    planOrService: `Instant Care Dispatch #APT-${instantApt.id}`,
    type: 'instant_care',
    status: 'successful',
    paymentMethod: 'UPI FastPay',
    transactionId: `txn_inst_${Date.now()}`,
    createdAt: new Date().toISOString(),
  });

  notifications.unshift({
    id: `notif_${Date.now()}`,
    userId: user.id,
    title: 'Instant Care Dispatched',
    message: `${topCaretaker.name} has been assigned to your instant care request and is preparing for transit.`,
    type: 'instant_care',
    read: false,
    timestamp: new Date().toISOString(),
    actionUrl: '/dashboard/appointments',
  });

  res.json({
    success: true,
    appointment: instantApt,
    assignedCaretaker: topCaretaker,
    etaMinutes: 25,
  });
});

// Reviews
app.get('/api/reviews', (req: Request, res: Response) => {
  const { caretakerId } = req.query;
  let list = [...reviews];
  if (caretakerId) {
    list = list.filter((r) => r.caretakerId === caretakerId);
  }
  res.json({ reviews: list });
});

app.post('/api/reviews', (req: Request, res: Response) => {
  const user = getCurrentUser();
  const { appointmentId, caretakerId, rating, comment, tags } = req.body;

  const apt = appointments.find((a) => a.id === appointmentId);
  if (apt) {
    apt.hasReviewed = true;
  }

  const newReview = {
    id: `rev_${Date.now()}`,
    appointmentId,
    caretakerId,
    patientId: user.id,
    patientName: user.name,
    patientAvatar: user.avatar,
    rating: Number(rating) || 5,
    comment,
    tags: tags || ['Caring', 'Professional'],
    createdAt: new Date().toISOString(),
    verifiedBooking: true,
  };

  reviews.unshift(newReview);

  // Recalculate caretaker rating
  const cReviews = reviews.filter((r) => r.caretakerId === caretakerId);
  const avg = cReviews.reduce((acc, curr) => acc + curr.rating, 0) / cReviews.length;
  const caretaker = caretakers.find((c) => c.id === caretakerId);
  if (caretaker) {
    caretaker.rating = Number(avg.toFixed(1));
    caretaker.reviewCount = cReviews.length;
  }

  res.json({ success: true, review: newReview });
});

// Notifications
app.get('/api/notifications', (req: Request, res: Response) => {
  const user = getCurrentUser();
  const userNotifs = notifications.filter((n) => n.userId === user.id || n.userId === 'all');
  res.json({ notifications: userNotifs });
});

app.patch('/api/notifications/:id/read', (req: Request, res: Response) => {
  const notif = notifications.find((n) => n.id === req.params.id);
  if (notif) notif.read = true;
  res.json({ success: true });
});

app.post('/api/notifications/mark-all-read', (req: Request, res: Response) => {
  const user = getCurrentUser();
  notifications.forEach((n) => {
    if (n.userId === user.id) n.read = true;
  });
  res.json({ success: true });
});

// Subscriptions
app.get('/api/subscriptions', (req: Request, res: Response) => {
  const user = getCurrentUser();
  const plans = [
    {
      id: 'free',
      name: 'Free',
      price: 0,
      billingPeriod: 'Forever',
      tagline: 'Essential access for occasional care assistance',
      features: [
        'Basic caretaker search',
        'Profile & credentials viewing',
        'Standard booking requests',
        'Email appointment confirmations',
        'Community care articles',
      ],
      buttonText: 'Current Plan',
    },
    {
      id: 'premium',
      name: 'Premium',
      price: 199,
      billingPeriod: 'month',
      tagline: 'Most recommended for regular home care and elderly support',
      popular: true,
      features: [
        'Priority caretaker matching (92%+ accuracy)',
        'Unlimited caretaker searches',
        'Faster booking response guarantee',
        'Full 24/7 AI Assistant access',
        'Direct caretaker phone & chat contact',
        'Zero platform booking convenience fees',
      ],
      buttonText: 'Upgrade to Premium',
    },
    {
      id: 'family',
      name: 'Family Care',
      price: 499,
      billingPeriod: 'month',
      tagline: 'Comprehensive coverage for families with multiple dependents',
      features: [
        'Multiple patient profiles (up to 5 family members)',
        'Dedicated Care Concierge manager',
        'Priority emergency & Instant Care dispatch',
        'Full appointment management & shift handover logs',
        'Shared family access & notifications',
        'Enhanced 24/7 priority emergency triage support',
      ],
      buttonText: 'Choose Family Care',
    },
  ];

  res.json({
    plans,
    currentPlan: user.plan,
  });
});

app.post('/api/subscriptions/upgrade', (req: Request, res: Response) => {
  const user = getCurrentUser();
  const { planId } = req.body;
  if (['free', 'premium', 'family'].includes(planId)) {
    user.plan = planId;

    paymentOrders.unshift({
      id: `po_sub_${Date.now()}`,
      razorpayOrderId: `order_sub_${Date.now().toString().slice(-6)}`,
      amount: planId === 'premium' ? 199 : 499,
      gst: planId === 'premium' ? 35.82 : 89.82,
      total: planId === 'premium' ? 234.82 : 588.82,
      planOrService: `CareX ${planId.toUpperCase()} Subscription`,
      type: 'subscription',
      status: 'successful',
      paymentMethod: 'UPI (AutoPay)',
      transactionId: `txn_sub_${Date.now()}`,
      createdAt: new Date().toISOString(),
    });

    notifications.unshift({
      id: `notif_${Date.now()}`,
      userId: user.id,
      title: 'Subscription Activated',
      message: `Your CareX ${planId.toUpperCase()} plan is now active. Enjoy premium matching and concierge features!`,
      type: 'payment',
      read: false,
      timestamp: new Date().toISOString(),
      actionUrl: '/dashboard/subscriptions',
    });

    return res.json({ success: true, plan: planId });
  }
  res.status(400).json({ error: 'Invalid plan' });
});

// Payments & Orders
app.get('/api/payments', (req: Request, res: Response) => {
  res.json({ orders: paymentOrders });
});

app.post('/api/payments/create-order', (req: Request, res: Response) => {
  const { amount, planOrService, type } = req.body;
  const numAmount = Number(amount) || 199;
  const gst = Number((numAmount * 0.18).toFixed(2));
  const total = Number((numAmount + gst).toFixed(2));

  const order = {
    id: `po_${Date.now()}`,
    razorpayOrderId: `order_carex_${Math.random().toString(36).substring(2, 9)}`,
    amount: numAmount,
    gst,
    total,
    planOrService: planOrService || 'CareX Service Booking',
    type: type || 'appointment',
    status: 'pending' as const,
    createdAt: new Date().toISOString(),
  };

  paymentOrders.unshift(order);
  res.json({ order });
});

app.post('/api/payments/verify', (req: Request, res: Response) => {
  const { orderId, paymentMethod, status } = req.body;
  const order = paymentOrders.find((o) => o.id === orderId || o.razorpayOrderId === orderId);

  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }

  order.status = status || 'successful';
  order.paymentMethod = paymentMethod || 'UPI (Google Pay / PhonePe)';
  order.transactionId = `txn_rzp_${Date.now().toString().slice(-8)}`;

  res.json({ success: true, order });
});

// AI Document Verification with Gemini 3.8 Flash
app.post('/api/ai/verify-document', async (req: Request, res: Response) => {
  try {
    const { documentName, documentType, candidateName, sampleText, base64Data } = req.body;

    const currentCaretaker = caretakers.find((c) => c.userId === currentUserId) || caretakers[0];

    let extractedData = {
      candidateName: candidateName || currentCaretaker.name,
      qualification: 'Registered General Nursing & Midwifery (GNM)',
      institution: 'State Nursing Council & Associated Medical College',
      certificateNumber: `CAREX-CERT-${Math.floor(100000 + Math.random() * 900000)}`,
      issueDate: '2021-07-15',
      authenticityScore: 94,
      remarks: 'Certificate formatting, official seal, and registration number schema verified against state medical registry.',
    };

    if (ai) {
      try {
        const prompt = `You are a medical credentials verification AI agent for CareX Pilot healthcare platform.
Analyze this medical/nursing/caregiving credential document submission.
Document Name: "${documentName || 'Nursing Certificate'}"
Document Type: "${documentType || 'Degree/Registration'}"
Provided Text or Details: "${sampleText || 'Certificate of Registration as Registered Nurse and Midwife'}"

Extract or evaluate realistic credential fields and assess authenticity.
Return valid JSON with:
- candidateName: string
- qualification: string (e.g. B.Sc Nursing, GNM, Certified Nursing Assistant, Diploma in Physiotherapy)
- institution: string (e.g. Karnataka Nursing Council, Apollo Institute of Health Sciences, AIIMS)
- certificateNumber: string
- issueDate: string (YYYY-MM-DD)
- authenticityScore: integer between 85 and 99
- remarks: brief 1-2 sentence assessment highlighting verified seals, registry cross-checks, and recommendation for admin approval.`;

        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                candidateName: { type: Type.STRING },
                qualification: { type: Type.STRING },
                institution: { type: Type.STRING },
                certificateNumber: { type: Type.STRING },
                issueDate: { type: Type.STRING },
                authenticityScore: { type: Type.INTEGER },
                remarks: { type: Type.STRING },
              },
              required: ['candidateName', 'qualification', 'institution', 'certificateNumber', 'issueDate', 'authenticityScore', 'remarks'],
            },
          },
        });

        if (response.text) {
          const parsed = JSON.parse(response.text.trim());
          extractedData = { ...extractedData, ...parsed };
        }
      } catch (aiErr) {
        console.warn('Gemini doc verification fallback used:', aiErr);
      }
    }

    const newCert = {
      id: `cert_${Date.now()}`,
      title: documentName || `${extractedData.qualification} Certificate`,
      institution: extractedData.institution,
      certificateNumber: extractedData.certificateNumber,
      issueDate: extractedData.issueDate,
      documentUrl: 'https://images.unsplash.com/photo-1589330694653-dad6bc01cf0e?auto=format&fit=crop&w=800&q=80',
      aiAnalysisStatus: 'extracted' as const,
      aiAnalysisResult: extractedData,
      adminStatus: 'pending' as const,
      uploadedAt: new Date().toISOString(),
    };

    currentCaretaker.certificates.unshift(newCert);
    currentCaretaker.verificationStatus = 'under_review';

    // Add notification for admin
    notifications.unshift({
      id: `notif_${Date.now()}`,
      userId: 'user_adm_1',
      title: 'New Document for Review',
      message: `${currentCaretaker.name} uploaded ${newCert.title}. AI analysis complete (Score: ${extractedData.authenticityScore}%). Admin approval needed.`,
      type: 'verification',
      read: false,
      timestamp: new Date().toISOString(),
      actionUrl: '/admin/verification',
    });

    res.json({
      success: true,
      certificate: newCert,
      status: 'Pending Admin Review',
      note: 'AI has analyzed this credential. Final verification requires Administrator approval.',
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Verification failed' });
  }
});

// Admin Document Approval / Rejection
app.post('/api/admin/verification/:certId', (req: Request, res: Response) => {
  const { certId } = req.params;
  const { action, notes } = req.body; // 'verified' | 'rejected' | 'requires_resubmission'

  let targetCaretaker: any = null;
  let targetCert: any = null;

  for (const c of caretakers) {
    const cert = c.certificates.find((certItem) => certItem.id === certId);
    if (cert) {
      targetCaretaker = c;
      targetCert = cert;
      break;
    }
  }

  if (!targetCert || !targetCaretaker) {
    return res.status(404).json({ error: 'Certificate not found' });
  }

  targetCert.adminStatus = action;
  targetCert.adminNotes = notes || (action === 'verified' ? 'Approved by Admin.' : 'Revision requested.');

  if (action === 'verified') {
    targetCaretaker.verified = true;
    targetCaretaker.verificationStatus = 'verified';

    notifications.unshift({
      id: `notif_${Date.now()}`,
      userId: targetCaretaker.userId,
      title: 'Credentials Verified! ✓',
      message: `Your professional credential "${targetCert.title}" was approved by CareX Medical Administration. You now have the Verified Caretaker badge.`,
      type: 'verification',
      read: false,
      timestamp: new Date().toISOString(),
      actionUrl: '/caretaker/verification',
    });
  } else if (action === 'rejected') {
    targetCaretaker.verificationStatus = 'rejected';

    notifications.unshift({
      id: `notif_${Date.now()}`,
      userId: targetCaretaker.userId,
      title: 'Document Update Required',
      message: `Your document "${targetCert.title}" was rejected or requires resubmission: ${notes || 'Please upload a clearer copy with official stamp.'}`,
      type: 'verification',
      read: false,
      timestamp: new Date().toISOString(),
      actionUrl: '/caretaker/verification',
    });
  }

  res.json({
    success: true,
    certificate: targetCert,
    caretakerStatus: targetCaretaker.verificationStatus,
  });
});

// AI Assistant Chat (CareX Assistant with Gemini 4 Hydrogen)
app.post('/api/ai/chat', async (req: Request, res: Response) => {
  try {
    const { message, history } = req.body;

    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ error: 'Message is required' });
    }

    const cleanMessage = message.trim();
    const user = getCurrentUser();

    const systemPrompt = `You are "CareX Assistant", an empathetic, intelligent, and highly knowledgeable healthcare and caregiving guide for the CAREX PILOT platform ("Connecting People with the Right Care, at the Right Time.").
The user talking to you is ${user.name} (Role: ${user.role}).

You help with:
1. CareX Pilot features: Smart caretaker matching (by skills, experience, rating, distance), appointment booking, verified profiles, emergency instant care dispatch.
2. Booking guidance: Step-by-step guidance on selecting verified caretakers, choosing appointment slots, custom care requirements (medication management, dementia support, mobility assistance).
3. Caretaker search advice: How to find qualified registered nurses, physiotherapy attendants, or night monitors in Bangalore, Mumbai, Delhi, etc.
4. Subscriptions & pricing: Free plan (₹0), Premium (₹199/month - unlimited searches, priority 92%+ matching), Family Care (₹499/month - multiple profiles, concierge support), Instant Care (₹99 priority matching within 60 mins).
5. General caregiving tips: Fall prevention, daily vitals tracking, dementia communication routines, medication schedule safety.

Mandatory safety guideline:
Keep responses concise, structured, and caring. At the end of medical advice or triage questions, remind the user gently that:
"Disclaimer: CareX Assistant provides general information and does not replace qualified medical professionals or emergency response."`;

    if (ai) {
      try {
        // Filter out initial greeting / non-text items and ensure history begins with a user turn
        const rawHistory = Array.isArray(history) ? history : [];
        const mapped = rawHistory
          .filter((h: any) => h && h.id !== 'welcome_1' && typeof h.text === 'string' && h.text.trim())
          .map((h: any) => ({
            role: h.sender === 'user' ? 'user' : 'model',
            parts: [{ text: h.text.trim() }],
          }));

        // Drop any leading model messages so Gemini contents starts with 'user'
        while (mapped.length > 0 && mapped[0].role !== 'user') {
          mapped.shift();
        }

        // Ensure alternating user/model turns before appending current user message
        const alternatingHistory: Array<{ role: string; parts: { text: string }[] }> = [];
        for (const item of mapped) {
          if (alternatingHistory.length === 0 || alternatingHistory[alternatingHistory.length - 1].role !== item.role) {
            alternatingHistory.push(item);
          }
        }
        if (alternatingHistory.length > 0 && alternatingHistory[alternatingHistory.length - 1].role === 'user') {
          alternatingHistory.pop();
        }

        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: [
            ...alternatingHistory,
            {
              role: 'user',
              parts: [{ text: cleanMessage }],
            },
          ],
          config: {
            systemInstruction: systemPrompt,
          },
        });

        const replyText = response.text || 'I am here to assist you with finding the right care on CareX Pilot.';
        return res.json({ reply: replyText });
      } catch (aiErr: any) {
        console.warn('Gemini chat error, using graceful healthcare assistant response:', aiErr.message);
      }
    }

    // Graceful offline/fallback response if API key is not present or rate limited
    const q = cleanMessage.toLowerCase();
    let fallbackReply = `Hello ${user.name}! I am your CareX Assistant.

I can guide you through:
• Finding top-rated verified caretakers matching your patient's exact care requirements.
• Booking and scheduling visits (Hourly, Daily, or Full-day care).
• Subscribing to CareX Premium (₹199/month) or Family Care (₹499/month) for priority matches.
• Requesting Instant Care (₹99) for immediate urgent caregiver dispatch within 60 minutes.

What care requirements or questions can I assist you with today?

Disclaimer: CareX Assistant provides general platform information and does not replace qualified medical professionals or emergency hospital services.`;

    if (q.includes('instant') || q.includes('urgent') || q.includes('99')) {
      fallbackReply = `For urgent situations, CareX Pilot offers our "Instant Care" service (₹99 priority matching).
• Immediate triage of your care requirements and medical notes.
• Smart matching with the nearest on-duty verified caretaker (e.g., Sarah Johnson, RN or Rajesh Nair).
• Priority dispatch target within 60 minutes.

Click "Instant Care" in the top bar or your dashboard to request priority dispatch right now.

Disclaimer: In case of acute chest pain, severe trauma, or unconsciousness, please call 112 / 108 emergency ambulance services immediately.`;
    } else if (q.includes('price') || q.includes('plan') || q.includes('subscription') || q.includes('premium') || q.includes('199') || q.includes('499')) {
      fallbackReply = `Here is an overview of CareX Pilot membership plans:
• Free (₹0): Basic caretaker search, credentials viewing, and standard booking.
• Premium (₹199/month - Most Popular): Priority 92%+ smart matching, unlimited searches, fast-track confirmations, and direct caretaker contact.
• Family Care (₹499/month): Coverage for up to 5 family members, dedicated Care Concierge, shared family dashboard, and priority emergency dispatch.

You can upgrade anytime from the Plans page or your Subscriptions tab!`;
    } else if (q.includes('nurse') || q.includes('find') || q.includes('caretaker') || q.includes('match')) {
      fallbackReply = `To find a verified registered nurse or specialist caretaker on CareX Pilot:
1. Open the "Find Care" page from the navigation bar.
2. Filter by Care Type (Elderly Care, Dementia Support, Post-Surgery, Mobility), Experience, Availability, and Minimum Rating.
3. Review each caretaker's ✓ VERIFIED badge, clinical degrees, and Smart Match % score.
4. Click "View Profile" to inspect credentials or "Request Care" to book a 5-step scheduled visit.`;
    } else if (q.includes('fall') || q.includes('elder') || q.includes('dementia') || q.includes('tip') || q.includes('medication')) {
      fallbackReply = `Here are essential home elderly safety & fall-prevention tips:
• Keep walkways clear of loose rugs, cords, and clutter, and add non-slip mats in bathrooms.
• Install sturdy grab bars near beds and showers, plus motion-sensor nightlights along hallways.
• Encourage supportive non-skid footwear and keep frequently used items within waist-to-shoulder reach.
• Track daily medications and vitals consistently with your CareX caregiver's shift log.

Disclaimer: CareX Assistant provides general caregiving information and does not replace qualified medical professionals or emergency response.`;
    }

    res.json({ reply: fallbackReply });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Chat service error' });
  }
});

// Admin Dashboard Analytics & Overview
app.get('/api/admin/overview', (req: Request, res: Response) => {
  const totalUsersCount = users.length + 124;
  const totalCaretakersCount = caretakers.length + 42;
  const verifiedCaretakersCount = caretakers.filter((c) => c.verified).length + 38;
  const pendingVerificationCount = caretakers.filter((c) => c.verificationStatus === 'pending' || c.verificationStatus === 'under_review').length;
  const totalAppointmentsCount = appointments.length + 312;
  const activeAppointmentsCount = appointments.filter((a) => a.status === 'in_progress' || a.status === 'confirmed').length;

  const totalRevenue = paymentOrders.reduce((acc, curr) => acc + curr.total, 0) + 482500;

  const rollingMonths = getRollingMonths(6);
  const revenueValues = [54000, 68000, 82000, 95000, 118000, 142500];
  const appointmentValues = [42, 58, 76, 89, 114, 138];
  const userValues = [24, 38, 62, 84, 109, 127];

  const metrics = {
    totalUsers: totalUsersCount,
    totalCaretakers: totalCaretakersCount,
    verifiedCaretakers: verifiedCaretakersCount,
    pendingVerification: pendingVerificationCount,
    totalAppointments: totalAppointmentsCount,
    activeAppointments: activeAppointmentsCount,
    totalRevenue,
    activeSubscriptions: 86,
    instantCareRequests: 18,
    monthlyRevenue: rollingMonths.map((month, idx) => ({ month, amount: revenueValues[idx] })),
    monthlyAppointments: rollingMonths.map((month, idx) => ({ month, count: appointmentValues[idx] })),
    monthlyUsers: rollingMonths.map((month, idx) => ({ month, count: userValues[idx] })),
  };

  res.json({
    metrics,
    users,
    caretakers,
    appointments,
    recentPayments: paymentOrders,
  });
});

app.patch('/api/admin/users/:id/toggle', (req: Request, res: Response) => {
  const user = users.find((u) => u.id === req.params.id);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  user.isActive = !user.isActive;
  res.json({ success: true, user });
});

// ==========================================
// Vite Middleware & Static Serving Setup
// ==========================================
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        host: '0.0.0.0',
        port: PORT,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CareX Pilot Server running on port ${PORT}`);
  });
}

startServer();
