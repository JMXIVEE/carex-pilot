import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  UserProfile,
  UserRole,
  Caretaker,
  Appointment,
  CareRequirement,
  NotificationItem,
} from '../types';
import { apiRequest, fetchCsrf } from '../../lib/api';

export type ColorTheme = 'carex' | 'evergreen' | 'plum' | 'copper' | 'oceanic';

interface Toast {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  message?: string;
}

interface MockBannerInfo {
  hasMockServices: boolean;
  mockServices: { service: string; label: string }[];
}

interface AppContextType {
  colorTheme: ColorTheme;
  setColorTheme: (theme: ColorTheme) => void;
  currentUser: UserProfile | null;
  currentRole: UserRole;
  isAuthenticated: boolean;
  authChecked: boolean;
  mockBanner: MockBannerInfo | null;
  caretakers: Caretaker[];
  appointments: Appointment[];
  careRequirements: CareRequirement;
  notifications: NotificationItem[];
  unreadNotifCount: number;
  loading: boolean;
  toasts: Toast[];
  currentView: string;
  setCurrentView: (view: string) => void;
  login: (payload: { email: string; password: string; roleHint?: UserRole; rememberMe?: boolean }) => Promise<any>;
  register: (payload: any) => Promise<any>;
  logout: () => Promise<void>;
  forgotPassword: (email: string) => Promise<any>;
  resetPassword: (payload: { token: string; password: string; confirmPassword: string }) => Promise<any>;
  switchRole: (role: UserRole) => Promise<void>;
  updateCareRequirements: (req: Partial<CareRequirement>) => Promise<void>;
  bookAppointment: (data: any) => Promise<Appointment>;
  updateAppointmentStatus: (id: string, status: string) => Promise<void>;
  requestInstantCare: (data: { careType?: string; notes?: string }) => Promise<any>;
  submitReview: (data: { appointmentId: string; caretakerId: string; rating: number; comment: string; tags: string[] }) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  upgradePlan: (planId: 'free' | 'premium' | 'family') => Promise<void>;
  verifyDocumentAI: (payload: any) => Promise<any>;
  adminReviewCert: (certId: string, action: 'verified' | 'rejected' | 'requires_resubmission', notes?: string) => Promise<void>;
  addToast: (type: 'success' | 'error' | 'info', title: string, message?: string) => void;
  removeToast: (id: string) => void;
  refreshData: (showLoading?: boolean) => Promise<void>;
  openBookingForCaretaker: (caretaker: Caretaker) => void;
  selectedCaretakerForBooking: Caretaker | null;
  setSelectedCaretakerForBooking: (c: Caretaker | null) => void;
  selectedCaretakerProfile: Caretaker | null;
  setSelectedCaretakerProfile: (c: Caretaker | null) => void;
  isInstantCareOpen: boolean;
  setIsInstantCareOpen: (open: boolean) => void;
  isAiAssistantOpen: boolean;
  setIsAiAssistantOpen: (open: boolean) => void;
  isNotifOpen: boolean;
  setIsNotifOpen: (open: boolean) => void;
  payments: any[];
  myDocuments: any[];
  patientProfile: any | null;
  myCaretakerProfile: any | null;
  activeChatPartnerId: string | null;
  setActiveChatPartnerId: (id: string | null) => void;
  openChatWith: (partnerUserId: string) => void;
  uploadProfilePhoto: (file: File) => Promise<string | null>;
  updateAccountProfile: (data: { fullName: string; phone?: string }) => Promise<void>;
  updatePatientProfile: (data: any) => Promise<void>;
  updateCaretakerProfile: (data: any) => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const FALLBACK_AVATARS = [
  'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=400&q=80',
  'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=400&q=80',
  'https://images.unsplash.com/photo-1594824476967-48c8b964273f?auto=format&fit=crop&w=400&q=80',
];

const VIEW_TO_PATH: Record<string, string> = {
  landing: '/',
  find_care: '/find-care',
  how_it_works: '/how-it-works',
  for_caretakers: '/for-caretakers',
  plans: '/plans',
  login: '/login',
  register: '/register',
  forgot_password: '/forgot-password',
  reset_password: '/reset-password',
  patient_dashboard: '/patient',
  caretaker_dashboard: '/caretaker',
  admin_dashboard: '/admin',
};

function pathToView(pathname: string): string {
  const clean = pathname.replace(/\/+$/, '') || '/';
  switch (clean) {
    case '/login':
      return 'login';
    case '/register':
      return 'register';
    case '/forgot-password':
      return 'forgot_password';
    case '/reset-password':
      return 'reset_password';
    case '/find-care':
    case '/caretakers':
      return 'find_care';
    case '/how-it-works':
      return 'how_it_works';
    case '/for-caretakers':
      return 'for_caretakers';
    case '/plans':
    case '/pricing':
      return 'plans';
    case '/patient':
      return 'patient_dashboard';
    case '/caretaker':
      return 'caretaker_dashboard';
    case '/admin':
      return 'admin_dashboard';
    default:
      return 'landing';
  }
}

function dashboardViewForRole(role: UserRole): string {
  if (role === 'admin') return 'admin_dashboard';
  if (role === 'caretaker') return 'caretaker_dashboard';
  return 'patient_dashboard';
}

function parseSlotRange(slotStr: string, durationHours = 4): { startTime: string; endTime: string } {
  const to24 = (part: string): string | null => {
    const m = part.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
    if (!m) return null;
    let h = Number(m[1]);
    const min = Number(m[2]);
    const ampm = m[3]?.toUpperCase();
    if (ampm === 'PM' && h < 12) h += 12;
    if (ampm === 'AM' && h === 12) h = 0;
    return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
  };
  if (slotStr.includes('-')) {
    const [a, b] = slotStr.split('-');
    const s = to24(a);
    const e = to24(b);
    if (s && e && s < e) return { startTime: s, endTime: e };
  }
  const startH = 9;
  const endH = Math.min(22, startH + Math.max(1, Math.round(durationHours)));
  return {
    startTime: `${String(startH).padStart(2, '0')}:00`,
    endTime: `${String(endH).padStart(2, '0')}:00`,
  };
}

const VALID_CARE_CATEGORIES = [
  'Elderly Care',
  'Disability Assistance',
  'Personal Care',
  'Companion Care',
  'Mobility Assistance',
  'Medication Assistance',
  'Post-Hospital Support',
  'Daily Assistance',
];

function normalizeCareCategory(input?: string): string {
  if (!input) return 'Elderly Care';
  if (VALID_CARE_CATEGORIES.includes(input)) return input;
  const lower = input.toLowerCase();
  if (lower.includes('post') || lower.includes('surg') || lower.includes('wound')) return 'Post-Hospital Support';
  if (lower.includes('mobilit') || lower.includes('fall')) return 'Mobility Assistance';
  if (lower.includes('med') || lower.includes('catheter') || lower.includes('vital')) return 'Medication Assistance';
  if (lower.includes('disab')) return 'Disability Assistance';
  if (lower.includes('compan') || lower.includes('dementia')) return 'Companion Care';
  if (lower.includes('personal')) return 'Personal Care';
  if (lower.includes('daily')) return 'Daily Assistance';
  return 'Elderly Care';
}

function mapCaretakerFromApi(raw: any, index: number): Caretaker {
  const avatar = raw.photoUrl || FALLBACK_AVATARS[index % FALLBACK_AVATARS.length];
  const skills: string[] = Array.isArray(raw.skills) ? raw.skills : [];
  const qualifications: string[] = Array.isArray(raw.qualifications) ? raw.qualifications : [];
  const languages: string[] = Array.isArray(raw.languages) ? raw.languages : ['English'];
  const statusMap: Record<string, Caretaker['verificationStatus']> = {
    verified: 'verified',
    rejected: 'rejected',
    resubmission_required: 'requires_resubmission',
    admin_review_pending: 'under_review',
    ai_reviewed: 'under_review',
    uploaded: 'under_review',
    pending: 'pending',
  };
  return {
    id: raw.id,
    userId: raw.userId || raw.user_id || raw.id,
    name: raw.fullName || raw.name || 'CareX Caretaker',
    title: qualifications[0] || (skills[0] ? `${skills[0]} Specialist` : 'Certified Caretaker'),
    avatar,
    phone: raw.phone || 'Protected until booked',
    email: raw.email || '',
    rating: Number(raw.avgRating ?? raw.rating ?? 0) || 4.8,
    reviewCount: Number(raw.reviewCount ?? 0),
    experienceYears: Number(raw.experienceYears ?? 0),
    hourlyRate: Number(raw.hourlyRateInr ?? 350),
    verified: Boolean(raw.isVerified ?? raw.verificationStatus === 'verified'),
    verificationStatus: statusMap[raw.verificationStatus] || 'pending',
    availability: raw.isAvailableNow ? 'Available Today' : 'Available Tomorrow',
    about: raw.about || 'Verified caregiving professional on CareX Pilot.',
    skills: skills.length ? skills : ['Elderly Care', 'Companion Care'],
    qualifications: qualifications.length ? qualifications : ['Verified Caregiving Training'],
    certificates: Array.isArray(raw.certificates) ? raw.certificates : [],
    languages,
    city: raw.serviceAreaLabel || [raw.area, raw.city].filter(Boolean).join(', ') || 'Bengaluru',
    address: raw.serviceAreaLabel || raw.city || 'Bengaluru',
    lat: raw.lat != null ? Number(raw.lat) : 12.9716 + (index % 5) * 0.012,
    lng: raw.lng != null ? Number(raw.lng) : 77.5946 + (index % 5) * 0.015,
    serviceRadiusKm: 10,
    completedServices: Number(raw.reviewCount || 0) * 3,
    profileCompletion: 92,
    matchScore: raw.match?.matchScore ?? 85,
  };
}

function mapAppointmentFromApi(raw: any): Appointment {
  const [sh, sm] = String(raw.startTime || '09:00').split(':').map(Number);
  const [eh, em] = String(raw.endTime || '13:00').split(':').map(Number);
  const durationHours = Math.max(1, Math.round(((eh * 60 + (em || 0)) - (sh * 60 + (sm || 0))) / 60));
  return {
    id: raw.id,
    patientId: raw.patientUserId || raw.patientId || '',
    patientName: raw.patientName || 'Patient',
    patientPhone: 'Protected',
    patientAddress:
      raw.addressSnapshot ||
      [raw.areaSnapshot, raw.citySnapshot].filter(Boolean).join(', ') ||
      'Address revealed after acceptance',
    caretakerId: raw.caretakerId || '',
    caretakerUserId: raw.caretakerUserId || '',
    caretakerName: raw.caretakerName || 'Caretaker',
    caretakerTitle: raw.serviceType || 'Caregiving Service',
    caretakerAvatar: raw.caretakerPhotoUrl || FALLBACK_AVATARS[0],
    careType: raw.serviceType || 'Elderly Care',
    date: raw.slotDate || '',
    time: `${raw.startTime || '09:00'} - ${raw.endTime || '13:00'}`,
    durationHours,
    notes: raw.careNotes || '',
    status: (raw.status === 'requested' || raw.status === 'pending_payment' ? 'pending' : raw.status) as Appointment['status'],
    amount: Number(raw.amountInr || 0),
    paymentStatus: raw.paymentRequired ? 'pending' : 'paid',
    isInstantCare: Boolean(raw.isInstantCare),
    createdAt: raw.createdAt || new Date().toISOString(),
    hasReviewed: Boolean(raw.hasReview),
  };
}

function mapNotificationFromApi(raw: any): NotificationItem {
  return {
    id: raw.id,
    userId: raw.user_id || '',
    title: raw.title || 'Update',
    message: raw.body || raw.message || '',
    type:
      raw.type?.includes('payment') || raw.type?.includes('subscription')
        ? 'payment'
        : raw.type?.includes('document')
        ? 'verification'
        : raw.type?.includes('instant')
        ? 'instant_care'
        : raw.type?.includes('booking')
        ? 'appointment'
        : 'system',
    read: Boolean(raw.is_read),
    timestamp: raw.created_at ? new Date(raw.created_at).toLocaleString() : 'Just now',
    actionUrl: raw.link || undefined,
  };
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [currentRole, setCurrentRole] = useState<UserRole>('patient');
  const [authChecked, setAuthChecked] = useState<boolean>(false);
  const [mockBanner, setMockBanner] = useState<MockBannerInfo | null>(null);
  const [caretakers, setCaretakers] = useState<Caretaker[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [myDocuments, setMyDocuments] = useState<any[]>([]);
  const [patientProfile, setPatientProfile] = useState<any | null>(null);
  const [myCaretakerProfile, setMyCaretakerProfile] = useState<any | null>(null);
  const [activeChatPartnerId, setActiveChatPartnerId] = useState<string | null>(null);
  const [careRequirements, setCareRequirements] = useState<CareRequirement>({
    patientName: 'Your Patient Profile',
    age: 72,
    gender: 'Any',
    relationship: 'Family Member',
    careType: 'Elderly Care',
    scheduleType: 'Hourly',
    mobilityLevel: 'Assistance Needed',
    medicalConditions: ['Daily Medication Support'],
    specialInstructions: 'Update your care requirements to personalize caretaker match scores.',
    city: 'Bengaluru',
    address: '',
    emergencyContact: '',
    preferredGender: 'Any',
    budgetMax: 600,
    urgency: 'standard',
  });
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [currentView, setCurrentViewState] = useState<string>(() => pathToView(window.location.pathname));

  // Modals & Panels
  const [selectedCaretakerForBooking, setSelectedCaretakerForBooking] = useState<Caretaker | null>(null);
  const [selectedCaretakerProfile, setSelectedCaretakerProfile] = useState<Caretaker | null>(null);
  const [isInstantCareOpen, setIsInstantCareOpen] = useState<boolean>(false);
  const [isAiAssistantOpen, setIsAiAssistantOpen] = useState<boolean>(false);
  const [isNotifOpen, setIsNotifOpen] = useState<boolean>(false);
  const [colorTheme, setColorThemeState] = useState<ColorTheme>(() => {
    try {
      const saved = localStorage.getItem('carex_color_theme') as ColorTheme | null;
      return saved && ['carex', 'evergreen', 'plum', 'copper', 'oceanic'].includes(saved) ? saved : 'carex';
    } catch {
      return 'carex';
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', colorTheme);
    try {
      localStorage.setItem('carex_color_theme', colorTheme);
    } catch {
      // ignore
    }
  }, [colorTheme]);

  // Keep browser history in sync
  useEffect(() => {
    const onPopState = () => {
      setCurrentViewState(pathToView(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const addToast = useCallback((type: 'success' | 'error' | 'info', title: string, message?: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, title, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const setCurrentView = useCallback(
    (view: string) => {
      // Protect role-gated dashboards
      if (['patient_dashboard', 'caretaker_dashboard', 'admin_dashboard'].includes(view)) {
        if (!currentUser) {
          addToast('info', 'Sign in required', 'Log in to access your dashboard.');
          setCurrentViewState('login');
          window.history.pushState({}, '', '/login');
          return;
        }
        const expected = dashboardViewForRole(currentUser.role);
        if (view !== expected) {
          setCurrentViewState(expected);
          window.history.pushState({}, '', VIEW_TO_PATH[expected] || '/');
          return;
        }
      }
      if ((view === 'login' || view === 'register') && currentUser) {
        const dash = dashboardViewForRole(currentUser.role);
        setCurrentViewState(dash);
        window.history.pushState({}, '', VIEW_TO_PATH[dash] || '/');
        return;
      }

      setCurrentViewState(view);
      const targetPath = VIEW_TO_PATH[view];
      if (targetPath && window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [currentUser, addToast]
  );

  const setColorTheme = (theme: ColorTheme) => setColorThemeState(theme);

  const loadRoleSpecificData = useCallback(async (userObj: UserProfile | null) => {
    // Public caretakers search always loads real verified DB caretakers (admin sees all)
    try {
      const qs = userObj?.role === 'admin' ? '?includeUnverified=true' : '';
      const careData = await apiRequest(`/matching/search${qs}`);
      const mapped = (careData.caretakers || []).map(mapCaretakerFromApi);
      setCaretakers(mapped);
    } catch {
      // keep current
    }

    if (!userObj) {
      setAppointments([]);
      setNotifications([]);
      setPayments([]);
      setMyDocuments([]);
      setPatientProfile(null);
      setMyCaretakerProfile(null);
      return;
    }

    const calls: Promise<void>[] = [
      apiRequest('/appointments')
        .then((d) => setAppointments((d.appointments || []).map(mapAppointmentFromApi)))
        .catch(() => {}),
      apiRequest('/notifications')
        .then((d) => setNotifications((d.notifications || []).map(mapNotificationFromApi)))
        .catch(() => {}),
      apiRequest('/payments')
        .then((d) => setPayments(d.payments || []))
        .catch(() => {}),
    ];

    if (userObj.role === 'patient') {
      calls.push(
        apiRequest('/payments/subscription')
          .then((d) => {
            const plan = (d.active?.plan || 'free') as 'free' | 'premium' | 'family';
            setCurrentUser((prev) => (prev ? { ...prev, plan } : prev));
          })
          .catch(() => {}),
        apiRequest('/patient/profiles')
          .then((d) => {
            const p0 = d.profiles?.[0] || null;
            setPatientProfile(p0);
            if (p0) {
              setCareRequirements((prev) => ({
                ...prev,
                patientName: p0.full_name || prev.patientName,
                age: p0.age != null ? Number(p0.age) : prev.age,
                gender: p0.gender || prev.gender,
                city: p0.city || prev.city,
                address: p0.address || '',
                emergencyContact: p0.emergency_contact || '',
                mobilityLevel: (p0.mobility_requirements as any) || prev.mobilityLevel,
                specialInstructions: prev.id ? prev.specialInstructions : (p0.additional_notes || prev.specialInstructions),
              }));
              setCurrentUser((prev) =>
                prev
                  ? {
                      ...prev,
                      city: p0.city || prev.city,
                      address: p0.address || prev.address,
                    }
                  : prev
              );
            }
          })
          .catch(() => {}),
        apiRequest('/patient/requirements')
          .then((d) => {
            const r0 = d.requirements?.[0];
            if (r0) {
              setCareRequirements((prev) => ({
                ...prev,
                id: r0.id,
                age: r0.patient_age != null ? Number(r0.patient_age) : prev.age,
                careType: r0.care_type || prev.careType,
                city: r0.city || prev.city,
                specialInstructions: r0.special_requirements || prev.specialInstructions,
              }));
            }
          })
          .catch(() => {})
      );
    }

    if (userObj.role === 'caretaker') {
      calls.push(
        apiRequest('/documents/me')
          .then((d) => setMyDocuments(d.documents || []))
          .catch(() => {}),
        apiRequest('/caretakers/me')
          .then((d) => {
            if (d.profile) {
              setMyCaretakerProfile(d.profile);
              if (d.profile.photoUrl) {
                setCurrentUser((prev) =>
                  prev ? { ...prev, photoUrl: d.profile.photoUrl, avatar: d.profile.photoUrl } : prev
                );
              }
              const mine = mapCaretakerFromApi(d.profile, 0);
              setCaretakers((prev) => {
                const exists = prev.some((c) => c.id === mine.id);
                return exists ? prev.map((c) => (c.id === mine.id ? mine : c)) : [mine, ...prev];
              });
            }
          })
          .catch(() => {})
      );
    }

    await Promise.allSettled(calls);
  }, []);

  const refreshData = useCallback(
    async (showLoading = true) => {
      if (showLoading) setLoading(true);
      try {
        let userProfile: UserProfile | null = null;
        try {
          const me = await apiRequest('/auth/me');
          if (me.mockBanner) setMockBanner(me.mockBanner);
          if (me.user) {
            userProfile = {
              id: me.user.id,
              name: me.user.fullName,
              email: me.user.email,
              role: me.user.role,
              phone: me.user.phone || '',
              photoUrl: me.user.photoUrl || null,
              avatar: me.user.photoUrl || FALLBACK_AVATARS[0],
              city: 'Bengaluru',
              address: '',
              lat: 12.9716,
              lng: 77.5946,
              plan: 'free',
              isActive: true,
              createdAt: me.user.createdAt || new Date().toISOString(),
            };
            setCurrentUser(userProfile);
            setCurrentRole(me.user.role);
          }
        } catch {
          setCurrentUser(null);
          try {
            const csrf = await fetchCsrf();
            if (csrf?.mockBanner) setMockBanner(csrf.mockBanner);
          } catch {
            // server offline
          }
        }

        await loadRoleSpecificData(userProfile);

        // Enforce route protection after initial auth check
        const initialView = pathToView(window.location.pathname);
        if (!userProfile && ['patient_dashboard', 'caretaker_dashboard', 'admin_dashboard'].includes(initialView)) {
          setCurrentViewState('login');
          window.history.replaceState({}, '', '/login');
        } else if (userProfile && (initialView === 'login' || initialView === 'register')) {
          const dash = dashboardViewForRole(userProfile.role);
          setCurrentViewState(dash);
          window.history.replaceState({}, '', VIEW_TO_PATH[dash]);
        }
      } finally {
        setAuthChecked(true);
        setLoading(false);
      }
    },
    [loadRoleSpecificData]
  );

  useEffect(() => {
    refreshData(true);
  }, [refreshData]);

  // --- Real Auth Actions ---
  const login = async (payload: { email: string; password: string; roleHint?: UserRole; rememberMe?: boolean }) => {
    const res = await apiRequest('/auth/login', { method: 'POST', body: payload });
    const u: UserProfile = {
      id: res.user.id,
      name: res.user.fullName,
      email: res.user.email,
      role: res.user.role,
      phone: res.user.phone || '',
      photoUrl: res.user.photoUrl || null,
      avatar: res.user.photoUrl || FALLBACK_AVATARS[0],
      city: 'Bengaluru',
      address: '',
      lat: 12.9716,
      lng: 77.5946,
      plan: 'free',
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    setCurrentUser(u);
    setCurrentRole(u.role);
    if (res.mockBanner) setMockBanner(res.mockBanner);
    addToast('success', `Welcome back, ${u.name}!`, `Signed in to your ${u.role} portal.`);
    const dash = dashboardViewForRole(u.role);
    setCurrentViewState(dash);
    window.history.pushState({}, '', VIEW_TO_PATH[dash]);
    await loadRoleSpecificData(u);
    return res;
  };

  const register = async (payload: any) => {
    const res = await apiRequest('/auth/register', { method: 'POST', body: payload });
    if (res.verification) {
      addToast(
        'success',
        'Certificate Checked by Gemini AI — Sent to Admin',
        'Your approval request is now in the Administrator review queue.'
      );
    } else {
      addToast('success', 'Registration received', 'Sign in with your email and password to continue.');
    }
    return res;
  };

  const logout = async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // clear client state anyway
    }
    setCurrentUser(null);
    setAppointments([]);
    setNotifications([]);
    setPayments([]);
    setMyDocuments([]);
    setPatientProfile(null);
    setMyCaretakerProfile(null);
    setActiveChatPartnerId(null);
    addToast('info', 'Signed out', 'Your session has been securely closed.');
    setCurrentViewState('login');
    window.history.pushState({}, '', '/login');
  };

  const forgotPassword = async (email: string) => {
    return apiRequest('/auth/forgot-password', { method: 'POST', body: { email } });
  };

  const resetPassword = async (payload: { token: string; password: string; confirmPassword: string }) => {
    return apiRequest('/auth/reset-password', { method: 'POST', body: payload });
  };

  // Legacy role-switch handler now redirects safely to Login (no unauthorized role switching!)
  const switchRole = async (_role: UserRole) => {
    addToast('info', 'Account authentication required', 'Sign in with an account of that role.');
    setCurrentView('login');
  };

  // --- Real Backend Business Actions ---
  const uploadProfilePhoto = async (file: File): Promise<string | null> => {
    if (!currentUser) {
      addToast('info', 'Sign in required', 'Log in to update your profile photo.');
      return null;
    }
    try {
      const fd = new FormData();
      fd.append('photo', file);
      const res = await apiRequest('/auth/me/photo', { method: 'POST', body: fd });
      const newUrl = res.photoUrl ? `${res.photoUrl}?v=${Date.now()}` : null;
      const updatedUser = newUrl
        ? { ...currentUser, photoUrl: newUrl, avatar: newUrl }
        : currentUser;
      setCurrentUser(updatedUser);
      addToast('success', 'Profile photo updated', 'Re-encoded securely and saved to your account.');
      await loadRoleSpecificData(updatedUser);
      return newUrl;
    } catch (err: any) {
      addToast('error', 'Photo upload failed', err?.message || 'Use a JPG, PNG, or WebP under 5 MB.');
      return null;
    }
  };

  const updateAccountProfile = async (data: { fullName: string; phone?: string }) => {
    if (!currentUser) return;
    try {
      const res = await apiRequest('/auth/me', { method: 'PUT', body: data });
      if (res.user) {
        setCurrentUser((prev) =>
          prev
            ? {
                ...prev,
                name: res.user.fullName || prev.name,
                phone: res.user.phone || '',
                photoUrl: res.user.photoUrl || prev.photoUrl,
              }
            : prev
        );
      }
      addToast('success', 'Account details saved', 'Updated in MySQL.');
    } catch (err: any) {
      addToast('error', 'Update failed', err?.message);
      throw err;
    }
  };

  const updatePatientProfile = async (data: any) => {
    if (!currentUser || currentUser.role !== 'patient') {
      addToast('info', 'Sign in as a Patient', 'Log in to edit your patient profile.');
      return;
    }
    try {
      const ageNum =
        data.age !== undefined && data.age !== null && String(data.age).trim() !== ''
          ? Number(data.age)
          : null;
      const payload = {
        fullName: (data.fullName || currentUser.name || '').trim(),
        phone: data.phone !== undefined ? String(data.phone).trim() : currentUser.phone || '',
        age: Number.isFinite(ageNum as number) ? ageNum : null,
        gender: data.gender ?? patientProfile?.gender ?? '',
        city: (data.city || patientProfile?.city || 'Bengaluru').trim(),
        area: data.area ?? patientProfile?.area ?? '',
        address: data.address ?? patientProfile?.address ?? '',
        emergencyContact: data.emergencyContact ?? patientProfile?.emergency_contact ?? '',
        mobilityRequirements: data.mobilityRequirements ?? patientProfile?.mobility_requirements ?? '',
        additionalNotes: data.additionalNotes ?? patientProfile?.additional_notes ?? '',
      };

      const res = patientProfile?.id
        ? await apiRequest(`/patient/profiles/${patientProfile.id}`, { method: 'PUT', body: payload })
        : await apiRequest('/patient/profiles', { method: 'POST', body: payload });

      const saved = res.profile;
      setPatientProfile(saved);
      setCurrentUser((prev) =>
        prev
          ? {
              ...prev,
              name: payload.fullName || prev.name,
              phone: payload.phone,
              city: payload.city,
              address: payload.address,
            }
          : prev
      );
      setCareRequirements((prev) => ({
        ...prev,
        patientName: saved.full_name || payload.fullName,
        age: saved.age != null ? Number(saved.age) : prev.age,
        gender: saved.gender || prev.gender,
        city: saved.city || prev.city,
        address: saved.address || '',
        emergencyContact: saved.emergency_contact || '',
        mobilityLevel: (saved.mobility_requirements as any) || prev.mobilityLevel,
      }));

      // Keep active care requirement's patient_age & city synchronized in MySQL as well
      if (careRequirements.id) {
        await apiRequest(`/patient/requirements/${careRequirements.id}`, {
          method: 'PUT',
          body: {
            patientId: saved.id,
            patientAge: saved.age != null ? Number(saved.age) : null,
            careType: normalizeCareCategory(careRequirements.careType),
            requiredSkills: careRequirements.medicalConditions?.length
              ? careRequirements.medicalConditions
              : [normalizeCareCategory(careRequirements.careType)],
            city: saved.city || careRequirements.city || 'Bengaluru',
            specialRequirements: careRequirements.specialInstructions || '',
            preferredGender: careRequirements.preferredGender || '',
          },
        }).catch(() => {});
      }

      addToast('success', 'Profile saved', 'Your patient details, age, and emergency contact are updated in MySQL.');
    } catch (err: any) {
      addToast('error', 'Profile update failed', err?.message);
      throw err;
    }
  };

  const updateCaretakerProfile = async (data: any) => {
    if (!currentUser || currentUser.role !== 'caretaker') {
      addToast('info', 'Sign in as a Caretaker', 'Log in to edit your caretaker profile.');
      return;
    }
    try {
      const res = await apiRequest('/caretakers/me', { method: 'PUT', body: data });
      if (res.profile) {
        setMyCaretakerProfile(res.profile);
        setCurrentUser((prev) =>
          prev
            ? {
                ...prev,
                name: res.profile.fullName || prev.name,
                phone: res.profile.phone || prev.phone,
                city: res.profile.city || prev.city,
              }
            : prev
        );
        const mine = mapCaretakerFromApi(res.profile, 0);
        setCaretakers((prev) => {
          const exists = prev.some((c) => c.id === mine.id);
          return exists ? prev.map((c) => (c.id === mine.id ? mine : c)) : [mine, ...prev];
        });
      }
      addToast('success', 'Caretaker profile saved', 'Your profile and availability are updated in MySQL.');
    } catch (err: any) {
      addToast('error', 'Caretaker update failed', err?.message);
      throw err;
    }
  };

  const openChatWith = (partnerUserId: string) => {
    if (!partnerUserId) return;
    if (!currentUser) {
      addToast('info', 'Sign in to chat', 'Log in to send direct messages to caretakers or patients.');
      setCurrentView('login');
      return;
    }
    setActiveChatPartnerId(partnerUserId);
    const targetDash = dashboardViewForRole(currentUser.role);
    setCurrentView(targetDash);
  };

  const updateCareRequirements = async (req: Partial<CareRequirement>) => {
    if (!currentUser || currentUser.role !== 'patient') {
      addToast('info', 'Sign in as a Patient', 'Log in to save care requirements.');
      setCurrentView('login');
      return;
    }
    try {
      const merged = { ...careRequirements, ...req };
      const parsedAge =
        merged.age !== undefined && merged.age !== null && String(merged.age).trim() !== ''
          ? Number(merged.age)
          : null;
      const cleanAge = parsedAge !== null && Number.isFinite(parsedAge) ? parsedAge : null;

      // 1. Always persist Age, Patient Name, Gender, Emergency Contact & Address in `patients` + `guardians`
      const profilePayload = {
        fullName: (merged.patientName || currentUser.name || 'Patient').trim(),
        phone: currentUser.phone || '',
        age: cleanAge,
        gender: merged.gender || patientProfile?.gender || '',
        city: (merged.city || patientProfile?.city || 'Bengaluru').trim(),
        area: patientProfile?.area || '',
        address: merged.address ?? patientProfile?.address ?? '',
        emergencyContact: merged.emergencyContact ?? patientProfile?.emergency_contact ?? '',
        mobilityRequirements: merged.mobilityLevel || patientProfile?.mobility_requirements || '',
        additionalNotes: merged.specialInstructions || patientProfile?.additional_notes || '',
      };
      const profileRes = patientProfile?.id
        ? await apiRequest(`/patient/profiles/${patientProfile.id}`, { method: 'PUT', body: profilePayload })
        : await apiRequest('/patient/profiles', { method: 'POST', body: profilePayload });
      const savedProfile = profileRes.profile;
      setPatientProfile(savedProfile);

      // 2. Persist Care Requirements in `care_requirements`
      const body = {
        patientId: savedProfile?.id || patientProfile?.id || null,
        careType: normalizeCareCategory(merged.careType),
        requiredSkills: merged.medicalConditions?.length
          ? merged.medicalConditions
          : [normalizeCareCategory(merged.careType)],
        city: profilePayload.city,
        specialRequirements: merged.specialInstructions || '',
        preferredGender: merged.preferredGender || '',
        patientAge: cleanAge,
      };
      const res = merged.id
        ? await apiRequest(`/patient/requirements/${merged.id}`, { method: 'PUT', body })
        : await apiRequest('/patient/requirements', { method: 'POST', body });

      setCareRequirements({
        ...merged,
        id: res.requirement?.id || merged.id,
        patientName: savedProfile?.full_name || merged.patientName,
        age: savedProfile?.age != null ? Number(savedProfile.age) : (cleanAge ?? merged.age),
        emergencyContact: savedProfile?.emergency_contact || merged.emergencyContact || '',
        city: savedProfile?.city || merged.city,
        address: savedProfile?.address || merged.address || '',
      });
      addToast('success', 'Care profile & requirements saved', 'Age, emergency contact, and smart match scores updated in MySQL.');
      if (res.requirement?.id) {
        const matchRes = await apiRequest(`/matching/requirement/${res.requirement.id}`);
        setCaretakers((matchRes.caretakers || []).map(mapCaretakerFromApi));
      }
    } catch (err: any) {
      addToast('error', 'Could not save requirements', err?.message);
    }
  };

  const bookAppointment = async (data: any) => {
    if (!currentUser || currentUser.role !== 'patient') {
      addToast('info', 'Sign in as a Patient to book', 'Redirecting you to login.');
      setSelectedCaretakerForBooking(null);
      setCurrentView('login');
      throw new Error('Sign in required');
    }
    const { startTime, endTime } = parseSlotRange(data.time || '09:00 AM - 01:00 PM', data.durationHours || 4);
    const res = await apiRequest('/appointments', {
      method: 'POST',
      body: {
        caretakerId: data.caretakerId,
        serviceType: normalizeCareCategory(data.careType),
        slotDate: data.date,
        startTime,
        endTime,
        careNotes: data.notes || '',
        city: careRequirements.city || 'Bengaluru',
        address: careRequirements.address || '',
      },
    });
    const mapped = mapAppointmentFromApi(res.appointment);
    setAppointments((prev) => [mapped, ...prev]);
    addToast('success', 'Appointment Requested!', 'Saved in MySQL and sent to caretaker for confirmation.');
    return mapped;
  };

  const updateAppointmentStatus = async (id: string, status: string) => {
    try {
      let res;
      try {
        res = await apiRequest(`/appointments/${id}/status`, { method: 'PATCH', body: { status } });
      } catch (err: any) {
        // If Caretaker clicks Mark Completed directly from accepted/confirmed, step through in_progress cleanly
        if (status === 'completed' && err?.status === 400) {
          await apiRequest(`/appointments/${id}/status`, { method: 'PATCH', body: { status: 'in_progress' } });
          res = await apiRequest(`/appointments/${id}/status`, { method: 'PATCH', body: { status: 'completed' } });
        } else {
          throw err;
        }
      }
      const mapped = mapAppointmentFromApi(res.appointment);
      setAppointments((prev) => prev.map((a) => (a.id === id ? mapped : a)));
      addToast('success', 'Appointment Updated', `Marked as ${mapped.status.replaceAll('_', ' ')}.`);
    } catch (err: any) {
      addToast('error', 'Status update failed', err?.message);
    }
  };

  const requestInstantCare = async (data: { careType?: string; notes?: string }) => {
    if (!currentUser || currentUser.role !== 'patient') {
      addToast('info', 'Sign in as a Patient', 'Log in to request Instant Care (₹99).');
      setIsInstantCareOpen(false);
      setCurrentView('login');
      throw new Error('Sign in required');
    }
    const now = new Date();
    const res = await apiRequest('/appointments/instant', {
      method: 'POST',
      body: {
        careType: normalizeCareCategory(data.careType),
        city: careRequirements.city || 'Bengaluru',
        area: 'Indiranagar',
        preferredDate: now.toISOString().slice(0, 10),
        preferredTime: `${String(Math.min(22, now.getHours() + 1)).padStart(2, '0')}:00`,
        durationHours: 2,
        notes: data.notes || '',
      },
    });
    const order = await apiRequest('/payments/order', {
      method: 'POST',
      body: { purpose: 'instant_care', instantCareRequestId: res.request.id },
    });
    if (order.checkout?.isMock) {
      await apiRequest('/payments/verify', {
        method: 'POST',
        body: {
          paymentId: order.payment.id,
          orderId: order.checkout.orderId,
          simulateOutcome: 'succeed',
          paymentMethod: 'upi',
        },
      });
    }
    const topSuggested = res.suggestedCaretakers?.[0]
      ? mapCaretakerFromApi(res.suggestedCaretakers[0], 0)
      : caretakers[0];
    addToast(
      'success',
      `Instant Care Submitted${order.checkout?.isMock ? ' [MOCK ₹99]' : ''}`,
      'Not an emergency medical service. Call 112/108 for emergencies.'
    );
    await loadRoleSpecificData(currentUser);
    return {
      request: res.request,
      assignedCaretaker: topSuggested,
      etaMinutes: 25,
    };
  };

  const submitReview = async (data: { appointmentId: string; caretakerId: string; rating: number; comment: string; tags: string[] }) => {
    try {
      const score = Math.max(1, Math.min(5, Math.round(data.rating || 5)));
      await apiRequest('/reviews', {
        method: 'POST',
        body: {
          appointmentId: data.appointmentId,
          professionalism: score,
          punctuality: score,
          careQuality: score,
          communication: score,
          overallExperience: score,
          comment: data.comment || '',
        },
      });
      addToast('success', 'Review Saved', 'Thank you for rating your caretaker!');
      setAppointments((prev) =>
        prev.map((a) => (a.id === data.appointmentId ? { ...a, hasReviewed: true } : a))
      );
      await loadRoleSpecificData(currentUser);
    } catch (err: any) {
      addToast('error', 'Review failed', err?.message);
    }
  };

  const markNotificationRead = async (id: string) => {
    try {
      await apiRequest(`/notifications/${id}/read`, { method: 'PATCH' });
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    } catch {
      // ignore
    }
  };

  const markAllNotificationsRead = async () => {
    try {
      await apiRequest('/notifications/read-all', { method: 'POST' });
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch {
      // ignore
    }
  };

  const upgradePlan = async (planId: 'free' | 'premium' | 'family') => {
    if (!currentUser || currentUser.role !== 'patient') {
      addToast('info', 'Sign in as a Patient', 'Log in to manage subscription plans.');
      setCurrentView('login');
      return;
    }
    try {
      if (planId === 'free') {
        await apiRequest('/payments/subscription/cancel', { method: 'POST' });
        setCurrentUser((prev) => (prev ? { ...prev, plan: 'free' } : prev));
        addToast('info', 'Switched to Free Plan', 'Paid subscription cancelled.');
        return;
      }
      const order = await apiRequest('/payments/order', {
        method: 'POST',
        body: { purpose: 'subscription', plan: planId },
      });
      if (order.checkout?.isMock) {
        await apiRequest('/payments/verify', {
          method: 'POST',
          body: {
            paymentId: order.payment.id,
            orderId: order.checkout.orderId,
            simulateOutcome: 'succeed',
            paymentMethod: 'upi',
          },
        });
        setCurrentUser((prev) => (prev ? { ...prev, plan: planId } : prev));
        addToast('success', `Plan Upgraded to ${planId.toUpperCase()} [MOCK]`, `Receipt ${order.payment.receipt_ref}`);
        await loadRoleSpecificData(currentUser);
      } else {
        // Real Razorpay popup when keys are configured
        const script = document.createElement('script');
        script.src = 'https://checkout.razorpay.com/v1/checkout.js';
        script.onload = () => {
          const Rzp = (window as any).Razorpay;
          if (!Rzp) return;
          const rzp = new Rzp({
            key: order.checkout.keyId,
            amount: order.checkout.amountPaise,
            currency: 'INR',
            name: 'CAREX PILOT',
            description: `${planId.toUpperCase()} Subscription`,
            order_id: order.checkout.orderId,
            handler: async (resp: any) => {
              await apiRequest('/payments/verify', {
                method: 'POST',
                body: {
                  paymentId: order.payment.id,
                  orderId: resp.razorpay_order_id,
                  gatewayPaymentId: resp.razorpay_payment_id,
                  signature: resp.razorpay_signature,
                  paymentMethod: 'razorpay',
                },
              });
              setCurrentUser((prev) => (prev ? { ...prev, plan: planId } : prev));
              addToast('success', `Plan Upgraded to ${planId.toUpperCase()}`, 'Verified via Razorpay!');
              await loadRoleSpecificData(currentUser);
            },
          });
          rzp.open();
        };
        document.body.appendChild(script);
      }
    } catch (err: any) {
      addToast('error', 'Subscription error', err?.message);
    }
  };

  const verifyDocumentAI = async (payload: any) => {
    if (!currentUser || currentUser.role !== 'caretaker') {
      addToast('info', 'Caretaker sign-in required', 'Log in as a Caretaker to upload documents.');
      throw new Error('Caretaker sign-in required');
    }
    if (!(payload.file instanceof File)) {
      addToast(
        'error',
        'Real certificate required',
        'Please select an actual PDF, JPG, or PNG certificate file to be verified by Gemini AI.'
      );
      throw new Error('Certificate file is required');
    }

    const fd = new FormData();
    const mappedType = payload.documentTypeKey || 'caregiving_certificate';
    fd.append('documentType', mappedType);
    fd.append('file', payload.file);

    try {
      const res = await apiRequest('/documents/upload', { method: 'POST', body: fd });
      const extracted =
        typeof res.verification?.extracted_json === 'string'
          ? JSON.parse(res.verification.extracted_json)
          : res.verification?.extracted_json || {};
      const analysis =
        typeof res.verification?.analysis_json === 'string'
          ? JSON.parse(res.verification.analysis_json)
          : res.verification?.analysis_json || {};
      const aiRecommendedApprove = Boolean(analysis.aiRecommendedApprove);

      addToast(
        'success',
        res.verification?.is_mock_ai
          ? 'Uploaded ([MOCK] AI) — Sent to Admin'
          : 'Certificate Checked by Gemini AI — Sent to Admin',
        aiRecommendedApprove
          ? 'Gemini AI recommends approval. Waiting for Administrator to accept.'
          : 'Gemini AI report attached and sent to Administrator for review.'
      );
      await loadRoleSpecificData(currentUser);

      return {
        certificate: {
          id: res.document.id,
          aiAnalysisResult: {
            candidateName: extracted.candidateName || currentUser.name,
            qualification: extracted.qualification || payload.documentType || 'Caregiving Certificate',
            institution: extracted.institution || 'Not detected on certificate',
            certificateNumber: extracted.certificateNumber || res.document.id.slice(0, 12).toUpperCase(),
            issueDate: extracted.issueDate || new Date().toISOString().slice(0, 10),
            authenticityScore:
              typeof analysis.authenticityScore === 'number'
                ? analysis.authenticityScore
                : res.verification?.is_mock_ai
                ? 0
                : 80,
            isQualifiedCaretaker: Boolean(analysis.isQualifiedCaretaker),
            aiRecommendedApprove,
            aiRecommendation: res.verification?.ai_recommendation || 'manual_review',
            geminiCertified: false,
            remarks: analysis.summary || 'Reviewed by Gemini AI and sent to Administrator for approval.',
          },
        },
      };
    } catch (err: any) {
      addToast('error', 'Certificate verification failed', err?.message || 'Upload a valid PDF, JPG, or PNG file.');
      throw err;
    }
  };

  const adminReviewCert = async (
    certId: string,
    action: 'verified' | 'rejected' | 'requires_resubmission',
    notes?: string
  ) => {
    const decision =
      action === 'verified'
        ? 'approved'
        : action === 'requires_resubmission'
        ? 'resubmission_required'
        : 'rejected';
    try {
      await apiRequest(`/documents/admin/${certId}/decision`, {
        method: 'POST',
        body: { decision, notes: notes || '' },
      });
      addToast('success', `Document ${decision.replaceAll('_', ' ')}`, 'Updated in MySQL & recorded in admin_logs.');
      await loadRoleSpecificData(currentUser);
    } catch (err: any) {
      addToast('error', 'Verification action failed', err?.message);
    }
  };

  const openBookingForCaretaker = (caretaker: Caretaker) => {
    if (!caretaker?.id) return;
    if (!currentUser) {
      addToast('info', 'Log in to book care', 'Sign in or create a free patient account first.');
      setCurrentView('login');
      return;
    }
    if (currentUser.role !== 'patient') {
      addToast('info', 'Patient account required', 'Bookings can only be created from a Patient / Family account.');
      return;
    }
    setSelectedCaretakerForBooking(caretaker);
  };

  const handleSetSelectedProfile = (c: Caretaker | null) => {
    setSelectedCaretakerProfile(c && c.id ? c : null);
  };

  const unreadNotifCount = notifications.filter((n) => !n.read).length;

  return (
    <AppContext.Provider
      value={{
        colorTheme,
        setColorTheme,
        currentUser,
        currentRole,
        isAuthenticated: Boolean(currentUser),
        authChecked,
        mockBanner,
        caretakers,
        appointments,
        careRequirements,
        notifications,
        unreadNotifCount,
        loading,
        toasts,
        currentView,
        setCurrentView,
        login,
        register,
        logout,
        forgotPassword,
        resetPassword,
        switchRole,
        updateCareRequirements,
        bookAppointment,
        updateAppointmentStatus,
        requestInstantCare,
        submitReview,
        markNotificationRead,
        markAllNotificationsRead,
        upgradePlan,
        verifyDocumentAI,
        adminReviewCert,
        addToast,
        removeToast,
        refreshData,
        openBookingForCaretaker,
        selectedCaretakerForBooking,
        setSelectedCaretakerForBooking,
        selectedCaretakerProfile,
        setSelectedCaretakerProfile: handleSetSelectedProfile,
        isInstantCareOpen,
        setIsInstantCareOpen,
        isAiAssistantOpen,
        setIsAiAssistantOpen,
        isNotifOpen,
        setIsNotifOpen,
        payments,
        myDocuments,
        patientProfile,
        myCaretakerProfile,
        activeChatPartnerId,
        setActiveChatPartnerId,
        openChatWith,
        uploadProfilePhoto,
        updateAccountProfile,
        updatePatientProfile,
        updateCaretakerProfile,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within an AppProvider');
  return context;
};
