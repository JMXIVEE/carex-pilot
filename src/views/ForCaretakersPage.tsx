import React from 'react';
import { useApp } from '../context/AppContext';
import {
  Award,
  ShieldCheck,
  TrendingUp,
  Clock,
  CheckCircle2,
  FileCheck2,
  Sparkles,
  ArrowRight,
} from 'lucide-react';

export const ForCaretakersPage: React.FC = () => {
  const { setCurrentView, switchRole } = useApp();

  const handleJoinCaretaker = async () => {
    await switchRole('caretaker');
    setCurrentView('caretaker_dashboard');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-16">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <span className="text-xs font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-200">
          For Certified Caregivers & Nurses
        </span>
        <h1 className="text-3xl sm:text-5xl font-black text-slate-950 tracking-tight">
          Empowering Healthcare Professionals with Autonomy & Dignity
        </h1>
        <p className="text-sm sm:text-base text-slate-600">
          Join the premier caregiving platform. Set your own schedule, earn competitive hourly rates, and get verified through our AI credential engine.
        </p>
      </div>

      {/* 3 Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
        <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold">
            <TrendingUp className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-base text-slate-900">Competitive Daily Earnings</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Keep up to 90% of your service fee with direct electronic bank transfers. Earn between ₹300 and ₹600 per hour depending on qualifications.
          </p>
        </div>

        <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold">
            <Clock className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-base text-slate-900">Total Schedule Flexibility</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Toggle your availability in real time: Available Today, Available Tomorrow, Weekend Only, or Off-duty. Choose shifts that fit your personal life.
          </p>
        </div>

        <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-base text-slate-900">Verified Badge Distinction</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Stand out to high-paying families. Our AI Document Verification validates your nursing board registrations and certificates swiftly.
          </p>
        </div>
      </div>

      {/* Interactive Verification Walkthrough CTA */}
      <div className="p-8 sm:p-12 rounded-3xl bg-slate-950 text-white max-w-4xl mx-auto text-center space-y-6 shadow-2xl">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-900/60 text-indigo-300 text-xs font-bold border border-indigo-500/40">
          <FileCheck2 className="w-4 h-4" />
          <span>Interactive Caretaker Portal Ready</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
          Experience the Caretaker Dashboard & AI Verification
        </h2>
        <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto leading-relaxed">
          Switch to the Caretaker Persona (Sarah Johnson, RN) to view appointment requests, manage shift availability, and test the Gemini AI document verification workflow.
        </p>

        <button
          onClick={handleJoinCaretaker}
          className="px-7 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs shadow-md transition-colors inline-flex items-center gap-2"
        >
          Open Caretaker Portal & Verification
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
