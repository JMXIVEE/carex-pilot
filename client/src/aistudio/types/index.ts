export type UserRole = 'patient' | 'caretaker' | 'admin';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone: string;
  avatar: string;
  photoUrl?: string | null;
  city: string;
  address: string;
  lat: number;
  lng: number;
  plan: 'free' | 'premium' | 'family';
  isActive: boolean;
  createdAt: string;
}

export interface CaretakerCertificate {
  id: string;
  title: string;
  institution: string;
  certificateNumber: string;
  issueDate: string;
  documentUrl?: string;
  aiAnalysisStatus: 'pending' | 'analyzing' | 'extracted' | 'failed';
  aiAnalysisResult?: {
    candidateName: string;
    qualification: string;
    institution: string;
    certificateNumber: string;
    issueDate: string;
    authenticityScore: number; // 0-100
    remarks: string;
  };
  adminStatus: 'pending' | 'under_review' | 'verified' | 'rejected' | 'requires_resubmission';
  adminNotes?: string;
  uploadedAt: string;
}

export interface Caretaker {
  id: string;
  userId: string;
  name: string;
  title: string;
  avatar: string;
  phone: string;
  email: string;
  rating: number;
  reviewCount: number;
  experienceYears: number;
  hourlyRate: number; // in INR
  verified: boolean;
  verificationStatus: 'pending' | 'under_review' | 'verified' | 'rejected' | 'requires_resubmission';
  availability: 'Available Today' | 'Available Tomorrow' | 'Weekend Only' | 'Off-duty';
  about: string;
  skills: string[];
  qualifications: string[];
  certificates: CaretakerCertificate[];
  languages: string[];
  city: string;
  address: string;
  lat: number;
  lng: number;
  serviceRadiusKm: number;
  completedServices: number;
  profileCompletion: number; // e.g. 92%
  matchScore?: number; // dynamically computed
}

export type AppointmentStatus =
  | 'pending'
  | 'accepted'
  | 'confirmed'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'rejected';

export interface Appointment {
  id: string;
  patientId: string;
  patientName: string;
  patientPhone: string;
  patientAddress: string;
  caretakerId: string;
  caretakerUserId?: string;
  caretakerName: string;
  caretakerTitle: string;
  caretakerAvatar: string;
  careType: string;
  date: string;
  time: string;
  durationHours: number;
  notes?: string;
  status: AppointmentStatus;
  amount: number;
  paymentStatus: 'pending' | 'processing' | 'paid' | 'refunded' | 'failed';
  paymentId?: string;
  isInstantCare?: boolean;
  createdAt: string;
  hasReviewed?: boolean;
}

export interface CareRequirement {
  id?: string;
  patientName: string;
  age: number;
  gender: string;
  relationship: string;
  careType: string;
  scheduleType: 'Hourly' | 'Daily Part-Time' | 'Full-Day (12h)' | 'Live-In (24h)' | 'Night Care';
  mobilityLevel: 'Independent' | 'Assistance Needed' | 'Bedridden' | 'Wheelchair Bound';
  medicalConditions: string[];
  specialInstructions: string;
  city: string;
  address: string;
  emergencyContact?: string;
  preferredGender: 'Any' | 'Female' | 'Male';
  budgetMax: number;
  urgency: 'standard' | 'instant';
}

export interface Review {
  id: string;
  appointmentId: string;
  caretakerId: string;
  patientId: string;
  patientName: string;
  patientAvatar?: string;
  rating: number;
  comment: string;
  tags: string[];
  createdAt: string;
  verifiedBooking: boolean;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'appointment' | 'payment' | 'verification' | 'instant_care' | 'system';
  read: boolean;
  timestamp: string;
  actionUrl?: string;
}

export interface SubscriptionPlan {
  id: 'free' | 'premium' | 'family';
  name: string;
  price: number;
  billingPeriod: string;
  tagline: string;
  popular?: boolean;
  features: string[];
  buttonText: string;
}

export interface PaymentOrder {
  id: string;
  razorpayOrderId: string;
  amount: number;
  gst: number;
  total: number;
  planOrService: string;
  type: 'subscription' | 'appointment' | 'instant_care';
  status: 'pending' | 'processing' | 'successful' | 'failed' | 'cancelled' | 'refunded';
  paymentMethod?: string;
  transactionId?: string;
  createdAt: string;
}

export interface AdminMetrics {
  totalUsers: number;
  totalCaretakers: number;
  verifiedCaretakers: number;
  pendingVerification: number;
  totalAppointments: number;
  activeAppointments: number;
  totalRevenue: number;
  activeSubscriptions: number;
  instantCareRequests: number;
  monthlyRevenue: { month: string; amount: number }[];
  monthlyAppointments: { month: string; count: number }[];
  monthlyUsers: { month: string; count: number }[];
}
