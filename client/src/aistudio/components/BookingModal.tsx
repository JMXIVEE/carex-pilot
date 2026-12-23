import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Caretaker } from '../types';
import { getOffsetDateISO, formatMonthDay, formatWeekdayShort } from '../utils/dateUtils';
import {
  X,
  Calendar,
  Clock,
  ShieldCheck,
  CheckCircle2,
  CreditCard,
  User,
  ArrowRight,
  ArrowLeft,
  Star,
  MapPin,
  Lock,
  Sparkles,
} from 'lucide-react';

export const BookingModal: React.FC = () => {
  const {
    selectedCaretakerForBooking,
    setSelectedCaretakerForBooking,
    bookAppointment,
    careRequirements,
    setCurrentView,
  } = useApp();

  const [step, setStep] = useState<number>(1);
  const [selectedDate, setSelectedDate] = useState<string>(() => getOffsetDateISO(0));
  const [selectedSlot, setSelectedSlot] = useState<string>('09:00 AM - 01:00 PM');
  const [durationHours, setDurationHours] = useState<number>(4);
  const [customNotes, setCustomNotes] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'card' | 'netbanking'>('upi');
  const [upiId, setUpiId] = useState<string>('patient@okhdfcbank');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [confirmedApt, setConfirmedApt] = useState<any>(null);

  if (!selectedCaretakerForBooking || !selectedCaretakerForBooking.id) return null;

  const caretaker: Caretaker = selectedCaretakerForBooking;
  const baseRate = caretaker.hourlyRate || 350;
  const serviceAmount = baseRate * durationHours;
  const gstAmount = Math.round(serviceAmount * 0.18);
  const totalAmount = serviceAmount + gstAmount;

  const handleNextStep = () => {
    if (step < 4) setStep(step + 1);
  };

  const handlePrevStep = () => {
    if (step > 1) setStep(step - 1);
  };

  const handleConfirmAndPay = async () => {
    setIsProcessing(true);
    try {
      // Simulate Razorpay checkout delay
      await new Promise((resolve) => setTimeout(resolve, 1000));

      const apt = await bookAppointment({
        caretakerId: caretaker.id,
        date: selectedDate,
        time: selectedSlot,
        durationHours,
        careType: careRequirements.careType || 'Elderly Assistance',
        notes: customNotes || careRequirements.specialInstructions,
        amount: totalAmount,
      });

      setConfirmedApt(apt);
      setStep(5); // Confirmed step
    } catch (err) {
      console.error(err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleClose = () => {
    setSelectedCaretakerForBooking(null);
    setStep(1);
    setConfirmedApt(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-8 animate-in fade-in zoom-in-95">
        {/* Modal Top Bar */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold tracking-wider uppercase text-indigo-400">
              CareX Booking Experience
            </span>
            <h3 className="font-bold text-base text-white">Book Certified Caretaker</h3>
          </div>
          <button
            onClick={handleClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 5-Step Progress Bar */}
        <div className="bg-slate-50 px-6 py-3 border-b border-slate-200">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span className={step >= 1 ? 'text-indigo-700 font-bold' : ''}>1. Caretaker</span>
            <span>→</span>
            <span className={step >= 2 ? 'text-indigo-700 font-bold' : ''}>2. Schedule</span>
            <span>→</span>
            <span className={step >= 3 ? 'text-indigo-700 font-bold' : ''}>3. Requirements</span>
            <span>→</span>
            <span className={step >= 4 ? 'text-indigo-700 font-bold' : ''}>4. Payment</span>
            <span>→</span>
            <span className={step === 5 ? 'text-emerald-600 font-bold' : ''}>5. Confirmed</span>
          </div>
          <div className="w-full bg-slate-200 h-1.5 rounded-full mt-2 overflow-hidden">
            <div
              className="bg-indigo-600 h-full rounded-full transition-all duration-300"
              style={{ width: `${(step / 5) * 100}%` }}
            ></div>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6">
          {/* Step 1: Caretaker Overview */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="flex items-start gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
                <img
                  src={caretaker?.avatar || 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=400&q=80'}
                  alt={caretaker?.name || 'Caretaker'}
                  className="w-16 h-16 rounded-xl object-cover ring-2 ring-indigo-500/30"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-bold text-slate-900 text-base">{caretaker.name}</h4>
                    {caretaker.verified && (
                      <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        <ShieldCheck className="w-3 h-3 text-emerald-600" />
                        VERIFIED
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 mb-2">{caretaker.title}</p>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                    <span className="flex items-center gap-1 text-amber-600 font-semibold">
                      <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                      {caretaker.rating} ({caretaker.reviewCount} reviews)
                    </span>
                    <span>·</span>
                    <span>{caretaker.experienceYears} Years Clinical Exp</span>
                    <span>·</span>
                    <span className="text-slate-900 font-bold">₹{caretaker.hourlyRate}/hr</span>
                  </div>
                </div>
              </div>

              <div>
                <h5 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Specialized Care Skills
                </h5>
                <div className="flex flex-wrap gap-1.5">
                  {caretaker.skills.map((skill, i) => (
                    <span
                      key={i}
                      className="px-2.5 py-1 rounded-md bg-indigo-50 text-indigo-800 text-xs font-medium border border-indigo-200/60"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-100 text-xs text-sky-900 flex items-start gap-2">
                <Sparkles className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                <p>
                  <strong>{caretaker.matchScore || 92}% Match Score:</strong> CareX calculated this match against your recorded patient conditions (e.g. Parkinson's, mobility support, and English/Kannada proficiency).
                </p>
              </div>
            </div>
          )}

          {/* Step 2: Date & Slot Selection */}
          {step === 2 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Select Appointment Date
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[0, 1, 2, 3].map((offset) => {
                    const dateStr = getOffsetDateISO(offset);
                    const dayName =
                      offset === 0 ? 'Today' : offset === 1 ? 'Tomorrow' : formatWeekdayShort(dateStr);
                    const monthDay = formatMonthDay(dateStr);
                    return (
                      <button
                        key={dateStr}
                        type="button"
                        onClick={() => setSelectedDate(dateStr)}
                        className={`p-3 rounded-xl border text-center transition-all ${
                          selectedDate === dateStr
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <span className="block text-[11px] uppercase opacity-80">{dayName}</span>
                        <span className="block text-sm font-bold mt-0.5">{monthDay}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500">Or pick another upcoming date:</span>
                  <input
                    type="date"
                    min={getOffsetDateISO(0)}
                    value={selectedDate}
                    onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
                    className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-300 text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Select Shift / Time Window
                </label>
                <div className="space-y-2">
                  {[
                    { label: 'Morning Assistance', time: '09:00 AM - 01:00 PM', hours: 4 },
                    { label: 'Afternoon & Recovery', time: '02:00 PM - 06:00 PM', hours: 4 },
                    { label: 'Full Day Care Shift', time: '09:00 AM - 05:00 PM', hours: 8 },
                    { label: 'Night Monitoring Shift', time: '09:00 PM - 07:00 AM', hours: 10 },
                  ].map((slot, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        setSelectedSlot(slot.time);
                        setDurationHours(slot.hours);
                      }}
                      className={`w-full p-3 rounded-xl border text-left flex items-center justify-between transition-all ${
                        selectedSlot === slot.time
                          ? 'bg-indigo-50/70 border-indigo-500 text-indigo-950 font-medium'
                          : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Clock className={`w-4 h-4 ${selectedSlot === slot.time ? 'text-indigo-600' : 'text-slate-400'}`} />
                        <div>
                          <p className="text-xs font-bold">{slot.label}</p>
                          <p className="text-[11px] text-slate-500">{slot.time}</p>
                        </div>
                      </div>
                      <span className="text-xs font-bold">
                        {slot.hours} hrs · ₹{caretaker.hourlyRate * slot.hours}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Requirements Confirmation */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
                  <span className="text-xs font-bold text-slate-900">Patient Details</span>
                  <span className="text-xs text-indigo-700 font-semibold">{careRequirements.relationship}</span>
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-slate-500 block">Name & Age:</span>
                    <span className="font-semibold text-slate-900">
                      {careRequirements.patientName}, {careRequirements.age} yrs ({careRequirements.gender})
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Mobility Level:</span>
                    <span className="font-semibold text-slate-900">{careRequirements.mobilityLevel}</span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-slate-500 block">Service Address:</span>
                    <span className="font-semibold text-slate-900">{careRequirements.address}</span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Specific Visit Instructions (Optional)
                </label>
                <textarea
                  value={customNotes}
                  onChange={(e) => setCustomNotes(e.target.value)}
                  placeholder="e.g. Please bring extra BP cuff, patient prefers tea at 11am, gentle walking assistance required..."
                  rows={3}
                  className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                />
              </div>
            </div>
          )}

          {/* Step 4: Payment Simulation */}
          {step === 4 && (
            <div className="space-y-4">
              {/* Order breakdown */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <h5 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2">
                  Order Summary
                </h5>
                <div className="flex justify-between text-xs text-slate-600">
                  <span>
                    Service: {durationHours} hrs × ₹{caretaker.hourlyRate}/hr
                  </span>
                  <span>₹{serviceAmount}</span>
                </div>
                <div className="flex justify-between text-xs text-slate-600">
                  <span>Healthcare Platform GST (18%)</span>
                  <span>₹{gstAmount}</span>
                </div>
                <div className="border-t border-slate-200 pt-2 flex justify-between text-sm font-black text-slate-900">
                  <span>Total Payable</span>
                  <span className="text-indigo-700">₹{totalAmount}</span>
                </div>
              </div>

              {/* Payment Method Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Select Secure Payment Method (Razorpay)
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => setPaymentMethod('upi')}
                    className={`p-3 rounded-xl border text-center text-xs font-bold transition-all ${
                      paymentMethod === 'upi'
                        ? 'bg-indigo-50 border-indigo-600 text-indigo-900 shadow-2xs'
                        : 'bg-white border-slate-200 text-slate-700'
                    }`}
                  >
                    UPI / QR
                  </button>
                  <button
                    onClick={() => setPaymentMethod('card')}
                    className={`p-3 rounded-xl border text-center text-xs font-bold transition-all ${
                      paymentMethod === 'card'
                        ? 'bg-indigo-50 border-indigo-600 text-indigo-900 shadow-2xs'
                        : 'bg-white border-slate-200 text-slate-700'
                    }`}
                  >
                    Credit / Debit Card
                  </button>
                  <button
                    onClick={() => setPaymentMethod('netbanking')}
                    className={`p-3 rounded-xl border text-center text-xs font-bold transition-all ${
                      paymentMethod === 'netbanking'
                        ? 'bg-indigo-50 border-indigo-600 text-indigo-900 shadow-2xs'
                        : 'bg-white border-slate-200 text-slate-700'
                    }`}
                  >
                    NetBanking
                  </button>
                </div>
              </div>

              {paymentMethod === 'upi' && (
                <div>
                  <label className="block text-xs text-slate-600 mb-1">Enter UPI VPA ID</label>
                  <input
                    type="text"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="yourname@okhdfcbank"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">Google Pay, PhonePe, and Paytm supported.</p>
                </div>
              )}

              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Lock className="w-3.5 h-3.5 text-emerald-600" />
                <span>256-bit SSL encrypted. Raw payment card data is never stored.</span>
              </div>
            </div>
          )}

          {/* Step 5: Booking Confirmed */}
          {step === 5 && (
            <div className="text-center py-6 space-y-4">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center animate-bounce">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <div>
                <h4 className="text-lg font-bold text-slate-900">Booking Successfully Placed!</h4>
                <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                  Your appointment request has been transmitted to {caretaker.name}. You will receive immediate status updates via SMS and notifications.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 max-w-md mx-auto text-left text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Booking Reference:</span>
                  <span className="font-bold text-slate-900">
                    #CAREX-{confirmedApt?.id || `APT-${new Date().getFullYear()}`}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Date & Slot:</span>
                  <span className="font-semibold text-slate-900">{selectedDate} ({selectedSlot})</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Assigned Caretaker:</span>
                  <span className="font-semibold text-slate-900">{caretaker.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Amount Paid:</span>
                  <span className="font-bold text-indigo-700">₹{totalAmount} (via UPI)</span>
                </div>
              </div>

              <div className="pt-2 flex justify-center gap-3">
                <button
                  onClick={() => {
                    handleClose();
                    setCurrentView('patient_dashboard');
                  }}
                  className="px-5 py-2.5 text-xs font-semibold rounded-xl bg-slate-900 text-white hover:bg-slate-800 transition-colors"
                >
                  View in Appointments Dashboard
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer Controls */}
        {step < 5 && (
          <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
            {step > 1 ? (
              <button
                onClick={handlePrevStep}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back
              </button>
            ) : (
              <div></div>
            )}

            {step < 4 ? (
              <button
                onClick={handleNextStep}
                className="px-5 py-2 text-xs font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 flex items-center gap-1.5 shadow-sm"
              >
                Continue
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                onClick={handleConfirmAndPay}
                disabled={isProcessing}
                className="px-6 py-2.5 text-xs font-bold rounded-lg bg-slate-950 text-white hover:bg-slate-900 flex items-center gap-2 shadow-sm disabled:opacity-50"
              >
                {isProcessing ? 'Authorizing Razorpay...' : `Pay Securely ₹${totalAmount}`}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
