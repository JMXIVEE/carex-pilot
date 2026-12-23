import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { getRollingMonths, getMonthName, getShortMonthName, getShortMonthYearLabel } from '../utils/dateUtils';
import {
  LayoutDashboard,
  Users,
  ShieldCheck,
  FileCheck2,
  Calendar,
  CreditCard,
  Zap,
  Star,
  AlertTriangle,
  Bell,
  Settings,
  TrendingUp,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  ExternalLink,
  Lock,
} from 'lucide-react';

export const AdminDashboard: React.FC = () => {
  const { adminReviewCert, caretakers, appointments, currentUser } = useApp();

  const rollingMonths = getRollingMonths(6);
  const currentMonthFull = getMonthName(0);
  const currentMonthShort = getShortMonthName(0);
  const defaultRevenueAmounts = [54000, 68000, 82000, 95000, 118000, 142500];
  const defaultSessionCounts = [42, 58, 76, 89, 114, 138];

  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [metrics, setMetrics] = useState<any>(() => ({
    totalUsers: 127,
    totalCaretakers: 48,
    verifiedCaretakers: 42,
    pendingVerification: 3,
    totalAppointments: 326,
    activeAppointments: 14,
    totalRevenue: 483900,
    activeSubscriptions: 86,
    instantCareRequests: 18,
    monthlyRevenue: rollingMonths.map((month, idx) => ({
      month,
      amount: defaultRevenueAmounts[idx] ?? 100000,
    })),
    monthlyAppointments: rollingMonths.map((month, idx) => ({
      month,
      count: defaultSessionCounts[idx] ?? 100,
    })),
  }));

  useEffect(() => {
    let active = true;
    fetch('/api/admin/overview')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.metrics) {
          setMetrics(data.metrics);
        }
      })
      .catch(() => {
        // Keep dynamic client-side fallback metrics
      });
    return () => {
      active = false;
    };
  }, []);

  const [usersList, setUsersList] = useState<any[]>([
    { id: 'usr_1', name: 'Rahul Sharma', email: 'rahul.s@example.com', role: 'patient', plan: 'premium', active: true, joined: getShortMonthYearLabel(-5) },
    { id: 'usr_2', name: 'Sarah Johnson, RN', email: 'sarah.j@carexpilot.com', role: 'caretaker', plan: 'premium', active: true, joined: getShortMonthYearLabel(-7) },
    { id: 'usr_3', name: 'Rajesh Nair', email: 'rajesh.n@carexpilot.com', role: 'caretaker', plan: 'free', active: true, joined: getShortMonthYearLabel(-1) },
    { id: 'usr_4', name: 'Meera Krishnan', email: 'meera.k@example.com', role: 'patient', plan: 'family', active: true, joined: getShortMonthYearLabel(-4) },
    { id: 'usr_5', name: 'Dr. Alok Mehta', email: 'admin@carexpilot.com', role: 'admin', plan: 'family', active: true, joined: getShortMonthYearLabel(-10) },
  ]);

  const toggleUserActive = (id: string) => {
    setUsersList((prev) =>
      prev.map((u) => (u.id === id ? { ...u, active: !u.active } : u))
    );
  };

  // Find all certificates pending review across all caretakers
  const pendingCerts: any[] = [];
  (caretakers || []).forEach((c) => {
    (c?.certificates || []).forEach((cert) => {
      if (cert.adminStatus === 'pending' || cert.adminStatus === 'under_review') {
        pendingCerts.push({
          ...cert,
          caretakerName: c?.name || 'Caretaker',
          caretakerAvatar: c?.avatar || 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=400&q=80',
          caretakerId: c?.id,
        });
      }
    });
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar */}
        <aside className="lg:col-span-3 bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs space-y-1">
          <div className="p-3 border-b border-slate-100 mb-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-rose-600 block">
              Clinical Governance & Admin
            </span>
            <h3 className="font-bold text-slate-900 text-sm truncate">{currentUser?.name}</h3>
            <p className="text-[11px] text-slate-500">Chief Healthcare Administrator</p>
          </div>

          {[
            { id: 'dashboard', label: 'Dashboard Overview', icon: LayoutDashboard },
            { id: 'verification', label: 'Credential Verifications', icon: FileCheck2, badge: pendingCerts.length },
            { id: 'users', label: 'User Directory', icon: Users },
            { id: 'appointments', label: 'Appointments Tracker', icon: Calendar },
            { id: 'instant_care', label: 'Instant Care Queue', icon: Zap },
            { id: 'revenue', label: 'Revenue & Subscriptions', icon: CreditCard },
          ].map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  active
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${active ? 'text-indigo-400' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </div>
                {item.badge ? (
                  <span className="text-[10px] font-bold bg-amber-500 text-slate-950 px-1.5 py-0.2 rounded-full">
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </aside>

        {/* Main Content */}
        <main className="lg:col-span-9 space-y-6">
          {/* TAB 1: OVERVIEW & DASHBOARD METRICS */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {/* Header Title */}
              <div>
                <span className="text-[11px] font-bold text-indigo-700 uppercase tracking-wider bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-200">
                  CareX Pilot Operations Hub
                </span>
                <h1 className="text-xl sm:text-2xl font-black text-slate-950 tracking-tight mt-1">
                  Executive Platform Metrics
                </h1>
                <p className="text-xs text-slate-500">Live clinical supply, demand, and verification health.</p>
              </div>

              {/* 8 Required Dashboard Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                {[
                  { label: 'Total Users', val: metrics.totalUsers, color: 'text-slate-900' },
                  { label: 'Total Caretakers', val: metrics.totalCaretakers, color: 'text-slate-900' },
                  { label: 'Verified Caretakers', val: metrics.verifiedCaretakers, color: 'text-emerald-700' },
                  { label: 'Pending Verification', val: metrics.pendingVerification, color: 'text-amber-600 font-black' },
                  { label: 'Total Appointments', val: metrics.totalAppointments, color: 'text-slate-900' },
                  { label: 'Platform Revenue', val: `₹${(metrics.totalRevenue / 1000).toFixed(1)}k`, color: 'text-indigo-700 font-black' },
                  { label: 'Active Subscriptions', val: metrics.activeSubscriptions, color: 'text-slate-900' },
                  { label: 'Instant Care Requests', val: metrics.instantCareRequests, color: 'text-amber-700 font-black' },
                ].map((stat, idx) => (
                  <div key={idx} className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs">
                    <span className="text-[11px] font-medium text-slate-500 block truncate">{stat.label}</span>
                    <span className={`text-xl sm:text-2xl font-black mt-1 block ${stat.color}`}>
                      {stat.val}
                    </span>
                  </div>
                ))}
              </div>

              {/* Monthly Revenue & Appointment Trends (Interactive Visual Charts) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Revenue Bar Chart */}
                <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                      Monthly Platform Revenue (INR)
                    </h3>
                    <span className="text-xs font-bold text-indigo-700">+22% MoM</span>
                  </div>

                  <div className="flex items-end justify-between h-40 pt-4 gap-2">
                    {metrics.monthlyRevenue.map((item: any) => {
                      const heightPercent = Math.round((item.amount / 150000) * 100);
                      return (
                        <div key={item.month} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                          <span className="text-[10px] text-slate-400 font-bold">
                            ₹{(item.amount / 1000).toFixed(0)}k
                          </span>
                          <div
                            className="w-full bg-indigo-600 hover:bg-indigo-500 rounded-t-md transition-all duration-300"
                            style={{ height: `${heightPercent}%` }}
                          ></div>
                          <span className="text-[11px] font-bold text-slate-600">{item.month}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Appointments Growth Chart */}
                <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                      Completed Care Sessions
                    </h3>
                    <span className="text-xs font-bold text-emerald-700">
                      {(metrics.monthlyAppointments?.[metrics.monthlyAppointments.length - 1]?.count ?? 138)} {currentMonthShort}
                    </span>
                  </div>

                  <div className="flex items-end justify-between h-40 pt-4 gap-2">
                    {(metrics.monthlyAppointments || rollingMonths.map((month, idx) => ({
                      month,
                      count: defaultSessionCounts[idx] ?? 100,
                    }))).map((item: any) => {
                      const heightPercent = Math.round((item.count / 150) * 100);
                      return (
                        <div key={item.month} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                          <span className="text-[10px] text-slate-400 font-bold">{item.count}</span>
                          <div
                            className="w-full bg-slate-900 hover:bg-slate-800 rounded-t-md transition-all duration-300"
                            style={{ height: `${heightPercent}%` }}
                          ></div>
                          <span className="text-[11px] font-bold text-slate-600">{item.month}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Pending Verifications Queue Preview */}
              <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="font-bold text-sm text-slate-900">
                      Credentials Awaiting Medical Board Sign-Off
                    </h3>
                    <p className="text-xs text-slate-500">
                      Review AI extracted fields and grant green ✓ VERIFIED badge.
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab('verification')}
                    className="text-xs text-indigo-700 font-bold hover:underline"
                  >
                    View All ({pendingCerts.length})
                  </button>
                </div>

                {pendingCerts.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center">No certificates awaiting review.</p>
                ) : (
                  <div className="space-y-3">
                    {pendingCerts.map((cert) => (
                      <div
                        key={cert.id}
                        className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={cert.caretakerAvatar}
                            alt={cert.caretakerName}
                            className="w-10 h-10 rounded-xl object-cover"
                          />
                          <div>
                            <h4 className="font-bold text-xs text-slate-900">{cert.title}</h4>
                            <p className="text-[11px] text-slate-500">
                              Applicant: <strong>{cert.caretakerName}</strong> · Reg #{cert.certificateNumber}
                            </p>
                            {cert.aiAnalysisResult && (
                              <p className="text-[11px] text-indigo-700 font-semibold mt-0.5">
                                AI Integrity Score: {cert.aiAnalysisResult.authenticityScore}%
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => adminReviewCert(cert.id, 'verified')}
                            className="px-3.5 py-1.5 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Approve & Verify
                          </button>
                          <button
                            onClick={() => adminReviewCert(cert.id, 'rejected')}
                            className="px-3 py-1.5 text-xs font-bold rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: CREDENTIAL VERIFICATIONS FULL QUEUE */}
          {activeTab === 'verification' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <div>
                <h3 className="font-bold text-base text-slate-900">Medical Document Verification Queue</h3>
                <p className="text-xs text-slate-500">
                  Authorized medical review workspace. AI outputs are cross-verified against official nursing councils.
                </p>
              </div>

              <div className="space-y-4">
                {caretakers.map((c) =>
                  c.certificates.map((cert) => (
                    <div
                      key={cert.id}
                      className="p-4 rounded-xl border border-slate-200 bg-white shadow-2xs space-y-3"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-bold text-xs sm:text-sm text-slate-900">{cert.title}</h4>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                                cert.adminStatus === 'verified'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {cert.adminStatus.toUpperCase()}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500">
                            Caretaker: <strong>{c.name}</strong> · Institution: {cert.institution}
                          </p>
                        </div>

                        {cert.aiAnalysisResult && (
                          <span className="text-xs font-black text-indigo-800 bg-indigo-50 px-2.5 py-1 rounded-full border border-indigo-200">
                            Score: {cert.aiAnalysisResult.authenticityScore}%
                          </span>
                        )}
                      </div>

                      {cert.aiAnalysisResult && (
                        <div className="p-3 rounded-lg bg-slate-50 text-xs space-y-1">
                          <p className="text-slate-700">
                            <strong>AI Extracted Candidate:</strong> {cert.aiAnalysisResult.candidateName}
                          </p>
                          <p className="text-slate-600 italic">"{cert.aiAnalysisResult.remarks}"</p>
                        </div>
                      )}

                      {cert.adminStatus !== 'verified' && (
                        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                          <button
                            onClick={() => adminReviewCert(cert.id, 'rejected', 'Requires higher resolution copy with official seal.')}
                            className="px-3 py-1.5 text-xs font-semibold text-rose-700 rounded-lg hover:bg-rose-50"
                          >
                            Require Resubmission
                          </button>
                          <button
                            onClick={() => adminReviewCert(cert.id, 'verified', 'Approved by Medical Board.')}
                            className="px-4 py-1.5 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs"
                          >
                            Grant Verified Badge
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 3: USER DIRECTORY */}
          {activeTab === 'users' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-bold text-base text-slate-900">User Management</h3>
                <span className="text-xs text-slate-500">{usersList.length} Registered Accounts</span>
              </div>

              <div className="divide-y divide-slate-100 text-xs">
                {usersList.map((u) => (
                  <div key={u.id} className="py-3 flex items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-slate-900">{u.name}</h4>
                        <span className="text-[10px] font-semibold text-slate-600 bg-slate-100 px-1.5 py-0.2 rounded capitalize">
                          {u.role}
                        </span>
                        <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.2 rounded uppercase">
                          {u.plan}
                        </span>
                      </div>
                      <p className="text-slate-500 text-[11px] mt-0.5">{u.email} · Member since {u.joined}</p>
                    </div>

                    <button
                      onClick={() => toggleUserActive(u.id)}
                      className={`px-3 py-1 text-xs font-bold rounded-lg border transition-colors ${
                        u.active
                          ? 'border-emerald-300 text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                          : 'border-slate-300 text-slate-400 bg-slate-50'
                      }`}
                    >
                      {u.active ? 'Active' : 'Suspended'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: APPOINTMENTS TRACKER */}
          {activeTab === 'appointments' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h3 className="font-bold text-base text-slate-900">Platform Appointments Tracker</h3>
              <div className="divide-y divide-slate-100 text-xs">
                {appointments.map((apt) => (
                  <div key={apt.id} className="py-3 flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-slate-900">
                        {apt.patientName} ↔ {apt.caretakerName}
                      </h4>
                      <p className="text-slate-500 text-[11px]">
                        {apt.careType} · {apt.date} ({apt.time}) · Ref #{apt.id}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="font-black text-slate-900 block">₹{apt.amount}</span>
                      <span className="text-[10px] font-bold text-indigo-700 uppercase bg-indigo-50 px-2 py-0.5 rounded">
                        {apt.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: INSTANT CARE */}
          {activeTab === 'instant_care' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-base text-slate-900">Instant Care Dispatch Queue</h3>
                  <p className="text-xs text-slate-500">Live priority triage tracking within 60-minute SLA.</p>
                </div>
                <span className="text-xs font-bold text-amber-800 bg-amber-100 px-2.5 py-1 rounded-full">
                  18 Requests Dispatched This Month
                </span>
              </div>

              <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/40 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-amber-900">#APT-INST-9941 · Meera Krishnan (Koramangala)</span>
                  <span className="font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
                    Caregiver In Transit
                  </span>
                </div>
                <p className="text-slate-600">Assigned Caregiver: Sarah Johnson, RN · ETA: 14 mins</p>
                <p className="text-[11px] text-slate-500">Priority Fee Paid: ₹99 · Initial 3-Hour Service Total: ₹1,355.82</p>
              </div>
            </div>
          )}

          {/* TAB 6: REVENUE */}
          {activeTab === 'revenue' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h3 className="font-bold text-base text-slate-900">Revenue & Razorpay Reconciliation</h3>
              <p className="text-xs text-slate-500">Gross transaction volume and platform commission breakdown.</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 text-xs block">{currentMonthFull} Gross Volume</span>
                  <span className="text-xl font-black text-slate-900 mt-1 block">₹1,42,500</span>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 text-xs block">Subscription Revenue</span>
                  <span className="text-xl font-black text-indigo-700 mt-1 block">₹28,600</span>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 text-xs block">GST Remitted</span>
                  <span className="text-xl font-black text-slate-900 mt-1 block">₹25,650</span>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
