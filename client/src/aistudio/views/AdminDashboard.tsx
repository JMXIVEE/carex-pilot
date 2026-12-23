import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../../lib/api';
import { ProfileSettingsPanel } from '../components/ProfileSettingsPanel';
import { MessagesPanel } from '../components/MessagesPanel';
import {
  LayoutDashboard,
  Users,
  FileCheck2,
  Calendar,
  Activity,
  CheckCircle2,
  Download,
  RefreshCw,
  UserCog,
  Sparkles,
  AlertTriangle,
  ShieldCheck,
  XCircle,
  Clock,
  MessageSquare,
} from 'lucide-react';

function safeParseJson(val: any) {
  if (!val) return {};
  if (typeof val === 'object') return val;
  try {
    return JSON.parse(val);
  } catch {
    return {};
  }
}

export const AdminDashboard: React.FC = () => {
  const { adminReviewCert, appointments, currentUser, addToast, activeChatPartnerId, openChatWith } = useApp();

  const [activeTab, setActiveTab] = useState<string>('dashboard');

  useEffect(() => {
    if (activeChatPartnerId) {
      setActiveTab('messages');
    }
  }, [activeChatPartnerId]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [docQueue, setDocQueue] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [notesByDocId, setNotesByDocId] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState<boolean>(true);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [an, us, dq, lg] = await Promise.all([
        apiRequest('/admin/analytics'),
        apiRequest('/admin/users'),
        apiRequest('/documents/admin/queue'),
        apiRequest('/admin/logs'),
      ]);
      setAnalytics(an);
      setUsersList(us.users || []);
      setDocQueue(dq.documents || []);
      setAuditLogs(lg.logs || []);
    } catch (err: any) {
      addToast('error', 'Failed to load admin data', err?.message);
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const toggleUserBlock = async (u: any) => {
    try {
      await apiRequest(`/admin/users/${u.id}/status`, {
        method: 'PATCH',
        body: { isBlocked: !u.is_blocked },
      });
      addToast('success', u.is_blocked ? 'User Unblocked' : 'User Blocked', `${u.email} updated & logged.`);
      await loadAdminData();
    } catch (err: any) {
      addToast('error', 'Update failed', err?.message);
    }
  };

  const handleCertDecision = async (docId: string, action: 'verified' | 'rejected' | 'requires_resubmission', notes?: string) => {
    await adminReviewCert(docId, action, notes);
    await loadAdminData();
  };

  const stats = analytics?.stats || {};
  const pendingDocs = docQueue.filter((d) => ['uploaded', 'ai_reviewed', 'admin_review_pending'].includes(d.status));
  const revenueBars = analytics?.charts?.revenue || [];
  const maxRev = Math.max(1000, ...revenueBars.map((r: any) => Number(r.revenue || 0)));
  const growthBars = analytics?.charts?.userGrowth || [];
  const maxUsers = Math.max(5, ...growthBars.map((g: any) => Number(g.users || 0)));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar */}
        <aside className="lg:col-span-3 bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs space-y-1">
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className="w-full text-left p-3 border-b border-slate-100 mb-2 flex items-center gap-3 hover:bg-slate-50 rounded-xl transition-colors"
            title="Edit admin profile & photo"
          >
            {currentUser?.photoUrl ? (
              <img
                src={currentUser.photoUrl}
                alt={currentUser.name}
                className="w-11 h-11 rounded-xl object-cover border border-rose-200 shrink-0"
              />
            ) : (
              <div className="w-11 h-11 rounded-xl bg-rose-600 text-white font-black text-sm flex items-center justify-center uppercase shrink-0">
                {currentUser?.name?.charAt(0) || 'A'}
              </div>
            )}
            <div className="min-w-0">
              <span className="text-[10px] font-black uppercase tracking-wider text-rose-600 block">
                Clinical Governance &amp; Admin
              </span>
              <h3 className="font-bold text-slate-900 text-sm truncate">{currentUser?.name}</h3>
              <p className="text-[11px] text-slate-500 truncate">{currentUser?.email}</p>
            </div>
          </button>

          {[
            { id: 'dashboard', label: 'Dashboard Overview', icon: LayoutDashboard },
            { id: 'verification', label: 'Credential Verifications', icon: FileCheck2, badge: pendingDocs.length },
            { id: 'messages', label: 'Messages (Chat)', icon: MessageSquare },
            { id: 'profile', label: 'My Profile & Photo', icon: UserCog },
            { id: 'users', label: 'User Directory', icon: Users },
            { id: 'appointments', label: 'Appointments Tracker', icon: Calendar },
            { id: 'logs', label: 'Audit Logs', icon: Activity },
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
                  <span className="text-[10px] font-bold bg-amber-500 text-slate-950 px-1.5 py-0.5 rounded-full">
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </aside>

        {/* Main Content */}
        <main className="lg:col-span-9 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold text-indigo-700 uppercase tracking-wider bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-200">
                CareX Pilot Operations Hub
              </span>
              <h1 className="text-xl sm:text-2xl font-black text-slate-950 tracking-tight mt-1">
                Live Platform Metrics (MySQL)
              </h1>
            </div>
            <button
              onClick={loadAdminData}
              disabled={loading}
              data-testid="admin-refresh-btn"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 shadow-2xs"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-indigo-600' : ''}`} />
              Refresh
            </button>
          </div>

          {activeTab === 'profile' && <ProfileSettingsPanel />}

          {activeTab === 'messages' && <MessagesPanel initialPartnerId={activeChatPartnerId} />}

          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {/* Pending Gemini-Reviewed Caretaker Approval Alert */}
              {pendingDocs.length > 0 && (
                <div
                  data-testid="admin-pending-requests-banner"
                  className="p-4 rounded-2xl bg-amber-50 border-2 border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <Sparkles className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div className="text-xs text-amber-950">
                      <p className="font-black text-sm">
                        {pendingDocs.length} Caretaker Verification Request{pendingDocs.length === 1 ? '' : 's'} Ready for Your Decision
                      </p>
                      <p className="mt-0.5 text-amber-900">
                        Gemini AI has already inspected the uploaded certificate{pendingDocs.length === 1 ? '' : 's'}. Review the AI report and click Approve or Reject.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('verification')}
                    className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shrink-0 shadow-xs"
                  >
                    Review Requests ({pendingDocs.length})
                  </button>
                </div>
              )}
              {/* 8 Real MySQL Dashboard KPI Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                {[
                  { label: 'Total Users', val: stats.totalUsers ?? 0, color: 'text-slate-900' },
                  { label: 'Total Caretakers', val: stats.totalCaretakers ?? 0, color: 'text-slate-900' },
                  { label: 'Verified Caretakers', val: stats.verifiedCaretakers ?? 0, color: 'text-emerald-700' },
                  { label: 'Pending Documents', val: stats.pendingDocuments ?? 0, color: 'text-amber-600 font-black' },
                  { label: 'Total Appointments', val: stats.totalAppointments ?? 0, color: 'text-slate-900' },
                  { label: 'Total Revenue', val: `₹${stats.totalRevenueInr ?? 0}`, color: 'text-indigo-700 font-black' },
                  { label: 'Active Paid Subs', val: stats.activeSubscriptions ?? 0, color: 'text-slate-900' },
                  { label: 'Instant Care', val: stats.instantCareRequests ?? 0, color: 'text-amber-700 font-black' },
                ].map((stat, idx) => (
                  <div key={idx} className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs">
                    <span className="text-[11px] font-medium text-slate-500 block truncate">{stat.label}</span>
                    <span className={`text-xl sm:text-2xl font-black mt-1 block tabular-nums ${stat.color}`}>
                      {stat.val}
                    </span>
                  </div>
                ))}
              </div>

              {/* Integration Modes (Live vs Mock) Table */}
              <div className="rounded-2xl bg-white border border-slate-200 shadow-2xs overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Integration Modes (Live vs Mock)
                  </h3>
                  <span className="text-[11px] text-slate-500">Configured via server/.env</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 uppercase text-[10px]">
                      <tr>
                        <th className="px-5 py-2.5">Service</th>
                        <th className="px-5 py-2.5">Mode</th>
                        <th className="px-5 py-2.5">Detail</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {analytics?.integrations &&
                        Object.entries(analytics.integrations).map(([service, info]: [string, any]) => (
                          <tr key={service}>
                            <td className="px-5 py-2.5 font-bold capitalize text-slate-900">{service}</td>
                            <td className="px-5 py-2.5">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                  info.live
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {info.mode}
                              </span>
                            </td>
                            <td className="px-5 py-2.5 text-slate-600">{info.label}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Real Database Charts */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-4">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-2">
                    Monthly User Growth (MySQL)
                  </h3>
                  {growthBars.length === 0 ? (
                    <p className="text-xs text-slate-400 py-8 text-center">No user data yet.</p>
                  ) : (
                    <div className="flex items-end justify-between h-36 pt-4 gap-3">
                      {growthBars.map((item: any) => (
                        <div key={item.month} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                          <span className="text-[10px] text-slate-500 font-bold">{item.users}</span>
                          <div
                            className="w-full max-w-[48px] bg-indigo-600 rounded-t-md transition-all"
                            style={{ height: `${Math.max(12, Math.round((item.users / maxUsers) * 100))}%` }}
                          />
                          <span className="text-[11px] font-bold text-slate-600">{item.month}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-4">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-2">
                    Monthly Verified Revenue (INR)
                  </h3>
                  {revenueBars.length === 0 ? (
                    <p className="text-xs text-slate-400 py-8 text-center">No completed transactions yet.</p>
                  ) : (
                    <div className="flex items-end justify-between h-36 pt-4 gap-3">
                      {revenueBars.map((item: any) => (
                        <div key={item.month} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                          <span className="text-[10px] text-slate-500 font-bold">₹{item.revenue}</span>
                          <div
                            className="w-full max-w-[48px] bg-slate-900 rounded-t-md transition-all"
                            style={{ height: `${Math.max(12, Math.round((item.revenue / maxRev) * 100))}%` }}
                          />
                          <span className="text-[11px] font-bold text-slate-600">{item.month}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'verification' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <div>
                <h3 className="font-bold text-base text-slate-900">
                  Caretaker Verification Requests (Gemini AI Checked → Admin Final Decision)
                </h3>
                <p className="text-xs text-slate-500">
                  Gemini AI inspects every uploaded certificate first and sends its recommendation here. You make the final Approve / Request Resubmission / Reject decision (recorded in <code className="font-mono">admin_logs</code>).
                </p>
              </div>
              {docQueue.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">No caretaker documents uploaded yet.</p>
              ) : (
                <div className="space-y-4">
                  {docQueue.map((doc) => {
                    const extracted = safeParseJson(doc.extracted_json);
                    const analysis = safeParseJson(doc.analysis_json);
                    const issues = safeParseJson(doc.issues_json);
                    const allIssues = [
                      ...(issues.suspiciousIndicators || []),
                      ...(issues.inconsistencies || []),
                      ...(issues.missingInformation || []),
                    ];
                    const rec = String(doc.ai_recommendation || 'manual_review').toLowerCase();
                    const score = typeof analysis.authenticityScore === 'number' ? analysis.authenticityScore : null;
                    const noteVal = notesByDocId[doc.id] ?? '';

                    return (
                      <div key={doc.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="font-bold text-xs sm:text-sm text-slate-900 capitalize">
                                {String(doc.document_type || '').replaceAll('_', ' ')}
                              </h4>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                                  doc.status === 'verified'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : doc.status === 'rejected'
                                    ? 'bg-rose-100 text-rose-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {String(doc.status).replaceAll('_', ' ')}
                              </span>
                              {doc.is_mock_ai ? (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-900">
                                  [MOCK AI]
                                </span>
                              ) : (
                                <span
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded inline-flex items-center gap-1 ${
                                    rec === 'approve'
                                      ? 'bg-emerald-100 text-emerald-900 border border-emerald-200'
                                      : rec === 'reject'
                                      ? 'bg-rose-100 text-rose-900 border border-rose-200'
                                      : 'bg-indigo-100 text-indigo-900 border border-indigo-200'
                                  }`}
                                >
                                  <Sparkles className="w-3 h-3" />
                                  Gemini AI: {analysis.isQualifiedCaretaker ? 'Qualified' : 'Not Verified'} · Recommends {rec.toUpperCase()}
                                  {score != null ? ` (${score}%)` : ''}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-600 mt-1">
                              Applicant: <strong>{doc.caretaker_name}</strong> ({doc.caretaker_email}) · File: <code className="font-mono text-[11px]">{doc.original_filename}</code>
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            {doc.caretaker_user_id && (
                              <button
                                type="button"
                                onClick={() => openChatWith(doc.caretaker_user_id)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-50 border border-indigo-200 text-xs font-bold text-indigo-800 hover:bg-indigo-100"
                              >
                                <MessageSquare className="w-3.5 h-3.5" /> Chat
                              </button>
                            )}
                            <a
                              href={`/api/documents/${doc.id}/download`}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold text-indigo-700 hover:bg-indigo-50"
                            >
                              <Download className="w-3.5 h-3.5" /> Inspect Certificate
                            </a>
                          </div>
                        </div>

                        {/* Gemini AI Analysis Summary & Extracted Details */}
                        <div className="p-3.5 rounded-xl bg-white border border-slate-200/90 space-y-2.5 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-black uppercase tracking-wider text-indigo-700 flex items-center gap-1">
                              <Sparkles className="w-3.5 h-3.5" />
                              Gemini AI Inspection Report
                            </span>
                            {doc.model_name && (
                              <span className="text-[10px] text-slate-400 font-mono">{doc.model_name}</span>
                            )}
                          </div>
                          {analysis.summary && (
                            <p className="text-slate-700 leading-relaxed">{analysis.summary}</p>
                          )}
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-[11px]">
                            <div className="p-2 rounded-lg bg-slate-50">
                              <span className="text-[10px] text-slate-400 block uppercase font-bold">Candidate</span>
                              <strong className="text-slate-800">{extracted.candidateName || '—'}</strong>
                            </div>
                            <div className="p-2 rounded-lg bg-slate-50">
                              <span className="text-[10px] text-slate-400 block uppercase font-bold">Qualification</span>
                              <strong className="text-slate-800">{extracted.qualification || '—'}</strong>
                            </div>
                            <div className="p-2 rounded-lg bg-slate-50">
                              <span className="text-[10px] text-slate-400 block uppercase font-bold">Institution</span>
                              <strong className="text-slate-800">{extracted.institution || '—'}</strong>
                            </div>
                            <div className="p-2 rounded-lg bg-slate-50">
                              <span className="text-[10px] text-slate-400 block uppercase font-bold">Cert #</span>
                              <strong className="text-slate-800">{extracted.certificateNumber || '—'}</strong>
                            </div>
                          </div>

                          {allIssues.length > 0 && (
                            <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-950 space-y-1">
                              <p className="font-bold flex items-center gap-1">
                                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                                Gemini AI Flags / Notes:
                              </p>
                              <ul className="list-disc pl-4 space-y-0.5">
                                {allIssues.map((item: string, idx: number) => (
                                  <li key={idx}>{item}</li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {doc.admin_notes && (
                            <p className="text-[11px] text-indigo-800 font-semibold pt-1 border-t border-slate-100">
                              Admin Decision Note: {doc.admin_notes}
                            </p>
                          )}
                        </div>

                        {/* Admin Decision Bar */}
                        {doc.status !== 'verified' ? (
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-slate-200/80">
                            <input
                              type="text"
                              value={noteVal}
                              onChange={(e) =>
                                setNotesByDocId((prev) => ({ ...prev, [doc.id]: e.target.value }))
                              }
                              placeholder="Optional note for caretaker (e.g., Approved after review / Upload clearer scan)"
                              className="flex-1 px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white outline-none focus:border-indigo-500"
                            />
                            <div className="flex flex-wrap justify-end gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  handleCertDecision(
                                    doc.id,
                                    'requires_resubmission',
                                    noteVal.trim() || 'Please upload a clearer, valid qualification certificate.'
                                  )
                                }
                                className="px-3 py-2 text-xs font-semibold text-amber-800 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 inline-flex items-center gap-1"
                              >
                                <Clock className="w-3.5 h-3.5" />
                                Request Resubmit
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleCertDecision(
                                    doc.id,
                                    'rejected',
                                    noteVal.trim() || 'Certificate rejected by administrator.'
                                  )
                                }
                                className="px-3 py-2 text-xs font-semibold text-rose-700 rounded-lg bg-white border border-rose-200 hover:bg-rose-50 inline-flex items-center gap-1"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                Reject
                              </button>
                              <button
                                type="button"
                                data-testid={`admin-approve-${doc.id}`}
                                onClick={() =>
                                  handleCertDecision(
                                    doc.id,
                                    'verified',
                                    noteVal.trim() || 'Approved & verified by administrator after Gemini AI check.'
                                  )
                                }
                                className="px-4 py-2 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white inline-flex items-center gap-1 shadow-xs"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Approve &amp; Verify
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between pt-2 border-t border-slate-200/80 text-xs text-emerald-700 font-bold">
                            <span className="inline-flex items-center gap-1.5">
                              <ShieldCheck className="w-4 h-4" />
                              Approved by Administrator — Caretaker Verified Badge Active
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'users' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-bold text-base text-slate-900">Registered Accounts (MySQL)</h3>
                <span className="text-xs text-slate-500">{usersList.length} Total</span>
              </div>
              <div className="divide-y divide-slate-100 text-xs">
                {usersList.map((u) => (
                  <div key={u.id} className="py-3 flex items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-slate-900">{u.full_name}</h4>
                        <span className="text-[10px] font-semibold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded capitalize">
                          {u.role}
                        </span>
                        {u.is_demo ? (
                          <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded">
                            Demo data
                          </span>
                        ) : null}
                      </div>
                      <p className="text-slate-500 text-[11px] mt-0.5">{u.email}</p>
                    </div>
                    {u.role !== 'admin' && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => openChatWith(u.id)}
                          data-testid={`admin-chat-user-${u.id}`}
                          className="px-3 py-1 text-xs font-bold rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 inline-flex items-center gap-1"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          Chat
                        </button>
                        <button
                          onClick={() => toggleUserBlock(u)}
                          className={`px-3 py-1 text-xs font-bold rounded-lg border transition-colors ${
                            !u.is_blocked
                              ? 'border-emerald-300 text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                              : 'border-rose-300 text-rose-700 bg-rose-50 hover:bg-rose-100'
                          }`}
                        >
                          {u.is_blocked ? 'Blocked (Unblock)' : 'Active (Block)'}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'appointments' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h3 className="font-bold text-base text-slate-900">Platform Appointments (MySQL)</h3>
              {appointments.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">No appointments booked yet.</p>
              ) : (
                <div className="divide-y divide-slate-100 text-xs">
                  {appointments.map((apt) => (
                    <div key={apt.id} className="py-3 flex items-center justify-between">
                      <div>
                        <h4 className="font-bold text-slate-900">
                          {apt.patientName} ↔ {apt.caretakerName}
                        </h4>
                        <p className="text-slate-500 text-[11px]">
                          {apt.careType} · {apt.date} ({apt.time})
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
              )}
            </div>
          )}

          {activeTab === 'logs' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h3 className="font-bold text-base text-slate-900">Administrator Audit Logs</h3>
              {auditLogs.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">No admin actions logged yet.</p>
              ) : (
                <div className="divide-y divide-slate-100 text-xs">
                  {auditLogs.map((l) => (
                    <div key={l.id} className="py-2.5 flex items-center justify-between gap-4">
                      <div>
                        <span className="font-bold text-slate-900">{l.action}</span>{' '}
                        <span className="text-slate-500">on {l.entity_type} by {l.admin_name}</span>
                      </div>
                      <span className="text-[11px] text-slate-400 tabular-nums">
                        {new Date(l.created_at).toLocaleString()}
                      </span>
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
