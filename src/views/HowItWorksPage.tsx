import React from 'react';
import { useApp } from '../context/AppContext';
import {
  HeartHandshake,
  CheckCircle2,
  ShieldCheck,
  Zap,
  ArrowRight,
  FileCheck2,
  Lock,
  Star,
  Users,
} from 'lucide-react';

export const HowItWorksPage: React.FC = () => {
  const { setCurrentView } = useApp();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-16">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <span className="text-xs font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-200">
          Intelligent Matching Protocol
        </span>
        <h1 className="text-3xl sm:text-5xl font-black text-slate-950 tracking-tight">
          How CareX Pilot Delivers Safe Home Care
        </h1>
        <p className="text-sm sm:text-base text-slate-600">
          Our four-tier methodology connects vulnerable family members with accredited healthcare professionals.
        </p>
      </div>

      {/* 4 Steps Detailed Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl mx-auto">
        {[
          {
            num: '01',
            title: 'Create Your Family Care Profile',
            desc: 'Tell us who requires care—a parent, grandparent, recovering post-op patient, or child. Add vital details like mobility condition, medical history, language preference, and residence address.',
            highlight: 'Takes less than 90 seconds',
          },
          {
            num: '02',
            title: 'Define Exact Care Requirements',
            desc: 'Whether you require 4-hour morning bedside aid, medication reminders, specialized Alzheimer’s memory stimulation, or 24/7 live-in nurse care, our structured assessment captures your daily routine.',
            highlight: 'Clinical & situational criteria',
          },
          {
            num: '03',
            title: 'Get Real-Time Smart Matches',
            desc: 'CareX Pilot computes a match percentage (e.g. 92%–96%) analyzing clinical training, public state nursing registrations, patient reviews, proximity radius, and confirmed real-time shift availability.',
            highlight: 'Cross-validated against 6 criteria',
          },
          {
            num: '04',
            title: 'Book and Relax with Live Coordination',
            desc: 'Confirm the booking with secure Razorpay checkout. Track your caretaker’s arrival, monitor clinical session handovers, and submit verified feedback after every completed visit.',
            highlight: 'Full status visibility & invoice',
          },
        ].map((s, idx) => (
          <div
            key={idx}
            className="p-8 rounded-3xl bg-white border border-slate-200 shadow-sm flex flex-col justify-between space-y-4 hover:border-indigo-400 transition-colors"
          >
            <div>
              <span className="text-4xl font-black text-indigo-600">{s.num}</span>
              <h3 className="text-lg font-bold text-slate-900 mt-2">{s.title}</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mt-2">{s.desc}</p>
            </div>
            <span className="text-xs font-semibold text-indigo-800 bg-indigo-50 px-3 py-1 rounded-full w-fit border border-indigo-200/60">
              {s.highlight}
            </span>
          </div>
        ))}
      </div>

      {/* Trust & Dual Audit Section */}
      <div className="p-8 sm:p-12 rounded-3xl bg-slate-950 text-white max-w-5xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-8 h-8 text-indigo-400" />
          <div>
            <h3 className="text-xl font-bold">Dual-Tier Verification Guarantee</h3>
            <p className="text-xs text-slate-400">Why CareX Pilot leads healthcare trust</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs text-slate-300">
          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5">
            <h4 className="font-bold text-white text-sm">1. AI Document Parsing</h4>
            <p>
              Gemini AI models automatically extract state registration numbers, institution signatures, issue dates, and holographic seals from uploaded diplomas and nursing board credentials.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5">
            <h4 className="font-bold text-white text-sm">2. Human Medical Administrator Sign-Off</h4>
            <p>
              AI assists extraction, but final authority resides with Dr. Alok Mehta and our clinical governance board. Only after manual verification against state registries is the green <strong>✓ VERIFIED</strong> badge issued.
            </p>
          </div>
        </div>

        <div className="pt-4 text-center">
          <button
            onClick={() => setCurrentView('find_care')}
            className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md transition-colors"
          >
            Find a Verified Caretaker Today
          </button>
        </div>
      </div>
    </div>
  );
};
