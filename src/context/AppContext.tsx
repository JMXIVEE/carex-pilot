import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  UserProfile,
  UserRole,
  Caretaker,
  Appointment,
  CareRequirement,
  NotificationItem,
  PaymentOrder,
} from '../types';
import { INITIAL_USER, INITIAL_CARETAKERS, INITIAL_APPOINTMENTS } from '../data/initialData';

export type ColorTheme = 'carex' | 'evergreen' | 'plum' | 'copper' | 'oceanic';

interface Toast {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  message?: string;
}

interface AppContextType {
  colorTheme: ColorTheme;
  setColorTheme: (theme: ColorTheme) => void;
  currentUser: UserProfile | null;
  currentRole: UserRole;
  caretakers: Caretaker[];
  appointments: Appointment[];
  careRequirements: CareRequirement;
  notifications: NotificationItem[];
  unreadNotifCount: number;
  loading: boolean;
  toasts: Toast[];
  currentView: string;
  setCurrentView: (view: string) => void;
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
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(INITIAL_USER);
  const [currentRole, setCurrentRole] = useState<UserRole>('patient');
  const [caretakers, setCaretakers] = useState<Caretaker[]>(INITIAL_CARETAKERS);
  const [appointments, setAppointments] = useState<Appointment[]>(INITIAL_APPOINTMENTS);
  const [careRequirements, setCareRequirements] = useState<CareRequirement>({
    patientName: 'Ramesh Sharma',
    age: 82,
    gender: 'Male',
    relationship: 'Grandfather',
    careType: 'Elderly Care',
    scheduleType: 'Hourly',
    mobilityLevel: 'Assistance Needed',
    medicalConditions: ['Mild Parkinson’s', 'Hypertension'],
    specialInstructions: 'Needs gentle assistance during morning walks and reminding for lunchtime medication.',
    city: 'Indiranagar, Bangalore',
    address: '14th Main Rd, HAL 2nd Stage, Indiranagar, Bengaluru, Karnataka 560038',
    preferredGender: 'Female',
    budgetMax: 500,
    urgency: 'standard',
  });
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [currentView, setCurrentView] = useState<string>('landing');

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
      // ignore storage errors
    }
  }, [colorTheme]);

  const setColorTheme = (theme: ColorTheme) => {
    setColorThemeState(theme);
  };

  const addToast = (type: 'success' | 'error' | 'info', title: string, message?: string) => {
    const id = Date.now().toString();
    setToasts((prev) => [...prev, { id, type, title, message }]);
    setTimeout(() => {
      removeToast(id);
    }, 4500);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const refreshData = async (showLoading = true) => {
    if (showLoading) setLoading(true);
    try {
      const [userRes, careRes, aptRes, notifRes] = await Promise.all([
        fetch('/api/auth/me'),
        fetch('/api/caretakers'),
        fetch('/api/appointments'),
        fetch('/api/notifications'),
      ]);

      if (userRes.ok) {
        const userData = await userRes.json();
        setCurrentUser(userData.user);
        setCurrentRole(userData.user.role);
      }

      if (careRes.ok) {
        const cData = await careRes.json();
        setCaretakers(cData.caretakers);
        if (cData.patientRequirements) {
          setCareRequirements(cData.patientRequirements);
        }
      }

      if (aptRes.ok) {
        const aptData = await aptRes.json();
        setAppointments(aptData.appointments);
      }

      if (notifRes.ok) {
        const notifData = await notifRes.json();
        setNotifications(notifData.notifications);
      }
    } catch (err) {
      console.error('Failed to load application data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshData(true);
  }, []);

  const switchRole = async (role: UserRole) => {
    setLoading(true);
    try {
      const res = await fetch('/api/auth/switch-role', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
      });
      if (res.ok) {
        const data = await res.json();
        setCurrentUser(data.user);
        setCurrentRole(data.user.role);
        addToast('success', `Switched Role to ${role.toUpperCase()}`, `Now browsing as ${data.user.name}`);

        // Update view accordingly
        if (role === 'patient') {
          setCurrentView('patient_dashboard');
        } else if (role === 'caretaker') {
          setCurrentView('caretaker_dashboard');
        } else if (role === 'admin') {
          setCurrentView('admin_dashboard');
        }

        await refreshData(true);
      } else {
        setLoading(false);
      }
    } catch (err) {
      setLoading(false);
      addToast('error', 'Failed to switch role');
    }
  };

  const updateCareRequirements = async (req: Partial<CareRequirement>) => {
    try {
      const res = await fetch('/api/patient/requirements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });
      if (res.ok) {
        const data = await res.json();
        setCareRequirements(data.requirements);
        addToast('success', 'Care requirements updated', 'Smart matching scores recalculated!');
        // Refresh caretakers to get updated match scores
        const careRes = await fetch('/api/caretakers');
        if (careRes.ok) {
          const cData = await careRes.json();
          setCaretakers(cData.caretakers);
        }
      }
    } catch (err) {
      addToast('error', 'Failed to update requirements');
    }
  };

  const bookAppointment = async (data: any) => {
    const res = await fetch('/api/appointments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to book appointment');
    const result = await res.json();
    setAppointments((prev) => [result.appointment, ...prev]);
    addToast('success', 'Appointment Booked!', 'Booking request sent to caretaker for confirmation.');
    return result.appointment;
  };

  const updateAppointmentStatus = async (id: string, status: string) => {
    try {
      const res = await fetch(`/api/appointments/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        const data = await res.json();
        setAppointments((prev) => prev.map((a) => (a.id === id ? data.appointment : a)));
        addToast('info', 'Status Updated', `Appointment marked as ${status}`);
      }
    } catch (err) {
      addToast('error', 'Failed to update status');
    }
  };

  const requestInstantCare = async (data: { careType?: string; notes?: string }) => {
    const res = await fetch('/api/instant-care', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Instant Care request failed');
    const result = await res.json();
    setAppointments((prev) => [result.appointment, ...prev]);
    addToast('success', 'Instant Care Dispatched! ⚡', `${result.assignedCaretaker.name} will arrive in ~${result.etaMinutes} minutes.`);
    await refreshData();
    return result;
  };

  const submitReview = async (data: { appointmentId: string; caretakerId: string; rating: number; comment: string; tags: string[] }) => {
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        addToast('success', 'Review Submitted', 'Thank you for helping families find trusted care!');
        setAppointments((prev) =>
          prev.map((a) => (a.id === data.appointmentId ? { ...a, hasReviewed: true } : a))
        );
        await refreshData();
      }
    } catch (err) {
      addToast('error', 'Failed to submit review');
    }
  };

  const markNotificationRead = async (id: string) => {
    try {
      await fetch(`/api/notifications/${id}/read`, { method: 'PATCH' });
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    } catch (err) {
      console.error(err);
    }
  };

  const markAllNotificationsRead = async () => {
    try {
      await fetch('/api/notifications/mark-all-read', { method: 'POST' });
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch (err) {
      console.error(err);
    }
  };

  const upgradePlan = async (planId: 'free' | 'premium' | 'family') => {
    try {
      const res = await fetch('/api/subscriptions/upgrade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planId }),
      });
      if (res.ok) {
        if (currentUser) {
          setCurrentUser({ ...currentUser, plan: planId });
        }
        addToast('success', 'Plan Upgraded Successfully! 🎉', `Welcome to CareX ${planId.toUpperCase()}`);
        await refreshData();
      }
    } catch (err) {
      addToast('error', 'Subscription failed');
    }
  };

  const verifyDocumentAI = async (payload: any) => {
    const res = await fetch('/api/ai/verify-document', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Document analysis failed');
    const result = await res.json();
    addToast('success', 'AI Analysis Complete', 'Extracted credentials queued for Admin Review.');
    await refreshData();
    return result;
  };

  const adminReviewCert = async (certId: string, action: 'verified' | 'rejected' | 'requires_resubmission', notes?: string) => {
    try {
      const res = await fetch(`/api/admin/verification/${certId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, notes }),
      });
      if (res.ok) {
        addToast('success', `Document ${action.toUpperCase()}`, `Caretaker verification status updated.`);
        await refreshData();
      }
    } catch (err) {
      addToast('error', 'Admin review action failed');
    }
  };

  const openBookingForCaretaker = (caretaker: Caretaker) => {
    if (!caretaker || !caretaker.id) return;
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
        caretakers,
        appointments,
        careRequirements,
        notifications,
        unreadNotifCount,
        loading,
        toasts,
        currentView,
        setCurrentView,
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
