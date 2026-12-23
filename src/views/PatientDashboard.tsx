import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Appointment, Caretaker } from '../types';
import { InteractiveMap } from '../components/InteractiveMap';
import { ReviewModal } from '../components/ReviewModal';
import { INITIAL_CARETAKERS } from '../data/initialData';
import { formatShortDate } from '../utils/dateUtils';
import {
  DashboardStatsSkeleton,
  WelcomeBannerSkeleton,
  CareOverviewSkeleton,
  AppointmentCardSkeleton,
  CareRequirementsSkeleton,
  PaymentRowsSkeleton,
  Shimmer,
} from '../components/SkeletonLoaders';
import {
  LayoutDashboard,
  User,
  HeartPulse,
  Search,
  Calendar,
  MapPin,
  CreditCard,
  Star,
  Bot,
  Bell,
  Settings,
  ShieldCheck,
  Clock,
  Plus,
  Zap,
  CheckCircle2,
  AlertCircle,
  FileText,
  ChevronRight,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';

export const PatientDashboard: React.FC = () => {
  const {
    currentUser,
    appointments,
    careRequirements,
    updateCareRequirements,
    caretakers,
    setCurrentView,
    setIsInstantCareOpen,
    setIsAiAssistantOpen,
    setIsNotifOpen,
    openBookingForCaretaker,
    setSelectedCaretakerProfile,
    loading,
    refreshData,
  } = useApp();

  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [reviewModalApt, setReviewModalApt] = useState<Appointment | null>(null);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshData();
    setTimeout(() => setIsRefreshing(false), 500);
  };

  // Editable care requirement state
  const [isEditingReq, setIsEditingReq] = useState<boolean>(false);
  const [reqForm, setReqForm] = useState(careRequirements);

  const upcomingApt = appointments.find(
    (a) => a.status === 'confirmed' || a.status === 'accepted' || a.status === 'pending'
  );

  const completedApts = appointments.filter((a) => a.status === 'completed');

  const handleSaveReq = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateCareRequirements(reqForm);
    setIsEditingReq(false);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'confirmed':
        return (
          <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-300">
            Confirmed
          </span>
        );
      case 'accepted':
        return (
          <span className="text-[11px] font-bold text-indigo-800 bg-indigo-100 px-2 py-0.5 rounded-full border border-indigo-300">
            Accepted by Caretaker
          </span>
        );
      case 'in_progress':
        return (
          <span className="text-[11px] font-bold text-blue-800 bg-blue-100 px-2 py-0.5 rounded-full border border-blue-300 animate-pulse">
            In Progress
          </span>
        );
      case 'completed':
        return (
          <span className="text-[11px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-300">
            Completed
          </span>
        );
      default:
        return (
          <span className="text-[11px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full border border-amber-300">
            Pending Confirmation
          </span>
        );
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar */}
        <aside className="lg:col-span-3 bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs space-y-1">
          <div className="p-3 border-b border-slate-100 mb-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-indigo-700 block">
              Patient & Family Portal
            </span>
            <h3 className="font-bold text-slate-900 text-sm truncate">{currentUser?.name}</h3>
            <p className="text-[11px] text-slate-500">Plan: <strong className="text-indigo-700 uppercase">{currentUser?.plan}</strong></p>
          </div>

          {[
            { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
            { id: 'care_requirements', label: 'Care Requirements', icon: HeartPulse },
            { id: 'appointments', label: 'Appointments', icon: Calendar },
            { id: 'map', label: 'Map & Nearby Care', icon: MapPin },
            { id: 'subscriptions', label: 'Subscriptions', icon: CreditCard },
            { id: 'payments', label: 'Payments & Invoices', icon: FileText },
            { id: 'reviews', label: 'Reviews', icon: Star },
          ].map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  active
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-indigo-400' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}

          <div className="pt-3 border-t border-slate-100 space-y-1">
            <button
              onClick={() => setIsAiAssistantOpen(true)}
              className="w-full flex items-center gap-3 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-indigo-50 rounded-xl"
            >
              <Bot className="w-4 h-4 text-indigo-600" />
              <span>AI Assistant</span>
            </button>
            <button
              onClick={() => setIsNotifOpen(true)}
              className="w-full flex items-center gap-3 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-xl"
            >
              <Bell className="w-4 h-4 text-slate-500" />
              <span>Notifications</span>
            </button>
          </div>
        </aside>

        {/* Main Dashboard Content */}
        <main className="lg:col-span-9 space-y-6">
          {/* Shared Portal Refresh Bar */}
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span>Care Coordination Status: <strong className="text-slate-800">Live Active</strong></span>
            </span>
            <button
              onClick={handleRefresh}
              disabled={isRefreshing || loading}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold transition-colors disabled:opacity-50 shadow-2xs"
              title="Refresh patient care data"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing || loading ? 'animate-spin text-indigo-600' : 'text-slate-500'}`} />
              <span>{isRefreshing || loading ? 'Updating...' : 'Refresh Status'}</span>
            </button>
          </div>

          {/* TAB 1: OVERVIEW */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">

              {loading || isRefreshing ? (
                <div className="space-y-6 animate-in fade-in duration-200">
                  <WelcomeBannerSkeleton />
                  <DashboardStatsSkeleton count={4} />
                  <CareOverviewSkeleton />
                  <div className="space-y-3">
                    <Shimmer className="h-3.5 w-28" />
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {[1, 2, 3, 4].map((i) => (
                        <div key={i} className="p-4 rounded-xl bg-white border border-slate-200 space-y-2 shadow-2xs">
                          <Shimmer className="h-5 w-5 rounded-lg" />
                          <Shimmer className="h-3.5 w-24" />
                          <Shimmer className="h-2.5 w-16" />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  {/* Welcome Banner */}
                  <div className="p-6 rounded-2xl cx-dark-gradient text-white shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <span className="text-[11px] font-bold text-indigo-400 tracking-wider uppercase">
                        Care Coordination Center
                      </span>
                      <h2 className="text-xl sm:text-2xl font-black text-white mt-0.5">
                        Welcome back, {currentUser?.name}!
                      </h2>
                      <p className="text-xs text-slate-300 mt-1 max-w-lg">
                        Monitoring care for <strong>{careRequirements.patientName}</strong> ({careRequirements.relationship}). All vitals protocols and caretaker assignments are up to date.
                      </p>
                    </div>

                    <button
                      onClick={() => setIsInstantCareOpen(true)}
                      className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-sm shrink-0"
                    >
                      <Zap className="w-4 h-4" />
                      Instant Care ₹99
                    </button>
                  </div>

                  {/* Statistics Row */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {[
                      { label: 'Upcoming Appointments', val: appointments.filter(a => a.status !== 'completed' && a.status !== 'cancelled').length, color: 'text-indigo-700' },
                      { label: 'Completed Services', val: completedApts.length, color: 'text-slate-900' },
                      { label: 'Saved Caretakers', val: caretakers.length, color: 'text-slate-900' },
                      { label: 'Active Plan', val: currentUser?.plan?.toUpperCase() || 'PREMIUM', color: 'text-indigo-700 font-extrabold' },
                    ].map((s, i) => (
                      <div key={i} className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs">
                        <span className="text-[11px] font-medium text-slate-500 block truncate">{s.label}</span>
                        <span className={`text-xl sm:text-2xl font-black mt-1 block ${s.color}`}>
                          {s.val}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Care Overview & Next Upcoming Appointment */}
                  <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">Care Overview</h3>
                        <p className="text-xs text-slate-500">Next scheduled caregiver visit</p>
                      </div>
                      {upcomingApt && getStatusBadge(upcomingApt.status)}
                    </div>

                    {upcomingApt ? (
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-3.5">
                          <img
                            src={upcomingApt?.caretakerAvatar || 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=400&q=80'}
                            alt={upcomingApt?.caretakerName || 'Caretaker'}
                            className="w-14 h-14 rounded-xl object-cover ring-2 ring-indigo-500/30"
                          />
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-bold text-sm text-slate-900">{upcomingApt.caretakerName}</h4>
                              <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.2 rounded border border-indigo-200">
                                RN
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 font-medium">{upcomingApt.careType}</p>
                            <div className="flex items-center gap-3 text-xs text-slate-500 mt-1">
                              <span className="flex items-center gap-1 font-semibold text-slate-800">
                                <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                                {upcomingApt.date}
                              </span>
                              <span>·</span>
                              <span className="flex items-center gap-1 text-slate-600">
                                <Clock className="w-3.5 h-3.5 text-slate-400" />
                                {upcomingApt.time}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex sm:flex-col items-center sm:items-end gap-2 w-full sm:w-auto justify-between">
                          <span className="text-xs font-bold text-indigo-700">₹{upcomingApt.amount} Paid</span>
                          <button
                            onClick={() => setActiveTab('appointments')}
                            className="px-3.5 py-1.5 text-xs font-bold rounded-lg bg-slate-900 text-white hover:bg-slate-800"
                          >
                            Manage Visit
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-8 text-slate-400">
                        <Calendar className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                        <p className="text-xs font-medium">No upcoming appointments scheduled</p>
                        <button
                          onClick={() => setCurrentView('find_care')}
                          className="mt-2 text-xs font-bold text-indigo-700 hover:underline"
                        >
                          Find and Book a Caretaker
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Quick Actions */}
                  <div className="space-y-3">
                    <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Quick Actions
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <button
                        onClick={() => setCurrentView('find_care')}
                        className="p-4 rounded-xl bg-white border border-slate-200 hover:border-indigo-400 hover:shadow-xs transition-all text-left group"
                      >
                        <Search className="w-5 h-5 text-indigo-600 group-hover:scale-110 transition-transform mb-2" />
                        <h5 className="font-bold text-xs text-slate-900">Find Caretaker</h5>
                        <p className="text-[11px] text-slate-500 mt-0.5">Explore 92%+ matches</p>
                      </button>

                      <button
                        onClick={() => openBookingForCaretaker(caretakers[0] || INITIAL_CARETAKERS[0])}
                        className="p-4 rounded-xl bg-white border border-slate-200 hover:border-indigo-400 hover:shadow-xs transition-all text-left group"
                      >
                        <Calendar className="w-5 h-5 text-indigo-600 group-hover:scale-110 transition-transform mb-2" />
                        <h5 className="font-bold text-xs text-slate-900">Book Appointment</h5>
                        <p className="text-[11px] text-slate-500 mt-0.5">Schedule hours / shifts</p>
                      </button>

                      <button
                        onClick={() => setActiveTab('care_requirements')}
                        className="p-4 rounded-xl bg-white border border-slate-200 hover:border-indigo-400 hover:shadow-xs transition-all text-left group"
                      >
                        <HeartPulse className="w-5 h-5 text-indigo-600 group-hover:scale-110 transition-transform mb-2" />
                        <h5 className="font-bold text-xs text-slate-900">Update Requirements</h5>
                        <p className="text-[11px] text-slate-500 mt-0.5">Conditions & schedules</p>
                      </button>

                      <button
                        onClick={() => setIsInstantCareOpen(true)}
                        className="p-4 rounded-xl bg-amber-50 border border-amber-200 hover:border-amber-400 hover:shadow-xs transition-all text-left group"
                      >
                        <Zap className="w-5 h-5 text-amber-600 group-hover:scale-110 transition-transform mb-2" />
                        <h5 className="font-bold text-xs text-amber-950">Instant Care</h5>
                        <p className="text-[11px] text-amber-700 mt-0.5">Priority dispatch ₹99</p>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 2: CARE REQUIREMENTS MANAGER */}
          {activeTab === 'care_requirements' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h3 className="font-bold text-base text-slate-900">Patient Care Profile & Requirements</h3>
                  <p className="text-xs text-slate-500">
                    Smart matching scores are recalculated immediately upon updating these medical fields.
                  </p>
                </div>
                {!isEditingReq && !loading && !isRefreshing ? (
                  <button
                    onClick={() => setIsEditingReq(true)}
                    className="px-4 py-2 text-xs font-bold rounded-xl bg-slate-900 text-white hover:bg-slate-800"
                  >
                    Edit Requirements
                  </button>
                ) : isEditingReq ? (
                  <button
                    onClick={() => setIsEditingReq(false)}
                    className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 text-slate-600"
                  >
                    Cancel
                  </button>
                ) : null}
              </div>

              {loading || isRefreshing ? (
                <CareRequirementsSkeleton />
              ) : !isEditingReq ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                    <span className="text-slate-400 font-semibold block uppercase text-[10px]">Patient Name & Age</span>
                    <span className="text-sm font-bold text-slate-900">
                      {careRequirements.patientName}, {careRequirements.age} yrs ({careRequirements.gender})
                    </span>
                    <span className="text-slate-500 block">Relation: {careRequirements.relationship}</span>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                    <span className="text-slate-400 font-semibold block uppercase text-[10px]">Primary Care Specialization</span>
                    <span className="text-sm font-bold text-indigo-700">{careRequirements.careType}</span>
                    <span className="text-slate-500 block">Mobility Level: {careRequirements.mobilityLevel}</span>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1 md:col-span-2">
                    <span className="text-slate-400 font-semibold block uppercase text-[10px]">Medical Diagnoses & Conditions</span>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {careRequirements.medicalConditions.map((cond, i) => (
                        <span key={i} className="px-2.5 py-0.5 rounded-md bg-white border border-slate-200 font-medium text-slate-700">
                          {cond}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1 md:col-span-2">
                    <span className="text-slate-400 font-semibold block uppercase text-[10px]">Special Instructions & Daily Routine</span>
                    <p className="text-slate-700 leading-relaxed">{careRequirements.specialInstructions}</p>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSaveReq} className="space-y-4 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Patient Name</label>
                      <input
                        type="text"
                        value={reqForm.patientName}
                        onChange={(e) => setReqForm({ ...reqForm, patientName: e.target.value })}
                        className="w-full p-2.5 rounded-xl border border-slate-300"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Age</label>
                      <input
                        type="number"
                        value={reqForm.age}
                        onChange={(e) => setReqForm({ ...reqForm, age: Number(e.target.value) })}
                        className="w-full p-2.5 rounded-xl border border-slate-300"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Mobility Level</label>
                      <select
                        value={reqForm.mobilityLevel}
                        onChange={(e: any) => setReqForm({ ...reqForm, mobilityLevel: e.target.value })}
                        className="w-full p-2.5 rounded-xl border border-slate-300 bg-white"
                      >
                        <option value="Independent">Independent</option>
                        <option value="Assistance Needed">Assistance Needed</option>
                        <option value="Bedridden">Bedridden</option>
                        <option value="Wheelchair Bound">Wheelchair Bound</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Care Type Required</label>
                    <select
                      value={reqForm.careType}
                      onChange={(e) => setReqForm({ ...reqForm, careType: e.target.value })}
                      className="w-full p-2.5 rounded-xl border border-slate-300 bg-white"
                    >
                      <option value="Elderly Care">Elderly Care</option>
                      <option value="Dementia Support">Dementia Support</option>
                      <option value="Post-Surgery Recovery">Post-Surgery Recovery</option>
                      <option value="Mobility Assistance">Mobility Assistance</option>
                      <option value="Pediatric Care">Pediatric Care</option>
                      <option value="Palliative Support">Palliative Support</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Special Instructions & Routines</label>
                    <textarea
                      rows={3}
                      value={reqForm.specialInstructions}
                      onChange={(e) => setReqForm({ ...reqForm, specialInstructions: e.target.value })}
                      className="w-full p-2.5 rounded-xl border border-slate-300"
                    />
                  </div>

                  <div className="pt-2 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setIsEditingReq(false)}
                      className="px-4 py-2 font-semibold text-slate-600 rounded-xl border"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl"
                    >
                      Save & Recalculate Matches
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* TAB 3: APPOINTMENTS */}
          {activeTab === 'appointments' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="font-bold text-base text-slate-900">My Appointments</h3>
                  <p className="text-xs text-slate-500">Track current shifts, past sessions, and leave caregiver reviews.</p>
                </div>
                <button
                  onClick={() => setCurrentView('find_care')}
                  className="px-4 py-2 text-xs font-bold rounded-xl bg-slate-900 text-white hover:bg-slate-800"
                >
                  Book New Visit
                </button>
              </div>

              {loading || isRefreshing ? (
                <div className="space-y-3 animate-in fade-in duration-200">
                  <AppointmentCardSkeleton />
                  <AppointmentCardSkeleton />
                  <AppointmentCardSkeleton />
                </div>
              ) : (
                <div className="space-y-3">
                  {appointments.map((apt) => (
                    <div
                      key={apt.id}
                      className="p-4 rounded-xl border border-slate-200 bg-white shadow-2xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
                    >
                      <div className="flex items-start gap-3">
                        <img
                          src={apt?.caretakerAvatar || 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=400&q=80'}
                          alt={apt?.caretakerName || 'Caretaker'}
                          className="w-12 h-12 rounded-xl object-cover ring-2 ring-slate-100 shrink-0"
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-bold text-xs text-slate-900">{apt.caretakerName}</h4>
                            {getStatusBadge(apt.status)}
                          </div>
                          <p className="text-xs text-slate-600 font-medium">{apt.careType}</p>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {apt.date} · {apt.time} ({apt.durationHours} hrs)
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end">
                        <div className="text-right">
                          <span className="text-xs font-black text-slate-900 block">₹{apt.amount}</span>
                          <span className="text-[10px] text-emerald-700 font-semibold uppercase">{apt.paymentStatus}</span>
                        </div>

                        {/* Review Button for completed appointments */}
                        {apt.status === 'completed' && !apt.hasReviewed && (
                          <button
                            onClick={() => setReviewModalApt(apt)}
                            className="px-3 py-1.5 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs"
                          >
                            Rate & Review
                          </button>
                        )}

                        {apt.status === 'completed' && apt.hasReviewed && (
                          <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Reviewed
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: INTERACTIVE MAP */}
          {activeTab === 'map' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-white border border-slate-200">
                <h3 className="font-bold text-sm text-slate-900">Nearby Caregiver Radar Map</h3>
                <p className="text-xs text-slate-500">Live service radii and estimated transit times to your residence.</p>
              </div>
              <InteractiveMap />
            </div>
          )}

          {/* TAB 5: SUBSCRIPTIONS */}
          {activeTab === 'subscriptions' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <div>
                <h3 className="font-bold text-base text-slate-900">CareX Membership Status</h3>
                <p className="text-xs text-slate-500">
                  Current active membership: <strong className="text-indigo-700 uppercase">{currentUser?.plan}</strong>
                </p>
              </div>

              <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-200 text-xs text-indigo-950 space-y-1">
                <p className="font-bold text-sm">Active Benefits Unlocked:</p>
                <p>✓ Unlimited smart matching with verified registered nurses</p>
                <p>✓ Faster booking guarantee with dedicated caregiver phone access</p>
                <p>✓ Full 24/7 AI Assistant clinical guidance and emergency triage access</p>
              </div>

              <button
                onClick={() => setCurrentView('plans')}
                className="px-5 py-2.5 rounded-xl bg-slate-900 text-white font-bold text-xs"
              >
                Change or Upgrade Plan
              </button>
            </div>
          )}

          {/* TAB 6: PAYMENTS */}
          {activeTab === 'payments' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <div>
                <h3 className="font-bold text-base text-slate-900">Payment & Transaction Receipts</h3>
                <p className="text-xs text-slate-500">Processed securely through Razorpay payment gateway.</p>
              </div>

              {loading || isRefreshing ? (
                <PaymentRowsSkeleton count={3} />
              ) : (
                <div className="divide-y divide-slate-100 text-xs">
                  {[
                    { id: 'TXN-9921', service: 'Appointment #APT-101 (Sarah Johnson, RN)', amount: '₹1,652', date: formatShortDate(-2), method: 'UPI (Google Pay)', status: 'Successful' },
                    { id: 'TXN-8841', service: 'CareX Premium Monthly Subscription', amount: '₹234.82', date: formatShortDate(-18), method: 'Credit Card', status: 'Successful' },
                  ].map((tx) => (
                    <div key={tx.id} className="py-3 flex items-center justify-between">
                      <div>
                        <h4 className="font-bold text-slate-900">{tx.service}</h4>
                        <p className="text-slate-500 text-[11px]">{tx.date} · {tx.method} · Ref #{tx.id}</p>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-slate-900 block">{tx.amount}</span>
                        <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-1.5 py-0.5 rounded">
                          {tx.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 7: REVIEWS */}
          {activeTab === 'reviews' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h3 className="font-bold text-base text-slate-900">My Caregiver Reviews</h3>
              {loading || isRefreshing ? (
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2.5 animate-in fade-in duration-200">
                  <div className="flex items-center justify-between">
                    <Shimmer className="h-4 w-56" />
                    <Shimmer className="h-4 w-12" />
                  </div>
                  <Shimmer className="h-3 w-full" />
                  <Shimmer className="h-3 w-5/6" />
                  <Shimmer className="h-2.5 w-32" />
                </div>
              ) : (
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">Review for Priya Narang (Dementia Caregiver)</span>
                    <div className="flex items-center text-amber-500">
                      <Star className="w-3.5 h-3.5 fill-amber-500" />
                      <span className="font-bold ml-1">5.0</span>
                    </div>
                  </div>
                  <p className="text-slate-600">
                    "Priya was phenomenal with my grandfather. Her patience and deep understanding of dementia behaviors made the entire day stress-free. Very punctual and compassionate."
                  </p>
                  <span className="text-[10px] text-slate-400 block">Submitted on {formatShortDate(-6)}</span>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Review Modal Hook */}
      {reviewModalApt && (
        <ReviewModal
          appointment={reviewModalApt}
          onClose={() => setReviewModalApt(null)}
        />
      )}
    </div>
  );
};
