import { useCallback, useEffect, useState } from 'react';
import {
  BadgeCheck,
  Bell,
  CalendarClock,
  Clock,
  Download,
  FileUp,
  LayoutDashboard,
  Star,
  UserRound,
  Wallet,
} from 'lucide-react';
import { DashboardShell } from '../../components/layout/DashboardShell';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Alert, Badge, Card, Skeleton } from '../../components/ui/Feedback';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { useToast } from '../../components/ui/Toast';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../lib/api';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function CaretakerDashboard() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);

  const [profile, setProfile] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const [docType, setDocType] = useState('caregiving_certificate');
  const [docFile, setDocFile] = useState(null);
  const [uploadingDoc, setUploadingDoc] = useState(false);

  const [profileForm, setProfileForm] = useState({});
  const [weeklySlots, setWeeklySlots] = useState([]);
  const [excForm, setExcForm] = useState({ exceptionDate: '', exceptionType: 'leave', note: '' });
  const [rejectAppt, setRejectAppt] = useState(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [me, docs, appts, revs, notifs] = await Promise.all([
        apiRequest('/caretakers/me'),
        apiRequest('/documents/me'),
        apiRequest('/appointments'),
        apiRequest('/reviews/mine'),
        apiRequest('/notifications'),
      ]);
      setProfile(me.profile);
      setProfileForm({
        fullName: me.profile.fullName || '',
        phone: me.profile.phone || '',
        experienceYears: me.profile.experienceYears ?? 0,
        skills: (me.profile.skills || []).join(', '),
        careCategories: (me.profile.careCategories || []).join(', '),
        qualifications: (me.profile.qualifications || []).join(', '),
        certifications: (me.profile.certifications || []).join(', '),
        languages: (me.profile.languages || []).join(', '),
        area: me.profile.area || '',
        city: me.profile.city || '',
        hourlyRateInr: me.profile.hourlyRateInr ?? 350,
        dailyRateInr: me.profile.dailyRateInr ?? 1800,
        about: me.profile.about || '',
        isAvailableNow: Boolean(me.profile.isAvailableNow),
      });
      setWeeklySlots(
        (me.profile.availability || []).map((s) => ({
          dayOfWeek: s.day_of_week,
          startTime: String(s.start_time).slice(0, 5),
          endTime: String(s.end_time).slice(0, 5),
          isActive: Boolean(s.is_active),
        }))
      );
      setDocuments(docs.documents || []);
      setAppointments(appts.appointments || []);
      setReviews(revs.reviews || []);
      setNotifications(notifs.notifications || []);
    } catch (err) {
      showToast(err.message || 'Could not load caretaker dashboard.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function saveProfile(e) {
    e.preventDefault();
    try {
      await apiRequest('/caretakers/me', { method: 'PUT', body: profileForm });
      showToast('Profile updated.', 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function uploadPhoto(file) {
    if (!file) return;
    const fd = new FormData();
    fd.append('photo', file);
    try {
      await apiRequest('/caretakers/me/photo', { method: 'POST', body: fd });
      showToast('Profile photo updated & re-encoded safely.', 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleDocUpload(e) {
    e.preventDefault();
    if (!docFile) return;
    setUploadingDoc(true);
    try {
      const fd = new FormData();
      fd.append('documentType', docType);
      fd.append('file', docFile);
      await apiRequest('/documents/upload', { method: 'POST', body: fd });
      showToast('Document uploaded and sent for review.', 'success');
      setDocFile(null);
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUploadingDoc(false);
    }
  }

  async function saveAvailability() {
    try {
      await apiRequest('/caretakers/me/availability', {
        method: 'PUT',
        body: { slots: weeklySlots },
      });
      showToast('Weekly availability saved.', 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function addException(e) {
    e.preventDefault();
    try {
      await apiRequest('/caretakers/me/availability/exceptions', {
        method: 'POST',
        body: excForm,
      });
      showToast('Leave date recorded.', 'success');
      setExcForm({ exceptionDate: '', exceptionType: 'leave', note: '' });
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function updateApptStatus(id, status) {
    try {
      await apiRequest(`/appointments/${id}/status`, {
        method: 'PATCH',
        body: { status },
      });
      showToast(`Appointment marked ${status.replaceAll('_', ' ')}.`, 'success');
      setRejectAppt(null);
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  const completedTotal = appointments
    .filter((a) => a.status === 'completed')
    .reduce((sum, a) => sum + a.amountInr, 0);

  const navItems = [
    { key: 'overview', label: 'Dashboard', Icon: LayoutDashboard },
    { key: 'profile', label: 'My Profile', Icon: UserRound },
    { key: 'documents', label: 'Documents & AI', Icon: FileUp },
    { key: 'availability', label: 'Availability', Icon: Clock },
    { key: 'appointments', label: 'Care Requests', Icon: CalendarClock },
    { key: 'earnings', label: 'Earnings', Icon: Wallet },
    { key: 'reviews', label: 'Reviews', Icon: Star },
    { key: 'notifications', label: 'Notifications', Icon: Bell, badgeCount: notifications.filter((n) => !n.is_read).length },
  ];

  return (
    <DashboardShell
      roleTheme="caretaker"
      roleLabel="Caretaker"
      navItems={navItems}
      activeKey={activeTab}
      onSelect={setActiveTab}
      title={`Hello, ${user?.fullName || 'Caretaker'}`}
      subtitle="Schedule-led workspace · Sage & Teal theme"
    >
      {loading ? (
        <Skeleton className="h-48 rounded-panel" />
      ) : (
        <>
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <Card className="lg:col-span-8 p-6 rounded-panel border-sage grid grid-cols-2 sm:grid-cols-3 gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase text-teal-brand">Pending Requests</p>
                    <p className="mt-1 font-display text-3xl font-bold tabular-nums">
                      {appointments.filter((a) => ['requested', 'pending'].includes(a.status)).length}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase text-teal-brand">Completed Services</p>
                    <p className="mt-1 font-display text-3xl font-bold tabular-nums">
                      {appointments.filter((a) => a.status === 'completed').length}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase text-teal-brand">Completed Earnings</p>
                    <p className="mt-1 font-display text-3xl font-bold tabular-nums">₹{completedTotal}</p>
                  </div>
                </Card>

                <div className="lg:col-span-4 rounded-panel bg-darkest p-6 text-white space-y-2 flex flex-col justify-between">
                  <span className="text-xs font-semibold uppercase tracking-widest text-sage">
                    Verification Status
                  </span>
                  <div>
                    <p className="font-display text-2xl font-bold capitalize flex items-center gap-2">
                      {profile?.isVerified && <BadgeCheck className="h-6 w-6 text-sage" />}
                      {(profile?.verificationStatus || 'pending').replaceAll('_', ' ')}
                    </p>
                    <p className="text-xs text-mint/80 mt-1">
                      Rating: {profile?.reviewCount > 0 ? `${profile.avgRating.toFixed(1)}/5` : 'No reviews yet'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'profile' && (
            <Card className="p-6 max-w-3xl space-y-5">
              <div className="flex flex-wrap items-center gap-4 pb-4 border-b border-line">
                {profile?.photoUrl ? (
                  <img src={profile.photoUrl} alt="Profile" className="h-16 w-16 rounded-card object-cover border border-line" />
                ) : (
                  <div className="h-16 w-16 rounded-card bg-mint text-forest font-display text-xl font-bold flex items-center justify-center">
                    {user?.fullName?.charAt(0)}
                  </div>
                )}
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-darkest">Profile Photo (JPG/PNG/WebP)</p>
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp"
                    onChange={(e) => uploadPhoto(e.target.files?.[0])}
                    className="text-xs"
                  />
                </div>
              </div>

              <form onSubmit={saveProfile} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input label="Full name" value={profileForm.fullName || ''} onChange={(e) => setProfileForm((p) => ({ ...p, fullName: e.target.value }))} />
                  <Input label="Phone" value={profileForm.phone || ''} onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))} />
                  <Input label="Experience (years)" type="number" step="0.5" value={profileForm.experienceYears ?? 0} onChange={(e) => setProfileForm((p) => ({ ...p, experienceYears: Number(e.target.value) }))} />
                  <Input label="Hourly Rate (₹)" type="number" value={profileForm.hourlyRateInr ?? 350} onChange={(e) => setProfileForm((p) => ({ ...p, hourlyRateInr: Number(e.target.value) }))} />
                  <Input label="Daily Rate (₹)" type="number" value={profileForm.dailyRateInr ?? 1800} onChange={(e) => setProfileForm((p) => ({ ...p, dailyRateInr: Number(e.target.value) }))} />
                  <Input label="City" value={profileForm.city || ''} onChange={(e) => setProfileForm((p) => ({ ...p, city: e.target.value }))} />
                  <Input label="Area" value={profileForm.area || ''} onChange={(e) => setProfileForm((p) => ({ ...p, area: e.target.value }))} />
                  <Input label="Languages" value={profileForm.languages || ''} onChange={(e) => setProfileForm((p) => ({ ...p, languages: e.target.value }))} />
                  <Input label="Care Categories (comma separated)" value={profileForm.careCategories || ''} onChange={(e) => setProfileForm((p) => ({ ...p, careCategories: e.target.value }))} />
                  <Input label="Skills (comma separated)" value={profileForm.skills || ''} onChange={(e) => setProfileForm((p) => ({ ...p, skills: e.target.value }))} />
                  <Input label="Qualifications" value={profileForm.qualifications || ''} onChange={(e) => setProfileForm((p) => ({ ...p, qualifications: e.target.value }))} />
                  <Input label="Certifications" value={profileForm.certifications || ''} onChange={(e) => setProfileForm((p) => ({ ...p, certifications: e.target.value }))} />
                </div>
                <Textarea label="About" rows={3} value={profileForm.about || ''} onChange={(e) => setProfileForm((p) => ({ ...p, about: e.target.value }))} />
                <label className="inline-flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={Boolean(profileForm.isAvailableNow)}
                    onChange={(e) => setProfileForm((p) => ({ ...p, isAvailableNow: e.target.checked }))}
                  />
                  Available for booking now
                </label>
                <div>
                  <Button type="submit" variant="teal">Save Profile</Button>
                </div>
              </form>
            </Card>
          )}

          {activeTab === 'documents' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <Card className="lg:col-span-5 p-5 space-y-4 h-fit">
                <h2 className="font-display font-bold text-darkest">Upload Verification Document</h2>
                <Alert variant="info">
                  PDF, JPG, JPEG, or PNG only (max 5 MB). Files are stored privately outside any public directory. AI analysis assists an administrator—only admin approval sets the Verified badge.
                </Alert>
                <form onSubmit={handleDocUpload} className="space-y-3">
                  <Select label="Document Type" value={docType} onChange={(e) => setDocType(e.target.value)}>
                    <option value="degree_certificate">Degree Certificate</option>
                    <option value="caregiving_certificate">Caregiving Certificate</option>
                    <option value="training_certificate">Training Certificate</option>
                    <option value="experience_certificate">Experience Certificate</option>
                    <option value="id_proof">ID Proof</option>
                    <option value="other">Other</option>
                  </Select>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    required
                    onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                    className="block w-full text-sm"
                  />
                  <Button type="submit" variant="teal" loading={uploadingDoc} className="w-full" data-testid="upload-doc-btn">
                    {uploadingDoc ? 'Uploading & Analyzing...' : 'Upload Document'}
                  </Button>
                </form>
              </Card>

              <div className="lg:col-span-7 space-y-3">
                {documents.length === 0 ? (
                  <Card className="p-6 text-sm text-muted">No documents uploaded yet.</Card>
                ) : (
                  documents.map((d) => (
                    <Card key={d.id} className="p-4 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold text-darkest capitalize">{d.document_type.replaceAll('_', ' ')}</p>
                          <p className="text-xs text-muted">{d.original_filename}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={d.status === 'verified' ? 'mint' : d.status === 'rejected' ? 'red' : 'amber'}>
                            {d.status.replaceAll('_', ' ')}
                          </Badge>
                          <a
                            href={`/api/documents/${d.id}/download`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-brand hover:underline"
                          >
                            <Download className="h-3.5 w-3.5" /> File
                          </a>
                        </div>
                      </div>
                      {d.is_mock_ai ? (
                        <p className="text-xs text-[#5C410C] bg-[#FDF6E7] rounded px-2.5 py-1.5">
                          [MOCK] AI analysis simulated — pending administrator visual review.
                        </p>
                      ) : null}
                      {d.admin_notes && <p className="text-xs text-charcoal">Admin notes: {d.admin_notes}</p>}
                    </Card>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === 'availability' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <Card className="lg:col-span-7 p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display font-bold text-darkest">Weekly Recurring Schedule</h2>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      setWeeklySlots((p) => [...p, { dayOfWeek: 1, startTime: '08:00', endTime: '18:00', isActive: true }])
                    }
                  >
                    + Add Slot
                  </Button>
                </div>
                <div className="space-y-2">
                  {weeklySlots.map((slot, idx) => (
                    <div key={idx} className="grid grid-cols-4 gap-2 items-center">
                      <select
                        value={slot.dayOfWeek}
                        onChange={(e) => {
                          const next = [...weeklySlots];
                          next[idx] = { ...slot, dayOfWeek: Number(e.target.value) };
                          setWeeklySlots(next);
                        }}
                        className="h-10 rounded-ctrl border border-line px-2 text-sm"
                      >
                        {DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}
                      </select>
                      <input
                        type="time"
                        value={slot.startTime}
                        onChange={(e) => {
                          const next = [...weeklySlots];
                          next[idx] = { ...slot, startTime: e.target.value };
                          setWeeklySlots(next);
                        }}
                        className="h-10 rounded-ctrl border border-line px-2 text-sm"
                      />
                      <input
                        type="time"
                        value={slot.endTime}
                        onChange={(e) => {
                          const next = [...weeklySlots];
                          next[idx] = { ...slot, endTime: e.target.value };
                          setWeeklySlots(next);
                        }}
                        className="h-10 rounded-ctrl border border-line px-2 text-sm"
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setWeeklySlots((p) => p.filter((_, i) => i !== idx))}
                      >
                        Remove
                      </Button>
                    </div>
                  ))}
                </div>
                <Button variant="teal" size="sm" onClick={saveAvailability}>Save Weekly Schedule</Button>
              </Card>

              <Card className="lg:col-span-5 p-5 space-y-4 h-fit">
                <h3 className="font-display font-bold text-darkest">Leave / Unavailable Dates</h3>
                <form onSubmit={addException} className="space-y-3">
                  <Input label="Date" type="date" required value={excForm.exceptionDate} onChange={(e) => setExcForm((p) => ({ ...p, exceptionDate: e.target.value }))} />
                  <Select label="Type" value={excForm.exceptionType} onChange={(e) => setExcForm((p) => ({ ...p, exceptionType: e.target.value }))}>
                    <option value="leave">Leave</option>
                    <option value="unavailable">Unavailable</option>
                  </Select>
                  <Input label="Note" value={excForm.note} onChange={(e) => setExcForm((p) => ({ ...p, note: e.target.value }))} />
                  <Button type="submit" size="sm" className="w-full">Block Date</Button>
                </form>
                <div className="space-y-1.5 pt-2 border-t border-line">
                  {(profile?.exceptions || []).map((ex) => (
                    <div key={ex.id} className="flex items-center justify-between text-xs">
                      <span>{String(ex.exception_date).slice(0, 10)} — {ex.exception_type}</span>
                      <button
                        type="button"
                        className="text-[#8B2635] hover:underline"
                        onClick={async () => {
                          await apiRequest(`/caretakers/me/availability/exceptions/${ex.id}`, { method: 'DELETE' });
                          loadAll();
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          )}

          {activeTab === 'appointments' && (
            <div className="space-y-3">
              {appointments.length === 0 ? (
                <Card className="p-8 text-center text-sm text-muted">No care requests yet.</Card>
              ) : (
                appointments.map((a) => (
                  <Card key={a.id} className="p-5 flex flex-wrap items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <p className="font-display font-bold text-darkest">{a.patientName}</p>
                        <Badge variant="mint">{a.status.replaceAll('_', ' ')}</Badge>
                      </div>
                      <p className="text-xs text-muted">
                        {a.serviceType} · {a.slotDate} ({a.startTime}–{a.endTime}) · ₹{a.amountInr}
                      </p>
                      <p className="text-xs text-charcoal">
                        Location: {a.addressSnapshot ? a.addressSnapshot : `${[a.areaSnapshot, a.citySnapshot].filter(Boolean).join(', ')} (exact address revealed after accepting)`}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {['requested', 'pending'].includes(a.status) && (
                        <>
                          <Button variant="teal" size="sm" onClick={() => updateApptStatus(a.id, 'accepted')}>Accept</Button>
                          <Button variant="danger" size="sm" onClick={() => setRejectAppt(a)}>Reject</Button>
                        </>
                      )}
                      {['accepted', 'confirmed'].includes(a.status) && (
                        <Button variant="teal" size="sm" onClick={() => updateApptStatus(a.id, 'in_progress')}>Start Service</Button>
                      )}
                      {a.status === 'in_progress' && (
                        <Button variant="primary" size="sm" onClick={() => updateApptStatus(a.id, 'completed')}>Mark Completed</Button>
                      )}
                    </div>
                  </Card>
                ))
              )}
            </div>
          )}

          {activeTab === 'earnings' && (
            <Card className="p-6 space-y-2">
              <p className="text-xs uppercase font-semibold text-muted">Completed Appointment Total</p>
              <p className="font-display text-4xl font-bold tabular-nums text-darkest">₹{completedTotal}</p>
              <p className="text-xs text-muted">Calculated strictly from completed appointment records in MySQL.</p>
            </Card>
          )}

          {activeTab === 'reviews' && (
            <div className="space-y-3">
              {reviews.length === 0 ? (
                <Card className="p-6 text-sm text-muted">No reviews received yet.</Card>
              ) : (
                reviews.map((r) => (
                  <Card key={r.id} className="p-4 space-y-1">
                    <p className="font-bold text-forest">{Number(r.average_score).toFixed(1)} / 5</p>
                    {r.comment && <p className="text-sm text-charcoal">{r.comment}</p>}
                  </Card>
                ))
              )}
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="space-y-3">
              {notifications.length === 0 ? (
                <Card className="p-6 text-sm text-muted">No notifications yet.</Card>
              ) : (
                notifications.map((n) => (
                  <Card key={n.id} className="p-4">
                    <p className="font-semibold text-darkest">{n.title}</p>
                    <p className="text-sm text-muted">{n.body}</p>
                  </Card>
                ))
              )}
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        open={Boolean(rejectAppt)}
        title="Reject booking request?"
        description="The requested time slot will become available again and the patient will be notified."
        confirmLabel="Reject request"
        onConfirm={() => updateApptStatus(rejectAppt.id, 'rejected')}
        onClose={() => setRejectAppt(null)}
      />
    </DashboardShell>
  );
}
