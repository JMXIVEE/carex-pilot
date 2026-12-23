import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { AIAssistant } from './components/AIAssistant';
import { NotificationDrawer } from './components/NotificationDrawer';
import { BookingModal } from './components/BookingModal';
import { InstantCareModal } from './components/InstantCareModal';
import { CaretakerProfileModal } from './components/CaretakerProfileModal';

// Views
import { LandingPage } from './views/LandingPage';
import { FindCarePage } from './views/FindCarePage';
import { HowItWorksPage } from './views/HowItWorksPage';
import { ForCaretakersPage } from './views/ForCaretakersPage';
import { PlansPage } from './views/PlansPage';
import { PatientDashboard } from './views/PatientDashboard';
import { CaretakerDashboard } from './views/CaretakerDashboard';
import { AdminDashboard } from './views/AdminDashboard';
import { AuthPortal } from './views/AuthPortal';

import { X, CheckCircle2, AlertCircle, Info } from 'lucide-react';

const AppContent: React.FC = () => {
  const { currentView, toasts, removeToast } = useApp();

  const isAuthView = ['login', 'register', 'forgot_password', 'reset_password'].includes(currentView);

  const renderView = () => {
    switch (currentView) {
      case 'login':
        return <AuthPortal initialMode="login" />;
      case 'register':
        return <AuthPortal initialMode="register" />;
      case 'forgot_password':
        return <AuthPortal initialMode="forgot" />;
      case 'reset_password':
        return <AuthPortal initialMode="reset" />;
      case 'find_care':
        return <FindCarePage />;
      case 'how_it_works':
        return <HowItWorksPage />;
      case 'for_caretakers':
        return <ForCaretakersPage />;
      case 'plans':
        return <PlansPage />;
      case 'patient_dashboard':
        return <PatientDashboard />;
      case 'caretaker_dashboard':
        return <CaretakerDashboard />;
      case 'admin_dashboard':
        return <AdminDashboard />;
      case 'landing':
      default:
        return <LandingPage />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--cx-page-bg)] text-slate-900 font-sans selection:bg-indigo-600 selection:text-white transition-colors duration-200">
      {/* Toast Notifications */}
      <div
        aria-live="polite"
        className="fixed top-20 right-4 z-50 flex flex-col gap-2 max-w-sm pointer-events-none"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.type === 'error' ? 'alert' : 'status'}
            className={`pointer-events-auto p-3.5 rounded-xl border shadow-xl flex items-start gap-3 text-xs ${
              t.type === 'success'
                ? 'bg-emerald-950 text-white border-emerald-800'
                : t.type === 'error'
                ? 'bg-rose-950 text-white border-rose-800'
                : 'bg-slate-950 text-white border-slate-800'
            }`}
          >
            {t.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            ) : t.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            ) : (
              <Info className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
            )}

            <div className="flex-1 min-w-0">
              <h5 className="font-bold">{t.title}</h5>
              {t.message && <p className="opacity-80 mt-0.5">{t.message}</p>}
            </div>

            <button
              onClick={() => removeToast(t.id)}
              className="text-slate-400 hover:text-white p-0.5"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      <Navbar />

      <main className="flex-1">{renderView()}</main>

      {!isAuthView && <Footer />}

      {/* Global Modals & Drawers */}
      <BookingModal />
      <InstantCareModal />
      <CaretakerProfileModal />
      <NotificationDrawer />
      {!isAuthView && <AIAssistant />}
    </div>
  );
};

export default function AIStudioApp() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
