import React from 'react';
import { useApp } from '../context/AppContext';
import { HeartHandshake, ShieldCheck, PhoneCall, Mail, MapPin, AlertCircle } from 'lucide-react';

export const Footer: React.FC = () => {
  const { setCurrentView } = useApp();

  return (
    <footer className="bg-slate-950 text-slate-400 pt-16 pb-12 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Medical disclaimer banner */}
        <div className="mb-12 p-4 rounded-xl bg-slate-900/90 border border-slate-800 text-xs text-slate-300 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong className="text-white">Emergency Medical Notice:</strong> CareX Pilot is a caregiving coordination and smart matching platform. We connect patients and families with verified independent healthcare attendants, certified nurses, and companions. CareX Pilot is not a hospital and does not provide emergency life-support or acute critical triage. In case of life-threatening emergencies, immediately call national emergency services (112 / 108).
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 pb-12 border-b border-slate-800/80">
          {/* Brand Info */}
          <div className="lg:col-span-2 space-y-4">
            <div className="inline-flex items-center bg-white px-3.5 py-2 rounded-xl shadow-sm">
              <img
                src="/assets/aistudio/CarexPilot__Caring_Connections_in_Motion_b72ae859.png"
                alt="CareX Pilot — Care, Connect, Live Better"
                className="h-10 w-auto object-contain"
              />
            </div>
            <p className="text-sm text-slate-400 max-w-sm leading-relaxed">
              Smart caregiving platform connecting patients, families, and certified caregivers with intelligent 92%+ matching, secure booking, and AI-assisted verified credentials.
            </p>
            <div className="flex items-center gap-3 pt-2 text-xs text-slate-300">
              <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-900 border border-slate-800">
                <ShieldCheck className="w-4 h-4 text-indigo-400" />
                100% Verified Caretakers
              </span>
              <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-900 border border-slate-800">
                <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                Razorpay Secure
              </span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-white text-xs font-semibold uppercase tracking-wider mb-4">Platform</h4>
            <ul className="space-y-2 text-sm">
              <li>
                <button onClick={() => setCurrentView('find_care')} className="hover:text-white transition-colors">
                  Find Caretakers
                </button>
              </li>
              <li>
                <button onClick={() => setCurrentView('how_it_works')} className="hover:text-white transition-colors">
                  How It Works
                </button>
              </li>
              <li>
                <button onClick={() => setCurrentView('plans')} className="hover:text-white transition-colors">
                  Subscription Plans
                </button>
              </li>
              <li>
                <button onClick={() => setCurrentView('for_caretakers')} className="hover:text-white transition-colors">
                  Join as Caretaker
                </button>
              </li>
              <li>
                <button onClick={() => setCurrentView('patient_dashboard')} className="hover:text-white transition-colors">
                  Family Dashboard
                </button>
              </li>
            </ul>
          </div>

          {/* Care Categories */}
          <div>
            <h4 className="text-white text-xs font-semibold uppercase tracking-wider mb-4">Care Specializations</h4>
            <ul className="space-y-2 text-sm">
              <li className="hover:text-white cursor-pointer" onClick={() => setCurrentView('find_care')}>Geriatric & Elderly Care</li>
              <li className="hover:text-white cursor-pointer" onClick={() => setCurrentView('find_care')}>Dementia & Alzheimer's</li>
              <li className="hover:text-white cursor-pointer" onClick={() => setCurrentView('find_care')}>Post-Surgery Rehabilitation</li>
              <li className="hover:text-white cursor-pointer" onClick={() => setCurrentView('find_care')}>Palliative & Hospice Support</li>
              <li className="hover:text-white cursor-pointer" onClick={() => setCurrentView('find_care')}>Night Attendant & Vitals</li>
            </ul>
          </div>

          {/* Contact & Support */}
          <div>
            <h4 className="text-white text-xs font-semibold uppercase tracking-wider mb-4">Contact CareX</h4>
            <ul className="space-y-2.5 text-sm">
              <li className="flex items-center gap-2">
                <PhoneCall className="w-4 h-4 text-indigo-400" />
                <span>+91 80 4910 8800</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-indigo-400" />
                <span>support@carexpilot.com</span>
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                <span>MG Road Care Operations Hub, Bengaluru, 560001</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <p>© {new Date().getFullYear()} CareX Pilot Technologies Inc. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <span className="hover:text-slate-400 cursor-pointer">Privacy Policy</span>
            <span className="hover:text-slate-400 cursor-pointer">Terms of Service</span>
            <span className="hover:text-slate-400 cursor-pointer">Security Standards</span>
            <span className="hover:text-slate-400 cursor-pointer">Clinical Governance</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
