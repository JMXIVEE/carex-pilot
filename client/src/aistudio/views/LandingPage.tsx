import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Caretaker } from '../types';
import { INITIAL_CARETAKERS } from '../data/initialData';
import {
  ShieldCheck,
  Star,
  CheckCircle2,
  Zap,
  ArrowRight,
  Clock,
  Heart,
  Users,
  Search,
  Sparkles,
  MapPin,
  Calendar,
  Award,
  ChevronRight,
  FileCheck2,
} from 'lucide-react';

export const LandingPage: React.FC = () => {
  const {
    caretakers,
    setCurrentView,
    setIsInstantCareOpen,
    openBookingForCaretaker,
    setSelectedCaretakerProfile,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCareType, setSelectedCareType] = useState('All');

  const topCaretaker = caretakers[0] || INITIAL_CARETAKERS[0];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentView('find_care');
  };

  return (
    <div className="space-y-24 pb-20 overflow-hidden">
      {/* Hero Section */}
      <section className="relative pt-12 sm:pt-20 lg:pt-24 pb-12 overflow-hidden bg-gradient-to-b from-indigo-50/80 via-white to-[var(--cx-page-bg)]">
        {/* Subtle decorative background glow */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-indigo-200/20 blur-[120px] rounded-full pointer-events-none -z-10" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            {/* Left Content */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              {/* Badge */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 border border-indigo-200/80 text-indigo-800 text-xs font-bold tracking-wide shadow-2xs">
                <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></span>
                <span>SMART CARE • TRUSTED CARE • BETTER CONNECTION</span>
              </div>

              {/* Large Headline */}
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-slate-950 tracking-tight leading-[1.1]">
                Find the Right Care, <br />
                <span className="bg-gradient-to-r from-indigo-800 via-indigo-600 to-indigo-400 bg-clip-text text-transparent">
                  Right When You Need It.
                </span>
              </h1>

              {/* Supporting Text */}
              <p className="text-base sm:text-lg text-slate-600 max-w-xl mx-auto lg:mx-0 leading-relaxed font-normal">
                CareX Pilot connects patients, families, and certified caregivers through intelligent 92%+ matching, secure booking, and AI-assisted verified credentials.
              </p>

              {/* CTA Buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 pt-2">
                <button
                  onClick={() => setCurrentView('find_care')}
                  className="w-full sm:w-auto px-7 py-3.5 text-sm font-bold rounded-xl text-white bg-slate-900 hover:bg-slate-800 shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 group"
                >
                  <span>Find a Caretaker</span>
                  <ArrowRight className="w-4 h-4 text-indigo-400 group-hover:translate-x-1 transition-transform" />
                </button>

                <button
                  onClick={() => setCurrentView('for_caretakers')}
                  className="w-full sm:w-auto px-7 py-3.5 text-sm font-bold rounded-xl text-slate-800 bg-white hover:bg-slate-50 border border-slate-200 shadow-2xs transition-all"
                >
                  Become a Caretaker
                </button>
              </div>

              {/* Quick Search Widget */}
              <div className="pt-4 max-w-2xl mx-auto lg:mx-0">
                <form
                  onSubmit={handleSearchSubmit}
                  className="p-2 sm:p-2.5 rounded-2xl bg-white border border-slate-200/90 shadow-lg flex flex-col sm:flex-row gap-2"
                >
                  <div className="flex-1 flex items-center gap-2 px-3 py-2 bg-slate-50 rounded-xl">
                    <Search className="w-4 h-4 text-indigo-600 shrink-0" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="What kind of care do you need? (e.g. Elderly, Nurse, Physio)"
                      className="w-full text-xs sm:text-sm bg-transparent border-none focus:outline-none text-slate-800 placeholder:text-slate-400"
                    />
                  </div>

                  <div className="flex items-center gap-2 px-3 py-2 bg-slate-50 rounded-xl sm:w-44">
                    <MapPin className="w-4 h-4 text-indigo-600 shrink-0" />
                    <span className="text-xs sm:text-sm font-semibold text-slate-700 truncate">
                      Bangalore Urban
                    </span>
                  </div>

                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold shadow-xs transition-colors shrink-0"
                  >
                    Search
                  </button>
                </form>
              </div>

              {/* Quick trust metrics */}
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-6 pt-2 text-xs text-slate-500">
                <span className="flex items-center gap-1.5 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-indigo-600" />
                  100% Background Checked
                </span>
                <span className="flex items-center gap-1.5 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-indigo-600" />
                  AI Credential Verification
                </span>
                <span className="flex items-center gap-1.5 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-indigo-600" />
                  Zero Platform Hidden Fees
                </span>
              </div>
            </div>

            {/* Right Hero Visual: Stylish Live Dashboard Preview */}
            <div className="lg:col-span-5 relative">
              <div className="relative mx-auto max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-slate-200/80">
                {/* Floating pill 92% Match */}
                <div className="absolute -top-3 -right-3 bg-slate-900 text-white px-3.5 py-1.5 rounded-full shadow-lg border border-indigo-500/40 flex items-center gap-1.5 text-xs font-bold animate-pulse">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                  <span>92% Match</span>
                </div>

                {/* Floating badge Available Today */}
                <div className="absolute -bottom-3 -left-3 bg-emerald-50 text-emerald-800 px-3.5 py-1.5 rounded-full shadow-md border border-emerald-300 flex items-center gap-1.5 text-xs font-bold">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                  <span>Available Today</span>
                </div>

                {/* Caretaker Hero Card Preview */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <img
                          src={topCaretaker?.avatar || 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=400&q=80'}
                          alt={topCaretaker?.name || 'Verified Caretaker'}
                          className="w-14 h-14 rounded-2xl object-cover ring-2 ring-indigo-500/30"
                        />
                        <span className="absolute -bottom-1 -right-1 bg-emerald-500 w-4 h-4 rounded-full border-2 border-white flex items-center justify-center text-[9px] text-white">
                          ✓
                        </span>
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h4 className="font-extrabold text-sm text-slate-950">{topCaretaker?.name || 'Sarah Johnson, RN'}</h4>
                        </div>
                        <p className="text-xs text-slate-500">{topCaretaker?.title || 'Senior Registered Geriatric Nurse'}</p>
                        <div className="flex items-center gap-1 text-xs text-amber-500 mt-0.5">
                          <Star className="w-3.5 h-3.5 fill-amber-500" />
                          <span className="font-bold text-slate-800">{topCaretaker?.rating || 4.9}</span>
                          <span className="text-slate-400">({topCaretaker?.reviewCount || 48} reviews)</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Criteria matching tags */}
                  <div>
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
                      Matched Capabilities
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {['Elderly Care', 'Mobility Assistance', 'Medication Support', 'Dementia Care'].map((tag, i) => (
                        <span
                          key={i}
                          className="text-[11px] px-2.5 py-1 rounded-md bg-indigo-50 text-indigo-800 font-semibold border border-indigo-200/50"
                        >
                          ✓ {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Statistics metrics mini-row */}
                  <div className="grid grid-cols-3 gap-2 py-2 px-3 rounded-xl bg-slate-50 border border-slate-200/80 text-center">
                    <div>
                      <span className="block text-xs font-black text-slate-900">8 Years</span>
                      <span className="text-[10px] text-slate-500">Experience</span>
                    </div>
                    <div>
                      <span className="block text-xs font-black text-indigo-700">142</span>
                      <span className="text-[10px] text-slate-500">Jobs Done</span>
                    </div>
                    <div>
                      <span className="block text-xs font-black text-slate-900">₹350/hr</span>
                      <span className="text-[10px] text-slate-500">Rate</span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      onClick={() => setSelectedCaretakerProfile(topCaretaker)}
                      className="py-2.5 px-3 rounded-xl text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 text-center"
                    >
                      View Profile
                    </button>
                    <button
                      onClick={() => openBookingForCaretaker(topCaretaker)}
                      className="py-2.5 px-3 rounded-xl text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 text-center shadow-xs"
                    >
                      Request Care
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-14 space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-200">
            Simple 4-Step Process
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-950 tracking-tight">
            How CareX Pilot Works
          </h2>
          <p className="text-sm sm:text-base text-slate-600">
            A frictionless, reliable path to securing qualified, compassionate home care.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              step: '01',
              title: 'Create Profile',
              desc: 'Sign up in under 60 seconds. Set up your family or patient preferences and emergency contacts.',
            },
            {
              step: '02',
              title: 'Tell Us Your Care Needs',
              desc: 'Select elderly, post-surgery, dementia, or mobility requirements along with schedule and location.',
            },
            {
              step: '03',
              title: 'Get Smart Matches',
              desc: 'Our intelligent matching algorithm evaluates 6 clinical criteria to score certified caretakers.',
            },
            {
              step: '04',
              title: 'Book Your Care',
              desc: 'Choose date and shift windows, pay securely via Razorpay, and track appointments in real time.',
            },
          ].map((item, idx) => (
            <div
              key={idx}
              className="relative p-6 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:shadow-md hover:border-indigo-300 transition-all group"
            >
              <span className="text-3xl font-black text-slate-200 group-hover:text-indigo-600 transition-colors">
                {item.step}
              </span>
              <h3 className="text-base font-bold text-slate-950 mt-3 mb-2">{item.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* SMART MATCHING SECTION (Split Screen) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="p-8 sm:p-12 rounded-3xl cx-dark-gradient text-white border border-indigo-900/50 shadow-2xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Left Criteria */}
            <div className="lg:col-span-6 space-y-6">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-400 bg-indigo-950/80 px-3 py-1 rounded-full border border-indigo-500/40">
                Proprietary Matching Engine
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                Care That Matches <br />
                Your Needs.
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Rather than browsing arbitrary directories, CareX Pilot cross-validates 6 distinct clinical and situational variables to ensure a safe, compatible match for your loved one.
              </p>

              <div className="grid grid-cols-2 gap-3.5 pt-2">
                {[
                  'Skills & Clinical Training',
                  'Verified Years Experience',
                  'Real-Time Availability',
                  'Precise Travel Distance',
                  'Specific Care Requirements',
                  'Government Qualifications',
                ].map((criteria, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs font-medium text-slate-200">
                    <span className="w-5 h-5 rounded-md bg-indigo-500/20 text-indigo-300 flex items-center justify-center font-bold text-xs shrink-0">
                      ✓
                    </span>
                    <span>{criteria}</span>
                  </div>
                ))}
              </div>

              <div className="pt-2">
                <button
                  onClick={() => setCurrentView('find_care')}
                  className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md transition-colors inline-flex items-center gap-2"
                >
                  Explore Matched Caretakers
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Right Caretaker Profile Cards */}
            <div className="lg:col-span-6 space-y-4">
              {caretakers.slice(0, 2).map((c) => (
                <div
                  key={c.id}
                  className="p-5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10 text-white space-y-3 hover:border-indigo-400/50 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <img
                        src={c?.avatar || 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=400&q=80'}
                        alt={c?.name || 'Caretaker'}
                        className="w-12 h-12 rounded-xl object-cover ring-2 ring-white/20"
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-sm text-white">{c.name}</h4>
                          {c.verified && (
                            <span className="text-[10px] font-bold text-emerald-300 bg-emerald-950 px-1.5 py-0.5 rounded border border-emerald-500/40">
                              ✓ VERIFIED
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-indigo-200">{c.title}</p>
                      </div>
                    </div>

                    <span className="text-xs font-black text-indigo-300 bg-indigo-900/50 px-2.5 py-1 rounded-full border border-indigo-500/30">
                      {c.matchScore || 92}% Match
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {c.skills.slice(0, 3).map((s, idx) => (
                      <span
                        key={idx}
                        className="text-[11px] px-2 py-0.5 rounded bg-white/10 text-slate-200 border border-white/10"
                      >
                        {s}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs">
                    <div className="flex items-center gap-3 text-slate-300">
                      <span className="flex items-center gap-1 text-amber-400 font-bold">
                        <Star className="w-3.5 h-3.5 fill-amber-400" />
                        {c.rating}
                      </span>
                      <span>·</span>
                      <span>{c.experienceYears} Years Exp</span>
                      <span>·</span>
                      <span className="text-emerald-400 font-semibold">{c.availability}</span>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => setSelectedCaretakerProfile(c)}
                        className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold"
                      >
                        View Profile
                      </button>
                      <button
                        onClick={() => openBookingForCaretaker(c)}
                        className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold"
                      >
                        Request Care
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* INSTANT CARE HIGHLIGHT BANNER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative p-8 sm:p-12 rounded-3xl bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 text-white overflow-hidden shadow-xl">
          <div className="absolute right-0 top-0 bottom-0 w-1/3 opacity-10 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-white via-transparent to-transparent pointer-events-none" />

          <div className="relative z-10 max-w-2xl space-y-4">
            <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider bg-slate-950 text-amber-300 px-3 py-1 rounded-full">
              <Zap className="w-3.5 h-3.5 fill-amber-300" />
              PRIORITY DISPATCH
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
              Need Care Sooner?
            </h2>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-extrabold text-slate-950">Instant Care</span>
              <span className="text-lg font-bold text-amber-100">· ₹99 / request</span>
            </div>
            <p className="text-sm text-amber-100 leading-relaxed max-w-lg">
              Immediate triage matching for sudden needs, caregiver absences, or post-discharge transit. We dispatch verified on-duty caretakers within 60 minutes with dedicated priority support.
            </p>

            <div className="pt-2 flex flex-wrap gap-4 items-center">
              <button
                onClick={() => setIsInstantCareOpen(true)}
                className="px-6 py-3 rounded-xl bg-slate-950 hover:bg-slate-900 text-white font-bold text-xs shadow-md transition-all flex items-center gap-2"
              >
                <Zap className="w-4 h-4 text-amber-400" />
                Get Instant Care
              </button>
              <span className="text-xs text-amber-100 font-medium">
                ✓ 25 min avg. transit time in Bangalore
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* AI DOCUMENT VERIFICATION TEASER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="p-8 sm:p-10 rounded-2xl bg-white border border-slate-200/90 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-700 flex items-center justify-center shrink-0">
              <FileCheck2 className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-slate-950 text-lg">
                  AI Document Verification + Medical Board Review
                </h3>
                <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">
                  Dual-Audit
                </span>
              </div>
              <p className="text-xs text-slate-600 max-w-xl mt-1">
                Every caretaker's credentials (degrees, nursing council registrations, BLS cards) are parsed by Gemini AI and finalized by certified healthcare administrators before receiving the Verified badge.
              </p>
            </div>
          </div>

          <button
            onClick={() => setCurrentView('for_caretakers')}
            className="px-5 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-800 hover:bg-slate-50 transition-colors shrink-0"
          >
            Learn About Verification
          </button>
        </div>
      </section>

      {/* SUBSCRIPTION PLANS TEASER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-200">
            Care Plans
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-950 tracking-tight">
            Transparent, Predictable Pricing
          </h2>
          <p className="text-sm text-slate-600">
            Choose standard ad-hoc bookings or upgrade to priority matching with zero platform fees.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {/* Free */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
            <div className="space-y-4">
              <div>
                <h3 className="font-bold text-slate-900 text-base">FREE</h3>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-3xl font-black text-slate-950">₹0</span>
                  <span className="text-xs text-slate-400">/ forever</span>
                </div>
                <p className="text-xs text-slate-500 mt-1">Essential access for occasional search</p>
              </div>
              <ul className="space-y-2.5 text-xs text-slate-600 pt-2 border-t border-slate-100">
                <li>✓ Basic caretaker search</li>
                <li>✓ Profile viewing & credentials</li>
                <li>✓ Standard booking flow</li>
                <li>✓ Email confirmations</li>
              </ul>
            </div>
            <button
              onClick={() => setCurrentView('find_care')}
              className="mt-6 w-full py-2.5 text-xs font-bold rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-800"
            >
              Get Started Free
            </button>
          </div>

          {/* Premium (Highlighted) */}
          <div className="relative p-6 rounded-2xl bg-slate-950 text-white border-2 border-indigo-500 shadow-xl flex flex-col justify-between">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-indigo-500 text-white px-3 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider">
              MOST POPULAR
            </div>
            <div className="space-y-4">
              <div>
                <h3 className="font-bold text-white text-base">PREMIUM</h3>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-3xl font-black text-white">₹199</span>
                  <span className="text-xs text-slate-400">/ month</span>
                </div>
                <p className="text-xs text-indigo-200 mt-1">Recommended for regular elder care</p>
              </div>
              <ul className="space-y-2.5 text-xs text-slate-300 pt-2 border-t border-slate-800">
                <li>✓ Priority matching (92%+ accuracy)</li>
                <li>✓ Unlimited caretaker searches</li>
                <li>✓ Faster booking confirmation</li>
                <li>✓ Full 24/7 CARE X PILOT AI access</li>
                <li>✓ Direct caretaker phone contact</li>
              </ul>
            </div>
            <button
              onClick={() => setCurrentView('plans')}
              className="mt-6 w-full py-2.5 text-xs font-bold rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm"
            >
              Upgrade to Premium
            </button>
          </div>

          {/* Family Care */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
            <div className="space-y-4">
              <div>
                <h3 className="font-bold text-slate-900 text-base">FAMILY CARE</h3>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-3xl font-black text-slate-950">₹499</span>
                  <span className="text-xs text-slate-400">/ month</span>
                </div>
                <p className="text-xs text-slate-500 mt-1">Multi-patient family coverage</p>
              </div>
              <ul className="space-y-2.5 text-xs text-slate-600 pt-2 border-t border-slate-100">
                <li>✓ Multiple patient profiles (up to 5)</li>
                <li>✓ Dedicated Care Concierge</li>
                <li>✓ Priority instant care response</li>
                <li>✓ Shift handover notes & logs</li>
                <li>✓ Enhanced 24/7 support line</li>
              </ul>
            </div>
            <button
              onClick={() => setCurrentView('plans')}
              className="mt-6 w-full py-2.5 text-xs font-bold rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-800"
            >
              Choose Family Care
            </button>
          </div>
        </div>
      </section>

      {/* FINAL CALL TO ACTION */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
        <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-950 tracking-tight">
          Ready to Connect with Trusted Care?
        </h2>
        <p className="text-sm sm:text-base text-slate-600 max-w-xl mx-auto">
          Start your care search now or talk to CARE X PILOT AI to discover qualified nurses and attendants near your neighborhood.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            onClick={() => setCurrentView('find_care')}
            className="px-6 py-3 text-xs font-bold rounded-xl bg-slate-900 hover:bg-slate-800 text-white shadow-md transition-colors"
          >
            Browse Verified Caretakers
          </button>
          <button
            onClick={() => setCurrentView('patient_dashboard')}
            className="px-6 py-3 text-xs font-bold rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 transition-colors"
          >
            Open Family Dashboard
          </button>
        </div>
      </section>
    </div>
  );
};
