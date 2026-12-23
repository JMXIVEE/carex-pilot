import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { AIDocumentVerification } from './AIDocumentVerification';
import { ProfileSettingsPanel } from '../components/ProfileSettingsPanel';
import { MessagesPanel } from '../components/MessagesPanel';
import { getMonthYearLabel } from '../utils/dateUtils';
import {
  DashboardStatsSkeleton,
  RequestCardSkeleton,
  AppointmentCardSkeleton,
  SkillsQualificationsSkeleton,
  EarningsWidgetSkeleton,
  PaymentRowsSkeleton,
  Shimmer,
} from '../components/SkeletonLoaders';
import {
  LayoutDashboard,
  User,
  Award,
  FileCheck2,
  Clock,
  Inbox,
  Calendar,
  Star,
  CreditCard,
  Bell,
  Settings,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  MapPin,
  TrendingUp,
  AlertTriangle,
  Upload,
  RefreshCw,
  MessageSquare,
  UserCog,
} from 'lucide-react';

export const CaretakerDashboard: React.FC = () => {
  const {
    currentUser,
    caretakers,
    myCaretakerProfile,
    appointments,
    updateAppointmentStatus,
    updateCaretakerProfile,
    activeChatPartnerId,
    openChatWith,
    setIsNotifOpen,
    loading,
    refreshData,
  } = useApp();

  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [availabilityState, setAvailabilityState] = useState<string>('Available Today');
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshData();
    setTimeout(() => setIsRefreshing(false), 500);
  };

  useEffect(() => {
    if (activeChatPartnerId) {
      setActiveTab('messages');
    }
  }, [activeChatPartnerId]);

  useEffect(() => {
    if (myCaretakerProfile) {
      setAvailabilityState(myCaretakerProfile.isAvailableNow ? 'Available Today' : 'Off-duty');
    }
  }, [myCaretakerProfile]);

  // Real logged-in caretaker profile from MySQL (never falls back to another caretaker!)
  const matchedCaretaker = caretakers.find((c) => c.userId === currentUser?.id);
  const currentCaretaker = matchedCaretaker || {
    id: myCaretakerProfile?.id || '',
    userId: currentUser?.id || '',
    name: myCaretakerProfile?.fullName || currentUser?.name || 'Caretaker',
    title: myCaretakerProfile?.qualifications?.[0] || 'Professional Caretaker',
    rating: Number(myCaretakerProfile?.avgRating || 0),
    reviewCount: Number(myCaretakerProfile?.reviewCount || 0),
    experienceYears: Number(myCaretakerProfile?.experienceYears || 0),
    verified: Boolean(myCaretakerProfile?.isVerified),
    verificationStatus: myCaretakerProfile?.verificationStatus || 'pending',
    skills: myCaretakerProfile?.skills || [],
    qualifications: myCaretakerProfile?.qualifications || [],
    profileCompletion: myCaretakerProfile?.skills?.length ? 85 : 55,
  };

  const pendingRequests = appointments.filter(
    (a) => a.status === 'pending' || a.status === 'accepted'
  );
  const confirmedVisits = appointments.filter(
    (a) => a.status === 'confirmed' || a.status === 'in_progress'
  );
  const completedVisits = appointments.filter((a) => a.status === 'completed');
  const totalEarnings = completedVisits.reduce((sum, a) => sum + Number(a.amount || 0), 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar */}
        <aside className="lg:col-span-3 bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs space-y-1">
          <div className="p-3 border-b border-slate-100 mb-2 flex items-center gap-3">
            {currentUser?.photoUrl ? (
              <img
                src={currentUser.photoUrl}
                alt={currentCaretaker.name}
                className="w-11 h-11 rounded-xl object-cover border border-indigo-200 shrink-0"
              />
            ) : (
              <div className="w-11 h-11 rounded-xl bg-indigo-600 text-white font-black text-sm flex items-center justify-center uppercase shrink-0">
                {currentCaretaker.name?.charAt(0) || 'C'}
              </div>
            )}
            <div className="min-w-0">
              <span className="text-[10px] font-black uppercase tracking-wider text-indigo-700 block">
                Professional Caretaker Portal
              </span>
              <h3 className="font-bold text-slate-900 text-sm truncate">{currentCaretaker.name}</h3>
              <p className="text-[11px] text-slate-500 truncate">{currentCaretaker.title}</p>
            </div>
          </div>

          {[
            { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
            { id: 'profile', label: 'My Profile & Photo', icon: UserCog },
            { id: 'verification', label: 'Certificate Verification (AI)', icon: FileCheck2, badge: !currentCaretaker.verified ? 'REQUIRED' : undefined },
            { id: 'messages', label: 'Patient Messages', icon: MessageSquare },
            { id: 'requests', label: 'Care Requests', icon: Inbox },
            { id: 'appointments', label: 'Confirmed Visits', icon: Calendar },
            { id: 'skills', label: 'Skills & Qualifications', icon: Award },
            { id: 'availability', label: 'Availability & Shift Hub', icon: Clock },
            { id: 'reviews', label: 'Ratings & Reviews', icon: Star },
            { id: 'payments', label: 'Earnings & Payouts', icon: CreditCard },
          ].map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  active
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-indigo-400' : 'text-slate-400'}`} />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge && (
                  <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 shrink-0">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

          <div className="pt-3 border-t border-slate-100">
            <button
              onClick={() => setIsNotifOpen(true)}
              className="w-full flex items-center gap-3 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-xl"
            >
              <Bell className="w-4 h-4 text-slate-500" />
              <span>Notifications</span>
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="lg:col-span-9 space-y-6">
          {/* Shared Portal Refresh Bar */}
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span>Caretaker Shift Hub: <strong className="text-slate-800">{availabilityState}</strong></span>
            </span>
            <button
              onClick={handleRefresh}
              disabled={isRefreshing || loading}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold transition-colors disabled:opacity-50 shadow-2xs"
              title="Refresh Care Requests & Hub Data"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing || loading ? 'animate-spin text-indigo-600' : 'text-slate-500'}`} />
              <span>{isRefreshing || loading ? 'Syncing...' : 'Refresh Hub'}</span>
            </button>
          </div>

          {/* Compulsory Certificate Verification Notice for Unverified Caretakers */}
          {!currentCaretaker.verified && activeTab !== 'verification' && (
            <div
              data-testid="compulsory-cert-banner"
              className="p-4 rounded-2xl bg-amber-50 border-2 border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-950">
                  <p className="font-black text-sm">Certificate Upload Required for Gemini AI Certification</p>
                  <p className="mt-0.5 text-amber-900">
                    Your caretaker profile is currently <strong>{String(currentCaretaker.verificationStatus || 'pending').replaceAll('_', ' ').toUpperCase()}</strong>. Upload a valid nursing/caregiving certificate so Gemini AI can certify your qualifications and make you visible to patients.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('verification')}
                data-testid="banner-upload-cert-btn"
                className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center gap-1.5 shrink-0 shadow-xs"
              >
                <Upload className="w-4 h-4" />
                Upload Certificate Now
              </button>
            </div>
          )}

          {/* TAB: MY PROFILE & PHOTO */}
          {activeTab === 'profile' && <ProfileSettingsPanel />}

          {/* TAB: PATIENT MESSAGES (CHAT) */}
          {activeTab === 'messages' && <MessagesPanel initialPartnerId={activeChatPartnerId} />}

          {/* TAB 1: OVERVIEW */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {loading || isRefreshing ? (
                <div className="space-y-6 animate-in fade-in duration-200">
                  <DashboardStatsSkeleton count={5} cols="grid-cols-2 sm:grid-cols-5" />
                  <div className="p-6 rounded-2xl bg-white border border-slate-200 space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                      <div className="space-y-1">
                        <Shimmer className="h-4 w-40" />
                        <Shimmer className="h-3 w-56" />
                      </div>
                      <Shimmer className="h-5 w-20 rounded" />
                    </div>
                    <div className="space-y-3">
                      <RequestCardSkeleton />
                      <RequestCardSkeleton />
                    </div>
                  </div>
                  <EarningsWidgetSkeleton />
                </div>
              ) : (
                <>
                  {/* Caretaker Stats Bar: 92% Profile Completion, Verified, Available Today, 4.9 Rating, 8 Years Exp */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
                    <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs">
                      <span className="text-[11px] font-medium text-slate-500 block truncate">Profile Completion</span>
                      <span className="text-xl font-black text-indigo-700 mt-1 block">
                        {currentCaretaker.profileCompletion}%
                      </span>
                    </div>

                    <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs">
                      <span className="text-[11px] font-medium text-slate-500 block truncate">Verification Status</span>
                      {currentCaretaker.verified ? (
                        <span className="text-xs font-bold text-emerald-700 mt-2 flex items-center gap-1">
                          <ShieldCheck className="w-4 h-4 text-emerald-600" />
                          ✓ VERIFIED
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setActiveTab('verification')}
                          className="text-xs font-bold text-amber-700 hover:underline mt-2 flex items-center gap-1"
                        >
                          <AlertTriangle className="w-4 h-4 text-amber-600" />
                          {String(currentCaretaker.verificationStatus || 'pending').replaceAll('_', ' ').toUpperCase()}
                        </button>
                      )}
                    </div>

                    <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs">
                      <span className="text-[11px] font-medium text-slate-500 block truncate">Availability</span>
                      <span className="text-xs font-bold text-slate-900 mt-2 block">
                        {availabilityState}
                      </span>
                    </div>

                    <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs">
                      <span className="text-[11px] font-medium text-slate-500 block truncate">Clinical Rating</span>
                      <span className="text-xl font-black text-amber-500 mt-1 flex items-center gap-1">
                        <Star className="w-4 h-4 fill-amber-500" />
                        {currentCaretaker.rating}
                      </span>
                    </div>

                    <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs">
                      <span className="text-[11px] font-medium text-slate-500 block truncate">Experience</span>
                      <span className="text-xl font-black text-slate-900 mt-1 block">
                        {currentCaretaker.experienceYears} Years
                      </span>
                    </div>
                  </div>

                  {/* Appointment Requests Section */}
                  <div className="p-6 rounded-2xl bg-white border border-slate-200 space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                      <div>
                        <h3 className="font-bold text-base text-slate-900">Incoming Care Requests</h3>
                        <p className="text-xs text-slate-500">Respond promptly to maintain top search ranking.</p>
                      </div>
                      <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                        {pendingRequests.length} Pending
                      </span>
                    </div>

                    {pendingRequests.length === 0 ? (
                      <div className="text-center py-8 text-slate-400">
                        <Inbox className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                        <p className="text-xs font-medium">No pending appointment requests right now</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {pendingRequests.map((req) => (
                          <div
                            key={req.id}
                            className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
                          >
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <h4 className="font-bold text-xs sm:text-sm text-slate-900">{req.patientName}</h4>
                                {req.isInstantCare && (
                                  <span className="text-[10px] font-black uppercase text-amber-900 bg-amber-200 px-2 py-0.5 rounded-full">
                                    ⚡ Instant Care
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-indigo-800 font-semibold">{req.careType}</p>
                              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 pt-1">
                                <span className="flex items-center gap-1 text-slate-700 font-semibold">
                                  <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                                  {req.date} ({req.time})
                                </span>
                                <span>·</span>
                                <span className="flex items-center gap-1">
                                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                                  {req.patientAddress}
                                </span>
                              </div>
                              {req.notes && (
                                <p className="text-[11px] text-slate-600 italic bg-white p-2 rounded border border-slate-200/80 mt-1 max-w-lg">
                                  Note: "{req.notes}"
                                </p>
                              )}
                            </div>

                            {/* Action buttons Accept / Reject / Chat */}
                            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                              {req.patientId && (
                                <button
                                  type="button"
                                  onClick={() => openChatWith(req.patientId)}
                                  className="px-3 py-2 text-xs font-bold rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 flex items-center gap-1"
                                >
                                  <MessageSquare className="w-3.5 h-3.5" />
                                  Chat
                                </button>
                              )}
                              {req.status === 'pending' ? (
                                <>
                                  <button
                                    onClick={() => updateAppointmentStatus(req.id, 'accepted')}
                                    className="flex-1 md:flex-none px-4 py-2 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs flex items-center justify-center gap-1.5"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    Accept
                                  </button>
                                  <button
                                    onClick={() => updateAppointmentStatus(req.id, 'rejected')}
                                    className="flex-1 md:flex-none px-4 py-2 text-xs font-bold rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-rose-700 shadow-2xs flex items-center justify-center gap-1.5"
                                  >
                                    <XCircle className="w-3.5 h-3.5" />
                                    Reject
                                  </button>
                                </>
                              ) : (
                                <span className="text-xs font-bold text-indigo-700 bg-indigo-100 px-3 py-1 rounded-lg">
                                  Accepted · Awaiting Start
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Earnings overview widget (computed from real MySQL completed visits) */}
                  <div className="p-6 rounded-2xl bg-slate-900 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div>
                      <span className="text-[11px] font-bold text-indigo-400 tracking-wider uppercase">
                        Completed Service Earnings
                      </span>
                      <h3 className="text-2xl font-black mt-1">₹{totalEarnings.toLocaleString('en-IN')}</h3>
                      <p className="text-xs text-slate-300">
                        {completedVisits.length} completed home visit{completedVisits.length === 1 ? '' : 's'} recorded in MySQL.
                      </p>
                    </div>
                    <button
                      onClick={() => setActiveTab('payments')}
                      className="px-4 py-2 text-xs font-bold rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white transition-colors"
                    >
                      View Payout Statements
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 2: REQUESTS */}
          {activeTab === 'requests' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h3 className="font-bold text-base text-slate-900">All Care Appointment Requests</h3>
              {loading || isRefreshing ? (
                <div className="space-y-3 animate-in fade-in duration-200">
                  <RequestCardSkeleton />
                  <RequestCardSkeleton />
                </div>
              ) : (
                <div className="space-y-3">
                  {pendingRequests.map((req) => (
                    <div key={req.id} className="p-4 rounded-xl border border-slate-200 flex justify-between items-center">
                      <div>
                        <h4 className="font-bold text-xs text-slate-900">{req.patientName}</h4>
                        <p className="text-xs text-slate-500">{req.careType} · {req.date}</p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => updateAppointmentStatus(req.id, 'accepted')}
                          className="px-3 py-1.5 text-xs font-bold bg-indigo-600 text-white rounded-lg"
                        >
                          Accept
                        </button>
                        <button
                          onClick={() => updateAppointmentStatus(req.id, 'rejected')}
                          className="px-3 py-1.5 text-xs font-bold border border-rose-200 text-rose-700 rounded-lg"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: CONFIRMED VISITS */}
          {activeTab === 'appointments' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h3 className="font-bold text-base text-slate-900">Confirmed Visits Schedule</h3>
              {loading || isRefreshing ? (
                <div className="space-y-3 animate-in fade-in duration-200">
                  <AppointmentCardSkeleton />
                  <AppointmentCardSkeleton />
                </div>
              ) : (
                <div className="space-y-3">
                  {confirmedVisits.map((apt) => (
                    <div key={apt.id} className="p-4 rounded-xl border border-slate-200 flex justify-between items-center">
                      <div>
                        <h4 className="font-bold text-xs text-slate-900">{apt.patientName}</h4>
                        <p className="text-xs text-slate-500">{apt.careType} · {apt.date} ({apt.time})</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {apt.patientId && (
                          <button
                            type="button"
                            onClick={() => openChatWith(apt.patientId)}
                            className="px-3 py-1.5 text-xs font-bold rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 flex items-center gap-1"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            Chat
                          </button>
                        )}
                        <button
                          onClick={() => updateAppointmentStatus(apt.id, 'completed')}
                          className="px-3.5 py-1.5 text-xs font-bold bg-slate-900 text-white rounded-lg"
                        >
                          Mark Completed
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: AI DOCUMENT VERIFICATION */}
          {activeTab === 'verification' && <AIDocumentVerification isRefreshing={isRefreshing} />}

          {/* TAB 5: SKILLS & QUALIFICATIONS */}
          {activeTab === 'skills' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6">
              <div>
                <h3 className="font-bold text-base text-slate-900">Professional Skills & Qualifications</h3>
                <p className="text-xs text-slate-500">Your clinical proficiencies indexed for smart matching.</p>
              </div>

              {loading || isRefreshing ? (
                <SkillsQualificationsSkeleton />
              ) : (
                <>
                  <div>
                    <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                      Active Clinical Competencies
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {currentCaretaker.skills.map((skill, i) => (
                        <span
                          key={i}
                          className="px-3 py-1 rounded-lg bg-indigo-50 text-indigo-800 text-xs font-semibold border border-indigo-200"
                        >
                          ✓ {skill}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                      Academic Degrees & Clinical Certifications
                    </h4>
                    <ul className="space-y-2 text-xs text-slate-700">
                      {currentCaretaker.qualifications.map((q, i) => (
                        <li key={i} className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                          <Award className="w-4 h-4 text-indigo-600" />
                          <span className="font-medium">{q}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 6: AVAILABILITY HUB */}
          {activeTab === 'availability' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <div>
                <h3 className="font-bold text-base text-slate-900">Availability & Shift Status</h3>
                <p className="text-xs text-slate-500">Set real-time status visible to families seeking immediate care.</p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                {['Available Today', 'Available Tomorrow', 'Weekend Only', 'Off-duty'].map((s) => (
                  <button
                    key={s}
                    onClick={async () => {
                      setAvailabilityState(s);
                      await updateCaretakerProfile({ isAvailableNow: s !== 'Off-duty' });
                    }}
                    className={`p-4 rounded-xl border text-center text-xs font-bold transition-all ${
                      availabilityState === s
                        ? 'bg-indigo-50 border-indigo-600 text-indigo-900 shadow-2xs'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* TAB 7: REVIEWS */}
          {activeTab === 'reviews' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h3 className="font-bold text-base text-slate-900">Patient Feedback & Ratings</h3>
              {loading || isRefreshing ? (
                <div className="space-y-3 animate-in fade-in duration-200">
                  <Shimmer className="h-3 w-56" />
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <Shimmer className="h-4 w-48" />
                    <Shimmer className="h-3 w-full" />
                    <Shimmer className="h-3 w-3/4" />
                  </div>
                </div>
              ) : (
                <>
                  <p className="text-xs text-slate-500">Average rating: 4.9 across 48 verified service sessions.</p>
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                    <span className="font-bold text-slate-900">Suresh Kumar (Indiranagar) · ★ 5.0</span>
                    <p className="text-slate-600">
                      "Sarah is an exceptional nurse. She noticed subtle changes in my mother’s oxygen saturation and adjusted posture right away. Highly recommended!"
                    </p>
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 8: PAYMENTS */}
          {activeTab === 'payments' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h3 className="font-bold text-base text-slate-900">Payout Statements</h3>
              {loading || isRefreshing ? (
                <PaymentRowsSkeleton count={2} />
              ) : (
                <div className="divide-y divide-slate-100 text-xs">
                  {[
                    { month: `${getMonthYearLabel(0)} (Current Cycle)`, total: '₹49,700', visits: 14, status: 'Processing' },
                    { month: getMonthYearLabel(-1), total: '₹54,200', visits: 18, status: 'Transferred' },
                    { month: getMonthYearLabel(-2), total: '₹48,900', visits: 16, status: 'Transferred' },
                  ].map((p, idx) => (
                    <div key={idx} className="py-3 flex justify-between items-center">
                      <div>
                        <h4 className="font-bold text-slate-900">{p.month}</h4>
                        <p className="text-slate-500">{p.visits} completed care visits</p>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-slate-900 block">{p.total}</span>
                        <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-1.5 py-0.5 rounded">
                          {p.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
