import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  Zap,
  X,
  Clock,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  ArrowRight,
  UserCheck,
} from 'lucide-react';

export const InstantCareModal: React.FC = () => {
  const { isInstantCareOpen, setIsInstantCareOpen, requestInstantCare, careRequirements, setCurrentView } = useApp();

  const [step, setStep] = useState<number>(1);
  const [urgentNeedTime, setUrgentNeedTime] = useState<string>('Within 60 Minutes');
  const [careType, setCareType] = useState<string>(careRequirements.careType || 'Elderly Assistance');
  const [notes, setNotes] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [assignedResult, setAssignedResult] = useState<any>(null);

  if (!isInstantCareOpen) return null;

  const handleClose = () => {
    setIsInstantCareOpen(false);
    setStep(1);
    setAssignedResult(null);
  };

  const handleDispatch = async () => {
    setLoading(true);
    try {
      // Simulate real-time priority matching algorithm
      await new Promise((r) => setTimeout(r, 1200));

      const result = await requestInstantCare({
        careType,
        notes: notes || `Instant Care required for ${careRequirements.patientName} (${urgentNeedTime})`,
      });

      setAssignedResult(result);
      setStep(3); // Result / Confirmation
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-amber-300 overflow-hidden animate-in fade-in zoom-in-95">
        {/* Top Header with Golden Amber Glow */}
        <div className="bg-gradient-to-r from-amber-600 via-amber-700 to-slate-950 text-white p-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center text-amber-200">
              <Zap className="w-5 h-5 fill-amber-300 text-amber-300" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="font-extrabold text-base tracking-tight text-white">Instant Care</h3>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-amber-400 text-slate-950">
                  Priority ₹99
                </span>
              </div>
              <p className="text-xs text-amber-200">Caregiver dispatched within 60 minutes</p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-1.5 text-amber-200 hover:text-white rounded-lg hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Indicator */}
        <div className="bg-amber-50/50 px-6 py-2.5 border-b border-amber-200/60 text-xs font-semibold text-amber-900 flex justify-between items-center">
          <span>1. Requirements</span>
          <span>→</span>
          <span>2. Priority Checkout</span>
          <span>→</span>
          <span className={step === 3 ? 'font-bold text-amber-800' : 'text-slate-400'}>3. Caretaker Dispatched</span>
        </div>

        <div className="p-6">
          {/* Step 1: Confirm Quick Details */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <p>
                  <strong>Priority Dispatch:</strong> We bypass typical scheduling queues and immediately alert the nearest verified on-duty nurses and caregivers in your neighborhood.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Select Care Urgency
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {['Within 60 Minutes', 'Within 2 Hours', 'Later Today (Evening)', 'Night Shift (Urgent)'].map((u) => (
                    <button
                      key={u}
                      onClick={() => setUrgentNeedTime(u)}
                      className={`p-2.5 rounded-xl border text-xs font-medium text-left transition-all ${
                        urgentNeedTime === u
                          ? 'bg-amber-100/70 border-amber-500 text-amber-950 font-bold'
                          : 'bg-white border-slate-200 text-slate-700'
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Type of Immediate Care Required
                </label>
                <select
                  value={careType}
                  onChange={(e) => setCareType(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500 bg-white"
                >
                  <option value="Elderly Assistance">Elderly Assistance & Bedside Care</option>
                  <option value="Post-Operative Wound Care">Post-Operative Wound Care & Vitals</option>
                  <option value="Dementia Attendant">Dementia Attendant & Calming Support</option>
                  <option value="Emergency Mobility & Fall Assistance">Emergency Mobility & Fall Assistance</option>
                  <option value="Critical Catheter/Vitals Support">Critical Catheter / Oxygen Support</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Patient Situation Note
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  placeholder="e.g. Patient feels dizzy and needs bedside support while family is out; help with medication and BP monitor..."
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500 bg-white"
                />
              </div>

              <div className="pt-2">
                <button
                  onClick={() => setStep(2)}
                  className="w-full py-3 text-xs font-bold rounded-xl bg-amber-600 hover:bg-amber-700 text-white flex items-center justify-center gap-1.5 shadow-sm transition-colors"
                >
                  Proceed to Priority Dispatch (₹99 Fee)
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Step 2: Instant Care Pricing & Razorpay simulation */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs">
                <h5 className="font-bold text-slate-900 uppercase tracking-wider">
                  Instant Care Billing Breakdown
                </h5>
                <div className="flex justify-between text-slate-600">
                  <span>Priority Instant Care Matching Fee</span>
                  <span className="font-bold text-amber-700">₹99</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Initial 3-Hour Caregiver Shift</span>
                  <span>₹1,050</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>GST (18%)</span>
                  <span>₹206.82</span>
                </div>
                <div className="border-t border-slate-200 pt-2 flex justify-between font-black text-sm text-slate-900">
                  <span>Total Amount</span>
                  <span className="text-indigo-700">₹1,355.82</span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>100% Refund guarantee if a verified caretaker is not accepted within 20 mins.</span>
              </div>

              <div className="pt-2 flex items-center gap-3">
                <button
                  onClick={() => setStep(1)}
                  className="px-4 py-2.5 text-xs font-semibold rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
                >
                  Back
                </button>
                <button
                  onClick={handleDispatch}
                  disabled={loading}
                  className="flex-1 py-3 text-xs font-bold rounded-xl bg-slate-950 hover:bg-slate-900 text-white flex items-center justify-center gap-2 shadow-sm disabled:opacity-50 transition-colors"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 text-amber-400 animate-spin" />
                      Locating Nearest Verified Caregiver...
                    </>
                  ) : (
                    <>
                      <Zap className="w-4 h-4 text-amber-400" />
                      Pay & Dispatch Caregiver Now
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Confirmation */}
          {step === 3 && assignedResult && (
            <div className="text-center py-4 space-y-4">
              <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <div>
                <h4 className="text-base font-bold text-slate-900">Priority Caretaker Assigned!</h4>
                <p className="text-xs text-slate-500 mt-1">
                  Estimated arrival time at your Indiranagar residence in ~{assignedResult.etaMinutes} minutes.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-left text-xs flex items-center gap-3 max-w-sm mx-auto">
                <img
                  src={assignedResult?.assignedCaretaker?.avatar || 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=400&q=80'}
                  alt={assignedResult?.assignedCaretaker?.name || 'Assigned Caretaker'}
                  className="w-12 h-12 rounded-xl object-cover ring-2 ring-emerald-500/40"
                />
                <div>
                  <div className="flex items-center gap-1.5">
                    <p className="font-bold text-slate-900">{assignedResult?.assignedCaretaker?.name}</p>
                    <span className="text-[10px] text-emerald-700 font-bold bg-emerald-100 px-1.5 py-0.5 rounded">
                      VERIFIED
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">{assignedResult?.assignedCaretaker?.title}</p>
                  <p className="text-[11px] text-indigo-700 font-semibold mt-0.5">
                    {assignedResult?.assignedCaretaker?.phone} · In Transit
                  </p>
                </div>
              </div>

              <div className="pt-2">
                <button
                  onClick={() => {
                    handleClose();
                    setCurrentView('patient_dashboard');
                  }}
                  className="px-6 py-2.5 text-xs font-semibold rounded-xl bg-slate-900 text-white hover:bg-slate-800 transition-colors"
                >
                  Track Live in Dashboard
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
