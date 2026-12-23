import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  Check,
  Zap,
  ShieldCheck,
  Sparkles,
  HelpCircle,
  CreditCard,
  Lock,
} from 'lucide-react';

export const PlansPage: React.FC = () => {
  const { currentUser, upgradePlan, setIsInstantCareOpen } = useApp();
  const [upgradingId, setUpgradingId] = useState<string | null>(null);

  const plans = [
    {
      id: 'free' as const,
      name: 'FREE',
      price: '₹0',
      period: 'forever',
      description: 'Essential access for occasional care search and profile viewing.',
      features: [
        'Standard caretaker directory search',
        'Caretaker credentials & profile view',
        'Normal ad-hoc booking flow',
        'Email appointment confirmations',
        'Full 24/7 CARE X PILOT AI access included',
        'Direct Patient ↔ Caretaker live chat',
      ],
      buttonText: currentUser?.plan === 'free' ? 'Current Plan' : 'Select Free Plan',
      isCurrent: currentUser?.plan === 'free',
    },
    {
      id: 'premium' as const,
      name: 'PREMIUM',
      price: '₹199',
      period: 'per month',
      popular: true,
      description: 'Priority matching, instant nurse responses, and 24/7 CARE X PILOT AI access.',
      features: [
        'Priority matching (92%+ accuracy algorithm)',
        'Unlimited caretaker searches & radius filter',
        'Faster booking confirmations guaranteed',
        'Full 24/7 CARE X PILOT AI guidance access',
        'Direct caregiver phone & chat contact',
        'Zero platform convenience booking fees',
      ],
      buttonText: currentUser?.plan === 'premium' ? 'Current Active Plan' : 'Upgrade to Premium',
      isCurrent: currentUser?.plan === 'premium',
    },
    {
      id: 'family' as const,
      name: 'FAMILY CARE',
      price: '₹499',
      period: 'per month',
      description: 'Comprehensive coverage for families managing multiple dependents.',
      features: [
        'Multiple patient profiles (up to 5 family members)',
        'Dedicated Care Concierge healthcare manager',
        'Priority emergency & Instant Care dispatch queue',
        'Shift handover clinical logs & vitals tracking',
        'Shared family dashboard & WhatsApp notifications',
        'Enhanced 24/7 dedicated clinical triage support',
      ],
      buttonText: currentUser?.plan === 'family' ? 'Current Active Plan' : 'Choose Family Care',
      isCurrent: currentUser?.plan === 'family',
    },
  ];

  const handleSelectPlan = async (planId: 'free' | 'premium' | 'family') => {
    setUpgradingId(planId);
    try {
      await upgradePlan(planId);
    } finally {
      setUpgradingId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-16">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <span className="text-xs font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-200">
          CareX Membership Plans
        </span>
        <h1 className="text-3xl sm:text-5xl font-black text-slate-950 tracking-tight">
          Reliable Healthcare Coverage for Every Family
        </h1>
        <p className="text-sm sm:text-base text-slate-600">
          Transparent pricing with zero hidden fees. Upgrade or cancel anytime with one click.
        </p>
      </div>

      {/* Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch max-w-6xl mx-auto">
        {plans.map((p) => (
          <div
            key={p.id}
            className={`relative rounded-3xl p-7 flex flex-col justify-between transition-all ${
              p.popular
                ? 'bg-slate-950 text-white shadow-2xl border-2 border-indigo-500 scale-105 z-10'
                : 'bg-white text-slate-900 border border-slate-200 shadow-sm hover:border-slate-300'
            }`}
          >
            {p.popular && (
              <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-indigo-500 text-white px-4 py-0.5 rounded-full text-xs font-black uppercase tracking-wider shadow-sm">
                MOST POPULAR
              </div>
            )}

            <div className="space-y-6">
              <div>
                <h3 className="font-extrabold text-lg">{p.name}</h3>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-4xl font-black">{p.price}</span>
                  <span className={`text-xs ${p.popular ? 'text-slate-400' : 'text-slate-500'}`}>
                    /{p.period}
                  </span>
                </div>
                <p className={`text-xs mt-2 ${p.popular ? 'text-slate-300' : 'text-slate-500'}`}>
                  {p.description}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100/10 space-y-3">
                <span className="text-xs font-bold uppercase tracking-wider block">Features Included</span>
                <ul className="space-y-2.5 text-xs">
                  {p.features.map((feat, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <Check className={`w-4 h-4 shrink-0 mt-0.5 ${p.popular ? 'text-indigo-400' : 'text-indigo-600'}`} />
                      <span className={p.popular ? 'text-slate-200' : 'text-slate-700'}>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="pt-8">
              <button
                disabled={p.isCurrent || upgradingId === p.id}
                onClick={() => handleSelectPlan(p.id)}
                className={`w-full py-3 text-xs font-bold rounded-xl transition-all shadow-xs ${
                  p.isCurrent
                    ? 'bg-slate-200 text-slate-500 cursor-default'
                    : p.popular
                    ? 'bg-indigo-600 hover:bg-indigo-500 text-white'
                    : 'bg-slate-950 hover:bg-slate-900 text-white'
                }`}
              >
                {upgradingId === p.id ? 'Processing...' : p.buttonText}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Instant Care Add-On Banner */}
      <div className="max-w-4xl mx-auto p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-amber-500 via-amber-600 to-slate-900 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 shadow-xl">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 fill-amber-300 text-amber-300" />
            <span className="text-xs font-black uppercase tracking-wider text-amber-200">On-Demand Care</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-black">Need Urgent Care Today? Instant Care ₹99</h3>
          <p className="text-xs text-amber-100 max-w-xl">
            Available on any plan. Priority caretaker matching, faster booking request, and guaranteed caregiver dispatch within 60 minutes.
          </p>
        </div>

        <button
          onClick={() => setIsInstantCareOpen(true)}
          className="px-6 py-3 text-xs font-bold rounded-xl bg-slate-950 text-white hover:bg-slate-900 shadow-md shrink-0"
        >
          Request Instant Care
        </button>
      </div>

      {/* Security & Refund guarantee */}
      <div className="max-w-3xl mx-auto flex flex-col sm:flex-row items-center justify-around gap-4 text-center sm:text-left text-xs text-slate-500 pt-6">
        <span className="flex items-center gap-2">
          <Lock className="w-4 h-4 text-emerald-600" />
          Encrypted Razorpay Checkout
        </span>
        <span className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-indigo-600" />
          100% Satisfaction or Care Replacement
        </span>
        <span className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-indigo-600" />
          Cancel Membership Anytime
        </span>
      </div>
    </div>
  );
};
