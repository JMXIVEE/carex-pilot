import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Bell,
  Bot,
  CalendarClock,
  CreditCard,
  FileWarning,
  LayoutDashboard,
  Plus,
  Send,
  Sparkles,
  Star,
  Trash2,
  UserRound,
  Zap,
  ClipboardList,
  Crown,
} from 'lucide-react';
import { DashboardShell } from '../../components/layout/DashboardShell';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Alert, Badge, Card, Skeleton } from '../../components/ui/Feedback';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { useToast } from '../../components/ui/Toast';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../lib/api';

const CARE_TYPES = [
  'Elderly Care',
  'Disability Assistance',
  'Personal Care',
  'Companion Care',
  'Mobility Assistance',
  'Medication Assistance',
  'Post-Hospital Support',
  'Daily Assistance',
];

export function PatientDashboard() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const activeTab = params.get('tab') || 'overview';

  const [overview, setOverview] = useState(null);
  const [profiles, setProfiles] = useState([]);
  const [requirements, setRequirements] = useState([]);
  const [matches, setMatches] = useState([]);
  const [matchQuota, setMatchQuota] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [payments, setPayments] = useState([]);
  const [subInfo, setSubInfo] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [instantRequests, setInstantRequests] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);

  const [confirmCancelAppt, setConfirmCancelAppt] = useState(null);
  const [reviewAppt, setReviewAppt] = useState(null);
  const [reviewForm, setReviewForm] = useState({
    professionalism: 5,
    punctuality: 5,
    careQuality: 5,
    communication: 5,
    overallExperience: 5,
    comment: '',
  });

  const [newProfile, setNewProfile] = useState({ fullName: '', age: '', city: 'Bengaluru', area: '', address: '', emergencyContact: '' });
  const [newReq, setNewReq] = useState({
    careType: 'Elderly Care',
    requiredSkills: 'Elderly Care, Medication Assistance',
    city: 'Bengaluru',
    preferredDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    preferredStartTime: '09:00',
    serviceDurationHours: 2,
    specialRequirements: '',
  });
  const [instantForm, setInstantForm] = useState({
    careType: 'Elderly Care',
    city: 'Bengaluru',
    area: '',
    preferredDate: new Date().toISOString().slice(0, 10),
    preferredTime: '14:00',
    durationHours: 2,
    notes: '',
  });
  const [complaintForm, setComplaintForm] = useState({ subject: '', description: '' });

  // CareX AI Assistant state
  const [chatInput, setChatInput] = useState('');
  const [chatBusy, setChatBusy] = useState(false);
  const [chatError, setChatError] = useState('');
  const [chatHistory, setChatHistory] = useState([
    {
      role: 'assistant',
      content: 'Ask me about finding caretakers, booking steps, subscriptions, or general caregiving guidance. For emergencies, call 112 or 108 immediately.',
    },
  ]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [ov, pr, rq, ap, py, sb, nt, ic, cp] = await Promise.all([
        apiRequest('/patient/overview'),
        apiRequest('/patient/profiles'),
        apiRequest('/patient/requirements'),
        apiRequest('/appointments'),
        apiRequest('/payments'),
        apiRequest('/payments/subscription'),
        apiRequest('/notifications'),
        apiRequest('/appointments/instant/requests'),
        apiRequest('/complaints'),
      ]);
      setOverview(ov);
      setProfiles(pr.profiles || []);
      setRequirements(rq.requirements || []);
      setAppointments(ap.appointments || []);
      setPayments(py.payments || []);
      setSubInfo(sb);
      setNotifications(nt.notifications || []);
      setInstantRequests(ic.requests || []);
      setComplaints(cp.complaints || []);
    } catch (err) {
      showToast(err.message || 'Could not load dashboard.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  function selectTab(key) {
    setParams({ tab: key });
  }

  async function handleAddProfile(e) {
    e.preventDefault();
    try {
      await apiRequest('/patient/profiles', {
        method: 'POST',
        body: { ...newProfile, age: newProfile.age ? Number(newProfile.age) : null },
      });
      showToast('Patient profile added.', 'success');
      setNewProfile({ fullName: '', age: '', city: 'Bengaluru', area: '', address: '', emergencyContact: '' });
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleAddRequirement(e) {
    e.preventDefault();
    try {
      await apiRequest('/patient/requirements', {
        method: 'POST',
        body: {
          ...newReq,
          patientId: profiles[0]?.id || null,
          serviceDurationHours: Number(newReq.serviceDurationHours),
        },
      });
      showToast('Care requirement saved.', 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function runSmartMatch(reqId) {
    try {
      const res = await apiRequest(`/matching/requirement/${reqId}`);
      setMatches(res.caretakers || []);
      setMatchQuota(res.quota);
      selectTab('matches');
      showToast(`Found ${res.caretakers?.length || 0} smart match(es).`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function confirmCancel() {
    if (!confirmCancelAppt) return;
    try {
      await apiRequest(`/appointments/${confirmCancelAppt.id}/status`, {
        method: 'PATCH',
        body: { status: 'cancelled' },
      });
      showToast('Appointment cancelled.', 'success');
      setConfirmCancelAppt(null);
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function submitReview(e) {
    e.preventDefault();
    if (!reviewAppt) return;
    try {
      await apiRequest('/reviews', {
        method: 'POST',
        body: {
          appointmentId: reviewAppt.id,
          professionalism: Number(reviewForm.professionalism),
          punctuality: Number(reviewForm.punctuality),
          careQuality: Number(reviewForm.careQuality),
          communication: Number(reviewForm.communication),
          overallExperience: Number(reviewForm.overallExperience),
          comment: reviewForm.comment,
        },
      });
      showToast('Review submitted. Thank you!', 'success');
      setReviewAppt(null);
      setReviewForm({ professionalism: 5, punctuality: 5, careQuality: 5, communication: 5, overallExperience: 5, comment: '' });
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleInstantCare(e) {
    e.preventDefault();
    try {
      const res = await apiRequest('/appointments/instant', { method: 'POST', body: instantForm });
      const order = await apiRequest('/payments/order', {
        method: 'POST',
        body: { purpose: 'instant_care', instantCareRequestId: res.request.id },
      });
      navigate(`/payments/checkout/${order.payment.id}`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleUpgrade(plan) {
    try {
      const order = await apiRequest('/payments/order', {
        method: 'POST',
        body: { purpose: 'subscription', plan },
      });
      navigate(`/payments/checkout/${order.payment.id}`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleCancelSub() {
    try {
      await apiRequest('/payments/subscription/cancel', { method: 'POST' });
      showToast('Paid subscription cancelled.', 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function sendChat(e) {
    e.preventDefault();
    if (!chatInput.trim()) return;
    setChatError('');
    const msg = chatInput.trim();
    setChatHistory((p) => [...p, { role: 'user', content: msg }]);
    setChatInput('');
    setChatBusy(true);
    try {
      const res = await apiRequest('/assistant/chat', {
        method: 'POST',
        body: { message: msg, history: chatHistory.slice(-6) },
      });
      setChatHistory((p) => [...p, { role: 'assistant', content: res.reply }]);
    } catch (err) {
      setChatError(err.message || 'Assistant is unavailable.');
    } finally {
      setChatBusy(false);
    }
  }

  async function markAllRead() {
    await apiRequest('/notifications/read-all', { method: 'POST' });
    loadAll();
  }

  async function submitComplaint(e) {
    e.preventDefault();
    try {
      await apiRequest('/complaints', { method: 'POST', body: complaintForm });
      showToast('Complaint submitted to administrators.', 'success');
      setComplaintForm({ subject: '', description: '' });
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const navItems = [
    { key: 'overview', label: 'Dashboard', Icon: LayoutDashboard },
    { key: 'profile', label: 'My Profile', Icon: UserRound },
    { key: 'requirements', label: 'Care Requirements', Icon: ClipboardList },
    { key: 'matches', label: 'Smart Matches', Icon: Sparkles },
    { key: 'appointments', label: 'Appointments', Icon: CalendarClock },
    { key: 'instant', label: 'Instant Care', Icon: Zap },
    { key: 'payments', label: 'Payments', Icon: CreditCard },
    { key: 'subscription', label: 'Subscription', Icon: Crown },
    { key: 'notifications', label: 'Notifications', Icon: Bell, badgeCount: unreadCount },
    { key: 'assistant', label: 'CareX AI Assistant', Icon: Bot },
    { key: 'complaints', label: 'Complaints', Icon: FileWarning },
  ];

  return (
    <DashboardShell
      roleTheme="patient"
      roleLabel="Patient / Guardian"
      navItems={navItems}
      activeKey={activeTab}
      onSelect={selectTab}
      title={`Welcome, ${user?.fullName || 'Patient'}`}
      subtitle="Card-led care coordination workspace"
      headerActions={
        <Link to="/caretakers">
          <Button size="sm">Find Caretakers</Button>
        </Link>
      }
    >
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Skeleton className="h-28 rounded-card" />
          <Skeleton className="h-28 rounded-card" />
          <Skeleton className="h-28 rounded-card" />
        </div>
      ) : (
        <>
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="rounded-panel bg-forest p-6 text-white grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="md:col-span-2 space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-widest text-sage">
                    Current Plan: {subInfo?.active?.plan || 'free'}
                  </p>
                  <h2 className="font-display text-2xl font-bold">
                    Manage care requirements, matches, and bookings
                  </h2>
                  <p className="text-sm text-mint/85">
                    Every stat below comes directly from your MySQL account records.
                  </p>
                </div>
                <div className="flex flex-col justify-center gap-2">
                  <Button variant="sage" size="sm" onClick={() => selectTab('requirements')}>
                    Add Care Requirement
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => selectTab('instant')}>
                    Request Instant Care (₹99)
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  ['Patient Profiles', profiles.length],
                  ['Upcoming Bookings', overview?.counts?.upcomingAppointments ?? 0],
                  ['Total Payments', payments.length],
                  ['Unread Alerts', unreadCount],
                ].map(([label, val]) => (
                  <Card key={label} className="p-5">
                    <p className="text-xs font-semibold uppercase text-muted">{label}</p>
                    <p className="mt-1 font-display text-3xl font-bold tabular-nums text-darkest">{val}</p>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 space-y-3">
                <h2 className="font-display text-lg font-bold text-darkest">Saved Patient Profiles</h2>
                {profiles.map((p) => (
                  <Card key={p.id} className="p-5 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <p className="font-display font-bold text-darkest">{p.full_name}</p>
                      {p.is_primary && <Badge variant="mint">Primary</Badge>}
                    </div>
                    <p className="text-xs text-muted">
                      {[p.area, p.city].filter(Boolean).join(', ')} · Age: {p.age ?? 'Not set'} · Emergency: {p.emergency_contact || 'Not set'}
                    </p>
                    {p.address && <p className="text-xs text-charcoal">Private address: {p.address}</p>}
                  </Card>
                ))}
              </div>
              <Card className="lg:col-span-5 p-5 space-y-3 h-fit">
                <h3 className="font-display text-base font-bold text-darkest flex items-center gap-1.5">
                  <Plus className="h-4 w-4 text-forest" /> Add Profile (Family Care)
                </h3>
                <form onSubmit={handleAddProfile} className="space-y-3">
                  <Input label="Patient full name" required value={newProfile.fullName} onChange={(e) => setNewProfile((p) => ({ ...p, fullName: e.target.value }))} />
                  <div className="grid grid-cols-2 gap-3">
                    <Input label="Age" type="number" value={newProfile.age} onChange={(e) => setNewProfile((p) => ({ ...p, age: e.target.value }))} />
                    <Input label="City" required value={newProfile.city} onChange={(e) => setNewProfile((p) => ({ ...p, city: e.target.value }))} />
                  </div>
                  <Input label="Area" value={newProfile.area} onChange={(e) => setNewProfile((p) => ({ ...p, area: e.target.value }))} />
                  <Input label="Emergency contact" value={newProfile.emergencyContact} onChange={(e) => setNewProfile((p) => ({ ...p, emergencyContact: e.target.value }))} />
                  <Button type="submit" size="sm" className="w-full">Save Profile</Button>
                </form>
              </Card>
            </div>
          )}

          {activeTab === 'requirements' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 space-y-3">
                <h2 className="font-display text-lg font-bold text-darkest">Your Care Requirements</h2>
                {requirements.length === 0 ? (
                  <Card className="p-8 text-center text-sm text-muted">No care requirements saved yet.</Card>
                ) : (
                  requirements.map((r) => (
                    <Card key={r.id} className="p-5 flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-1">
                        <Badge variant="mint">{r.care_type}</Badge>
                        <p className="text-xs text-muted">
                          {r.city} · {r.preferred_date ? String(r.preferred_date).slice(0, 10) : 'Flexible'} · {r.preferred_start_time ? String(r.preferred_start_time).slice(0, 5) : 'Flexible'}
                        </p>
                        {r.required_skills?.length > 0 && (
                          <p className="text-xs text-charcoal">Skills: {r.required_skills.join(', ')}</p>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" onClick={() => runSmartMatch(r.id)} data-testid="run-smart-match">
                          <Sparkles className="h-4 w-4" /> Match Now
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={async () => {
                            await apiRequest(`/patient/requirements/${r.id}`, { method: 'DELETE' });
                            loadAll();
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </Card>
                  ))
                )}
              </div>

              <Card className="lg:col-span-5 p-5 space-y-3 h-fit">
                <h3 className="font-display text-base font-bold text-darkest">New Care Requirement</h3>
                <form onSubmit={handleAddRequirement} className="space-y-3">
                  <Select label="Care Category" value={newReq.careType} onChange={(e) => setNewReq((p) => ({ ...p, careType: e.target.value }))}>
                    {CARE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </Select>
                  <Input label="Required skills (comma separated)" value={newReq.requiredSkills} onChange={(e) => setNewReq((p) => ({ ...p, requiredSkills: e.target.value }))} />
                  <Input label="City" required value={newReq.city} onChange={(e) => setNewReq((p) => ({ ...p, city: e.target.value }))} />
                  <div className="grid grid-cols-3 gap-2">
                    <Input label="Date" type="date" value={newReq.preferredDate} onChange={(e) => setNewReq((p) => ({ ...p, preferredDate: e.target.value }))} />
                    <Input label="Start" type="time" value={newReq.preferredStartTime} onChange={(e) => setNewReq((p) => ({ ...p, preferredStartTime: e.target.value }))} />
                    <Input label="Hours" type="number" min="0.5" step="0.5" value={newReq.serviceDurationHours} onChange={(e) => setNewReq((p) => ({ ...p, serviceDurationHours: e.target.value }))} />
                  </div>
                  <Textarea label="Special notes" rows={2} value={newReq.specialRequirements} onChange={(e) => setNewReq((p) => ({ ...p, specialRequirements: e.target.value }))} />
                  <Button type="submit" size="sm" className="w-full" data-testid="save-requirement-btn">Save Requirement</Button>
                </form>
              </Card>
            </div>
          )}

          {activeTab === 'matches' && (
            <div className="space-y-4">
              {matchQuota && (
                <Alert variant="info">
                  Smart match usage today: <strong>{matchQuota.used}</strong> / {matchQuota.limit === Infinity ? 'Unlimited' : matchQuota.limit}
                </Alert>
              )}
              {matches.length === 0 ? (
                <Card className="p-8 text-center space-y-3">
                  <p className="text-sm text-muted">Run Smart Match from one of your saved Care Requirements to see scored recommendations.</p>
                  <Button size="sm" onClick={() => selectTab('requirements')}>Go to Care Requirements</Button>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {matches.map((ct) => (
                    <Card key={ct.id} className="p-5 space-y-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-display font-bold text-darkest">{ct.fullName}</p>
                          <p className="text-xs text-muted">{ct.serviceAreaLabel}</p>
                        </div>
                        <Badge variant="forest">{ct.match.matchScore}% Match</Badge>
                      </div>
                      <ul className="text-xs text-charcoal space-y-1">
                        {ct.match.reasons.map((rs) => <li key={rs}>• {rs}</li>)}
                      </ul>
                      <div className="flex gap-2">
                        <Link to={`/book/${ct.id}`} className="flex-1"><Button size="sm" className="w-full">Book</Button></Link>
                        <Link to={`/caretakers/${ct.id}`} className="flex-1"><Button variant="secondary" size="sm" className="w-full">Profile</Button></Link>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'appointments' && (
            <div className="space-y-3">
              {appointments.length === 0 ? (
                <Card className="p-8 text-center text-sm text-muted">No appointments yet. Browse caretakers to book your first visit.</Card>
              ) : (
                appointments.map((a) => (
                  <Card key={a.id} className="p-5 flex flex-wrap items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <p className="font-display font-bold text-darkest">{a.caretakerName}</p>
                        <Badge variant={a.status === 'completed' ? 'mint' : a.status === 'cancelled' || a.status === 'rejected' ? 'red' : 'sage'}>
                          {a.status.replaceAll('_', ' ')}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted">
                        {a.serviceType} · {a.slotDate} ({a.startTime}–{a.endTime}) · ₹{a.amountInr}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {a.status === 'completed' && !a.hasReview && (
                        <Button size="sm" onClick={() => setReviewAppt(a)}>
                          <Star className="h-4 w-4" /> Leave Review
                        </Button>
                      )}
                      {['pending_payment', 'pending', 'requested', 'accepted', 'confirmed'].includes(a.status) && (
                        <Button variant="danger" size="sm" onClick={() => setConfirmCancelAppt(a)}>
                          Cancel
                        </Button>
                      )}
                    </div>
                  </Card>
                ))
              )}

              {reviewAppt && (
                <Card className="p-6 border-forest space-y-4">
                  <h3 className="font-display font-bold text-darkest">Rate {reviewAppt.caretakerName}</h3>
                  <form onSubmit={submitReview} className="space-y-3">
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                      {['professionalism', 'punctuality', 'careQuality', 'communication', 'overallExperience'].map((k) => (
                        <Input
                          key={k}
                          label={k.replace(/([A-Z])/g, ' $1')}
                          type="number"
                          min="1"
                          max="5"
                          required
                          value={reviewForm[k]}
                          onChange={(e) => setReviewForm((p) => ({ ...p, [k]: e.target.value }))}
                        />
                      ))}
                    </div>
                    <Textarea label="Comment" rows={3} value={reviewForm.comment} onChange={(e) => setReviewForm((p) => ({ ...p, comment: e.target.value }))} />
                    <div className="flex gap-2">
                      <Button type="submit" size="sm">Submit Review</Button>
                      <Button variant="secondary" size="sm" onClick={() => setReviewAppt(null)}>Close</Button>
                    </div>
                  </form>
                </Card>
              )}
            </div>
          )}

          {activeTab === 'instant' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <Card className="lg:col-span-6 p-6 space-y-4">
                <Alert variant="warning" title="Important Safety Notice">
                  Availability is not guaranteed. Instant Care (₹99) is <strong>not</strong> an emergency medical service. Call 112 or 108 for medical emergencies.
                </Alert>
                <form onSubmit={handleInstantCare} className="space-y-3">
                  <Select label="Care Category" value={instantForm.careType} onChange={(e) => setInstantForm((p) => ({ ...p, careType: e.target.value }))}>
                    {CARE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </Select>
                  <div className="grid grid-cols-2 gap-3">
                    <Input label="City" required value={instantForm.city} onChange={(e) => setInstantForm((p) => ({ ...p, city: e.target.value }))} />
                    <Input label="Area" value={instantForm.area} onChange={(e) => setInstantForm((p) => ({ ...p, area: e.target.value }))} />
                    <Input label="Date" type="date" required value={instantForm.preferredDate} onChange={(e) => setInstantForm((p) => ({ ...p, preferredDate: e.target.value }))} />
                    <Input label="Time" type="time" required value={instantForm.preferredTime} onChange={(e) => setInstantForm((p) => ({ ...p, preferredTime: e.target.value }))} />
                  </div>
                  <Textarea label="Notes" rows={2} value={instantForm.notes} onChange={(e) => setInstantForm((p) => ({ ...p, notes: e.target.value }))} />
                  <Button type="submit" className="w-full">Proceed to ₹99 Payment</Button>
                </form>
              </Card>
              <div className="lg:col-span-6 space-y-3">
                <h2 className="font-display text-lg font-bold text-darkest">Recent Instant Care Requests</h2>
                {instantRequests.length === 0 ? (
                  <Card className="p-6 text-sm text-muted">No Instant Care requests yet.</Card>
                ) : (
                  instantRequests.map((ic) => (
                    <Card key={ic.id} className="p-4 flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-darkest">{ic.care_type}</p>
                        <p className="text-xs text-muted">{ic.city} · ₹{ic.fee_inr}</p>
                      </div>
                      <Badge variant={ic.status === 'refunded' ? 'amber' : 'mint'}>{ic.status.replaceAll('_', ' ')}</Badge>
                    </Card>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === 'payments' && (
            <Card className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-line bg-warm text-xs uppercase text-muted">
                  <tr>
                    <th className="px-4 py-3">Receipt</th>
                    <th className="px-4 py-3">Purpose</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {payments.length === 0 ? (
                    <tr><td colSpan={5} className="px-4 py-8 text-center text-muted">No transactions yet.</td></tr>
                  ) : (
                    payments.map((p) => (
                      <tr key={p.id}>
                        <td className="px-4 py-3 font-mono text-xs">{p.receipt_ref}</td>
                        <td className="px-4 py-3 capitalize">{p.purpose.replaceAll('_', ' ')}</td>
                        <td className="px-4 py-3 font-semibold tabular-nums">₹{p.amount_inr}</td>
                        <td className="px-4 py-3"><Badge variant={p.status === 'successful' ? 'mint' : p.status === 'failed' ? 'red' : 'amber'}>{p.status}</Badge></td>
                        <td className="px-4 py-3">
                          <Link to={`/payments/checkout/${p.id}`} className="text-xs font-semibold text-forest hover:underline">
                            {p.status === 'successful' ? 'View Receipt' : 'Retry / Pay'}
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </Card>
          )}

          {activeTab === 'subscription' && (
            <div className="space-y-4">
              <Card className="p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs uppercase font-semibold text-muted">Active Plan</p>
                  <p className="font-display text-2xl font-bold capitalize text-darkest">{subInfo?.active?.plan || 'free'}</p>
                  {subInfo?.active?.expires_at && (
                    <p className="text-xs text-muted">Expires: {new Date(subInfo.active.expires_at).toLocaleDateString()}</p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" onClick={() => handleUpgrade('premium')}>Upgrade Premium (₹199/mo)</Button>
                  <Button size="sm" variant="teal" onClick={() => handleUpgrade('family')}>Family Care (₹499/mo)</Button>
                  {subInfo?.active?.plan !== 'free' && (
                    <Button size="sm" variant="secondary" onClick={handleCancelSub}>Cancel Paid Plan</Button>
                  )}
                </div>
              </Card>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="space-y-3">
              <div className="flex justify-end">
                <Button variant="secondary" size="sm" onClick={markAllRead}>Mark all as read</Button>
              </div>
              {notifications.length === 0 ? (
                <Card className="p-6 text-sm text-muted">No notifications yet.</Card>
              ) : (
                notifications.map((n) => (
                  <Card key={n.id} className={`p-4 ${n.is_read ? 'opacity-75' : 'border-forest'}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-darkest">{n.title}</p>
                        <p className="text-sm text-muted">{n.body}</p>
                      </div>
                      {!n.is_read && <Badge variant="forest">New</Badge>}
                    </div>
                  </Card>
                ))
              )}
            </div>
          )}

          {activeTab === 'assistant' && (
            <Card className="p-5 flex flex-col h-[520px] max-w-3xl">
              <div className="flex items-center justify-between pb-3 border-b border-line">
                <div className="flex items-center gap-2">
                  <Bot className="h-5 w-5 text-forest" />
                  <h2 className="font-display font-bold text-darkest">CAREX AI ASSISTANT</h2>
                </div>
                <Badge variant="mint">Premium / Family Care</Badge>
              </div>
              {chatError && <Alert variant="error" className="mt-3">{chatError}</Alert>}
              <div className="flex-1 overflow-y-auto py-4 space-y-3">
                {chatHistory.map((m, idx) => (
                  <div
                    key={idx}
                    className={`max-w-[85%] rounded-card px-4 py-2.5 text-sm leading-relaxed ${
                      m.role === 'user'
                        ? 'ml-auto bg-forest text-white'
                        : 'bg-warm border border-line text-charcoal'
                    }`}
                  >
                    {m.content}
                  </div>
                ))}
              </div>
              <form onSubmit={sendChat} className="pt-3 border-t border-line flex gap-2">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Ask about booking, plans, or caregiving..."
                  className="flex-1 h-11 rounded-ctrl border border-line px-3.5 text-sm"
                />
                <Button type="submit" loading={chatBusy} data-testid="assistant-send-btn">
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            </Card>
          )}

          {activeTab === 'complaints' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <Card className="lg:col-span-5 p-5 space-y-3 h-fit">
                <h2 className="font-display font-bold text-darkest">Submit a Complaint</h2>
                <form onSubmit={submitComplaint} className="space-y-3">
                  <Input label="Subject" required value={complaintForm.subject} onChange={(e) => setComplaintForm((p) => ({ ...p, subject: e.target.value }))} />
                  <Textarea label="Description" rows={4} required value={complaintForm.description} onChange={(e) => setComplaintForm((p) => ({ ...p, description: e.target.value }))} />
                  <Button type="submit" size="sm" className="w-full">Submit Complaint</Button>
                </form>
              </Card>
              <div className="lg:col-span-7 space-y-3">
                {complaints.length === 0 ? (
                  <Card className="p-6 text-sm text-muted">No complaints filed.</Card>
                ) : (
                  complaints.map((c) => (
                    <Card key={c.id} className="p-4 space-y-1">
                      <div className="flex justify-between">
                        <p className="font-semibold text-darkest">{c.subject}</p>
                        <Badge variant="amber">{c.status}</Badge>
                      </div>
                      <p className="text-sm text-muted">{c.description}</p>
                    </Card>
                  ))
                )}
              </div>
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        open={Boolean(confirmCancelAppt)}
        title="Cancel appointment?"
        description="This frees the caretaker's time slot immediately. You can book again later."
        confirmLabel="Cancel appointment"
        onConfirm={confirmCancel}
        onClose={() => setConfirmCancelAppt(null)}
      />
    </DashboardShell>
  );
}
