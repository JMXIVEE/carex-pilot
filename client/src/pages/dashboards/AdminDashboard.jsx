import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  CalendarClock,
  CreditCard,
  Download,
  FileCheck2,
  FileWarning,
  LayoutDashboard,
  Mail,
  RefreshCw,
  ShieldCheck,
  Star,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DashboardShell } from '../../components/layout/DashboardShell';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Badge, Card } from '../../components/ui/Feedback';
import { useToast } from '../../components/ui/Toast';
import { apiRequest } from '../../lib/api';

const PIE_COLORS = ['#8EB69B', '#2F7F79', '#DAF1DE', '#235347', '#D9A441'];

export function AdminDashboard() {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);

  const [analytics, setAnalytics] = useState(null);
  const [users, setUsers] = useState([]);
  const [docs, setDocs] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [logs, setLogs] = useState([]);
  const [decisionNote, setDecisionNote] = useState({});
  const [blockTarget, setBlockTarget] = useState(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [an, us, dq, ap, sb, rv, cp, cm, lg] = await Promise.all([
        apiRequest('/admin/analytics'),
        apiRequest('/admin/users'),
        apiRequest('/documents/admin/queue'),
        apiRequest('/appointments'),
        apiRequest('/admin/subscriptions'),
        apiRequest('/admin/reviews'),
        apiRequest('/complaints'),
        apiRequest('/admin/contact-messages'),
        apiRequest('/admin/logs'),
      ]);
      setAnalytics(an);
      setUsers(us.users || []);
      setDocs(dq.documents || []);
      setAppointments(ap.appointments || []);
      setSubscriptions(sb.subscriptions || []);
      setReviews(rv.reviews || []);
      setComplaints(cp.complaints || []);
      setContacts(cm.messages || []);
      setLogs(lg.logs || []);
    } catch (err) {
      showToast(err.message || 'Failed to load admin data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function decideDoc(docId, decision) {
    try {
      await apiRequest(`/documents/admin/${docId}/decision`, {
        method: 'POST',
        body: { decision, notes: decisionNote[docId] || '' },
      });
      showToast(`Document marked ${decision.replaceAll('_', ' ')}.`, 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function toggleBlockUser() {
    if (!blockTarget) return;
    try {
      await apiRequest(`/admin/users/${blockTarget.id}/status`, {
        method: 'PATCH',
        body: { isBlocked: !blockTarget.is_blocked },
      });
      showToast(blockTarget.is_blocked ? 'User unblocked.' : 'User blocked.', 'success');
      setBlockTarget(null);
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  const navItems = [
    { key: 'overview', label: 'Dashboard', Icon: LayoutDashboard },
    { key: 'documents', label: 'Document Verification', Icon: FileCheck2, badgeCount: analytics?.stats?.pendingDocuments || 0 },
    { key: 'users', label: 'Users', Icon: Users },
    { key: 'appointments', label: 'Appointments', Icon: CalendarClock },
    { key: 'subscriptions', label: 'Subscriptions', Icon: CreditCard },
    { key: 'reviews', label: 'Reviews', Icon: Star },
    { key: 'complaints', label: 'Complaints', Icon: FileWarning },
    { key: 'contacts', label: 'Contact Messages', Icon: Mail },
    { key: 'logs', label: 'Audit Logs', Icon: Activity },
  ];

  const stats = analytics?.stats || {};

  return (
    <DashboardShell
      roleTheme="admin"
      roleLabel="Administrator"
      navItems={navItems}
      activeKey={activeTab}
      onSelect={setActiveTab}
      title="Platform Operations"
      subtitle="Dark Navy · Table & Recharts-led oversight"
      headerActions={
        <Button variant="sage" size="sm" loading={loading} onClick={loadAll} data-testid="admin-refresh-btn">
          <RefreshCw className="h-4 w-4" /> Refresh
        </Button>
      }
    >
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              ['Total Users', stats.totalUsers ?? 0],
              ['Verified Caretakers', stats.verifiedCaretakers ?? 0],
              ['Pending Documents', stats.pendingDocuments ?? 0],
              ['Total Appointments', stats.totalAppointments ?? 0],
              ['Completed Care', stats.completedAppointments ?? 0],
              ['Active Paid Subs', stats.activeSubscriptions ?? 0],
              ['Total Revenue', `₹${stats.totalRevenueInr ?? 0}`],
              ['Open Complaints', stats.pendingComplaints ?? 0],
            ].map(([label, val]) => (
              <div key={label} className="rounded-card border border-navy-border bg-navy-card p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-sage">{label}</p>
                <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-white">{val}</p>
              </div>
            ))}
          </div>

          {/* Real Recharts Analytics Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rounded-card border border-navy-border bg-navy-card p-5 space-y-3">
              <h2 className="font-display text-sm font-bold text-white flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-sage" /> User Growth
              </h2>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics?.charts?.userGrowth || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E3E50" />
                    <XAxis dataKey="month" stroke="#8EB69B" fontSize={12} />
                    <YAxis stroke="#8EB69B" fontSize={12} allowDecimals={false} />
                    <Tooltip contentStyle={{ background: '#0B1F2A', border: '1px solid #1E3E50', color: '#F6F4EE' }} />
                    <Bar dataKey="users" fill="#8EB69B" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-card border border-navy-border bg-navy-card p-5 space-y-3">
              <h2 className="font-display text-sm font-bold text-white">Subscription Distribution</h2>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={analytics?.charts?.subscriptions || []} dataKey="value" nameKey="name" outerRadius={80} label>
                      {(analytics?.charts?.subscriptions || []).map((_, idx) => (
                        <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ background: '#0B1F2A', border: '1px solid #1E3E50', color: '#F6F4EE' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Integration status table */}
          <div className="rounded-card border border-navy-border bg-navy-card overflow-hidden">
            <div className="px-5 py-3 border-b border-navy-border font-display text-sm font-bold text-white">
              Integration Modes (Live vs Mock)
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-navy-border text-xs uppercase text-sage">
                  <tr>
                    <th className="px-5 py-2.5">Service</th>
                    <th className="px-5 py-2.5">Mode</th>
                    <th className="px-5 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-border/60">
                  {analytics?.integrations &&
                    Object.entries(analytics.integrations).map(([service, info]) => (
                      <tr key={service}>
                        <td className="px-5 py-2.5 font-medium capitalize text-white">{service}</td>
                        <td className="px-5 py-2.5"><Badge variant={info.live ? 'mint' : 'amber'}>{info.mode}</Badge></td>
                        <td className="px-5 py-2.5 text-mint/80">{info.label}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'documents' && (
        <div className="space-y-4">
          {docs.length === 0 ? (
            <div className="rounded-card border border-navy-border bg-navy-card p-8 text-center text-sm text-mint/75">
              No caretaker documents uploaded yet.
            </div>
          ) : (
            docs.map((d) => (
              <div key={d.id} className="rounded-card border border-navy-border bg-navy-card p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-display font-bold text-white">
                      {d.caretaker_name} — <span className="capitalize">{d.document_type.replaceAll('_', ' ')}</span>
                    </p>
                    <p className="text-xs text-mint/70">{d.original_filename} · AI rec: {d.ai_recommendation || 'none'}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {d.is_mock_ai ? <Badge variant="amber">[MOCK AI]</Badge> : null}
                    <Badge variant={d.status === 'verified' ? 'mint' : 'navy'}>{d.status.replaceAll('_', ' ')}</Badge>
                    <a
                      href={`/api/documents/${d.id}/download`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-sage hover:underline"
                    >
                      <Download className="h-3.5 w-3.5" /> Download
                    </a>
                  </div>
                </div>
                <input
                  type="text"
                  placeholder="Optional verification notes..."
                  value={decisionNote[d.id] || ''}
                  onChange={(e) => setDecisionNote((p) => ({ ...p, [d.id]: e.target.value }))}
                  className="w-full h-10 rounded-ctrl border border-navy-border bg-navy px-3 text-sm text-warm"
                />
                <div className="flex flex-wrap gap-2">
                  <Button variant="sage" size="sm" onClick={() => decideDoc(d.id, 'approved')} data-testid="admin-approve-doc">
                    <ShieldCheck className="h-4 w-4" /> Approve &amp; Verify
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => decideDoc(d.id, 'resubmission_required')}>
                    Request Resubmission
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => decideDoc(d.id, 'rejected')}>
                    Reject
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'users' && (
        <div className="rounded-card border border-navy-border bg-navy-card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-navy-border text-xs uppercase text-sage">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-border/60">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3 text-white font-medium">{u.full_name} {u.is_demo ? <Badge variant="amber">Demo</Badge> : null}</td>
                  <td className="px-4 py-3 text-mint/80">{u.email}</td>
                  <td className="px-4 py-3 capitalize text-sage">{u.role}</td>
                  <td className="px-4 py-3"><Badge variant={u.is_blocked ? 'red' : 'mint'}>{u.is_blocked ? 'Blocked' : 'Active'}</Badge></td>
                  <td className="px-4 py-3">
                    {u.role !== 'admin' && (
                      <Button variant={u.is_blocked ? 'sage' : 'danger'} size="sm" onClick={() => setBlockTarget(u)}>
                        {u.is_blocked ? 'Unblock' : 'Block'}
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'appointments' && (
        <div className="rounded-card border border-navy-border bg-navy-card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-navy-border text-xs uppercase text-sage">
              <tr>
                <th className="px-4 py-3">Patient</th>
                <th className="px-4 py-3">Caretaker</th>
                <th className="px-4 py-3">Date / Slot</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-border/60">
              {appointments.map((a) => (
                <tr key={a.id}>
                  <td className="px-4 py-3 text-white">{a.patientName}</td>
                  <td className="px-4 py-3 text-mint/80">{a.caretakerName}</td>
                  <td className="px-4 py-3 text-mint/80 tabular-nums">{a.slotDate} {a.startTime}–{a.endTime}</td>
                  <td className="px-4 py-3"><Badge variant="navy">{a.status}</Badge></td>
                  <td className="px-4 py-3 tabular-nums text-white">₹{a.amountInr}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'subscriptions' && (
        <div className="rounded-card border border-navy-border bg-navy-card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-navy-border text-xs uppercase text-sage">
              <tr><th className="px-4 py-3">User</th><th className="px-4 py-3">Plan</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Price</th></tr>
            </thead>
            <tbody className="divide-y divide-navy-border/60">
              {subscriptions.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3 text-white">{s.full_name}</td>
                  <td className="px-4 py-3 capitalize text-sage">{s.plan}</td>
                  <td className="px-4 py-3"><Badge variant="navy">{s.status}</Badge></td>
                  <td className="px-4 py-3 tabular-nums text-white">₹{s.price_inr}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'reviews' && (
        <div className="space-y-3">
          {reviews.map((r) => (
            <div key={r.id} className="rounded-card border border-navy-border bg-navy-card p-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-white font-semibold">{r.patient_name} → {r.caretaker_name} ({Number(r.average_score).toFixed(1)}/5)</p>
                <p className="text-sm text-mint/80">{r.comment}</p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={async () => {
                  await apiRequest(`/admin/reviews/${r.id}/visibility`, { method: 'PATCH', body: { isHidden: !r.is_hidden } });
                  loadAll();
                }}
              >
                {r.is_hidden ? 'Restore' : 'Hide'}
              </Button>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'complaints' && (
        <div className="space-y-3">
          {complaints.map((c) => (
            <div key={c.id} className="rounded-card border border-navy-border bg-navy-card p-4 space-y-2">
              <div className="flex justify-between">
                <p className="text-white font-semibold">{c.subject}</p>
                <Badge variant="amber">{c.status}</Badge>
              </div>
              <p className="text-sm text-mint/80">{c.description}</p>
              <div className="flex gap-2">
                <Button variant="sage" size="sm" onClick={async () => { await apiRequest(`/admin/complaints/${c.id}`, { method: 'PATCH', body: { status: 'resolved' } }); loadAll(); }}>Resolve</Button>
                <Button variant="secondary" size="sm" onClick={async () => { await apiRequest(`/admin/complaints/${c.id}`, { method: 'PATCH', body: { status: 'dismissed' } }); loadAll(); }}>Dismiss</Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'contacts' && (
        <div className="space-y-3">
          {contacts.map((m) => (
            <div key={m.id} className="rounded-card border border-navy-border bg-navy-card p-4 space-y-1">
              <p className="text-white font-semibold">{m.subject} — {m.name} ({m.email})</p>
              <p className="text-sm text-mint/80">{m.message}</p>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'logs' && (
        <div className="rounded-card border border-navy-border bg-navy-card overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-navy-border uppercase text-sage">
              <tr><th className="px-4 py-3">Time</th><th className="px-4 py-3">Admin</th><th className="px-4 py-3">Action</th><th className="px-4 py-3">Entity</th></tr>
            </thead>
            <tbody className="divide-y divide-navy-border/60 text-mint/85">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="px-4 py-2.5 tabular-nums">{new Date(l.created_at).toLocaleString()}</td>
                  <td className="px-4 py-2.5 text-white">{l.admin_name}</td>
                  <td className="px-4 py-2.5">{l.action}</td>
                  <td className="px-4 py-2.5">{l.entity_type}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(blockTarget)}
        title={blockTarget?.is_blocked ? 'Unblock user account?' : 'Block user account?'}
        description={`Change access status for ${blockTarget?.email || ''}. This action is recorded in admin_logs.`}
        confirmLabel={blockTarget?.is_blocked ? 'Unblock' : 'Block'}
        onConfirm={toggleBlockUser}
        onClose={() => setBlockTarget(null)}
      />
    </DashboardShell>
  );
}
