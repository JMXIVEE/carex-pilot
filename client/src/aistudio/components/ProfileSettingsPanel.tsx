import React, { useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, Loader2, Save, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const ProfileSettingsPanel: React.FC = () => {
  const {
    currentUser,
    currentRole,
    patientProfile,
    myCaretakerProfile,
    uploadProfilePhoto,
    updateAccountProfile,
    updatePatientProfile,
    updateCaretakerProfile,
  } = useApp();

  const fileRef = useRef<HTMLInputElement>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);

  // Patient form state
  const [pForm, setPForm] = useState({
    fullName: '',
    phone: '',
    age: '',
    gender: '',
    city: '',
    area: '',
    address: '',
    emergencyContact: '',
    mobilityRequirements: '',
    additionalNotes: '',
  });

  // Caretaker form state
  const [cForm, setCForm] = useState({
    fullName: '',
    phone: '',
    gender: '',
    experienceYears: '0',
    hourlyRateInr: '350',
    dailyRateInr: '1800',
    city: '',
    area: '',
    skills: '',
    careCategories: '',
    qualifications: '',
    certifications: '',
    languages: '',
    about: '',
    isAvailableNow: true,
  });

  // Admin form state
  const [aForm, setAForm] = useState({
    fullName: '',
    phone: '',
  });

  useEffect(() => {
    if (currentRole === 'admin') {
      setAForm({
        fullName: currentUser?.name || '',
        phone: currentUser?.phone || '',
      });
    } else if (currentRole === 'patient') {
      setPForm({
        fullName: patientProfile?.full_name || currentUser?.name || '',
        phone: currentUser?.phone || '',
        age: patientProfile?.age != null ? String(patientProfile.age) : '',
        gender: patientProfile?.gender || '',
        city: patientProfile?.city || currentUser?.city || 'Bengaluru',
        area: patientProfile?.area || '',
        address: patientProfile?.address || '',
        emergencyContact: patientProfile?.emergency_contact || '',
        mobilityRequirements: patientProfile?.mobility_requirements || '',
        additionalNotes: patientProfile?.additional_notes || '',
      });
    } else if (currentRole === 'caretaker' && myCaretakerProfile) {
      setCForm({
        fullName: myCaretakerProfile.fullName || currentUser?.name || '',
        phone: myCaretakerProfile.phone || currentUser?.phone || '',
        gender: myCaretakerProfile.gender || '',
        experienceYears: String(myCaretakerProfile.experienceYears ?? 0),
        hourlyRateInr: String(myCaretakerProfile.hourlyRateInr ?? 350),
        dailyRateInr: String(myCaretakerProfile.dailyRateInr ?? 1800),
        city: myCaretakerProfile.city || '',
        area: myCaretakerProfile.area || '',
        skills: (myCaretakerProfile.skills || []).join(', '),
        careCategories: (myCaretakerProfile.careCategories || []).join(', '),
        qualifications: (myCaretakerProfile.qualifications || []).join(', '),
        certifications: (myCaretakerProfile.certifications || []).join(', '),
        languages: (myCaretakerProfile.languages || []).join(', '),
        about: myCaretakerProfile.about || '',
        isAvailableNow: Boolean(myCaretakerProfile.isAvailableNow),
      });
    }
  }, [currentRole, currentUser, patientProfile, myCaretakerProfile]);

  const handlePhotoPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      await uploadProfilePhoto(file);
    } finally {
      setUploadingPhoto(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedBanner(false);
    try {
      if (currentRole === 'admin') {
        await updateAccountProfile({
          fullName: aForm.fullName.trim(),
          phone: aForm.phone.trim(),
        });
      } else if (currentRole === 'patient') {
        await updatePatientProfile({
          fullName: pForm.fullName.trim(),
          phone: pForm.phone.trim(),
          age: pForm.age !== '' ? Number(pForm.age) : null,
          gender: pForm.gender,
          city: pForm.city.trim() || 'Bengaluru',
          area: pForm.area.trim(),
          address: pForm.address.trim(),
          emergencyContact: pForm.emergencyContact.trim(),
          mobilityRequirements: pForm.mobilityRequirements.trim(),
          additionalNotes: pForm.additionalNotes.trim(),
        });
      } else if (currentRole === 'caretaker') {
        await updateCaretakerProfile({
          fullName: cForm.fullName.trim(),
          phone: cForm.phone.trim(),
          gender: cForm.gender,
          experienceYears: Number(cForm.experienceYears || 0),
          hourlyRateInr: Number(cForm.hourlyRateInr || 350),
          dailyRateInr: Number(cForm.dailyRateInr || 1800),
          city: cForm.city.trim() || 'Bengaluru',
          area: cForm.area.trim(),
          skills: cForm.skills,
          careCategories: cForm.careCategories,
          qualifications: cForm.qualifications,
          certifications: cForm.certifications,
          languages: cForm.languages,
          about: cForm.about.trim(),
          isAvailableNow: cForm.isAvailableNow,
        });
      }
      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 3500);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-100">
        <div className="flex items-center gap-4">
          <div className="relative">
            {currentUser?.photoUrl ? (
              <img
                src={currentUser.photoUrl}
                alt={currentUser.name}
                className="w-20 h-20 rounded-2xl object-cover ring-2 ring-indigo-500/30"
              />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-indigo-600 text-white font-black text-2xl flex items-center justify-center uppercase">
                {currentUser?.name?.charAt(0) || 'U'}
              </div>
            )}
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploadingPhoto}
              data-testid="profile-photo-upload-btn"
              className="absolute -bottom-2 -right-2 w-8 h-8 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white flex items-center justify-center shadow-md transition-colors"
              title="Upload profile photo"
            >
              {uploadingPhoto ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp"
              className="hidden"
              onChange={handlePhotoPick}
            />
          </div>

          <div>
            <h2 className="text-lg font-black text-slate-900">Profile &amp; Photo Settings</h2>
            <p className="text-xs text-slate-500">
              Upload a JPG, PNG, or WebP profile photo (max 5 MB) and keep your account details updated in MySQL.
            </p>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploadingPhoto}
              className="mt-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-800 underline"
            >
              {uploadingPhoto ? 'Uploading & optimizing photo...' : 'Change Profile Photo'}
            </button>
          </div>
        </div>

        {savedBanner && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
            <CheckCircle2 className="w-4 h-4" />
            Saved to MySQL
          </span>
        )}
      </div>

      <form onSubmit={handleSave} className="space-y-4 text-xs">
        {currentRole === 'admin' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Administrator Full Name *</label>
              <input
                type="text"
                required
                data-testid="admin-profile-name"
                value={aForm.fullName}
                onChange={(e) => setAForm((p) => ({ ...p, fullName: e.target.value }))}
                className="w-full p-2.5 rounded-xl border border-slate-300 bg-slate-50/70 focus:bg-white focus:border-indigo-500 outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Phone Number</label>
              <input
                type="tel"
                data-testid="admin-profile-phone"
                value={aForm.phone}
                onChange={(e) => setAForm((p) => ({ ...p, phone: e.target.value }))}
                placeholder="+91 98765 43210"
                className="w-full p-2.5 rounded-xl border border-slate-300 bg-slate-50/70 focus:bg-white focus:border-indigo-500 outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Admin Email</label>
              <input
                type="email"
                disabled
                value={currentUser?.email || ''}
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-100 text-slate-500 cursor-not-allowed"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Role</label>
              <input
                type="text"
                disabled
                value="Platform Administrator"
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-100 text-rose-700 font-bold cursor-not-allowed"
              />
            </div>
          </div>
        ) : currentRole === 'patient' ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={pForm.fullName}
                  onChange={(e) => setPForm((p) => ({ ...p, fullName: e.target.value }))}
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-slate-50/70 focus:bg-white focus:border-indigo-500 outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Age (Years)</label>
                <input
                  type="number"
                  min={0}
                  max={120}
                  data-testid="patient-profile-age"
                  value={pForm.age}
                  onChange={(e) => setPForm((p) => ({ ...p, age: e.target.value }))}
                  placeholder="e.g. 68"
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-slate-50/70 focus:bg-white focus:border-indigo-500 outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Gender</label>
                <select
                  value={pForm.gender}
                  onChange={(e) => setPForm((p) => ({ ...p, gender: e.target.value }))}
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-white outline-none"
                >
                  <option value="">Prefer not to say</option>
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Phone Number</label>
                <input
                  type="tel"
                  value={pForm.phone}
                  onChange={(e) => setPForm((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="+91 98765 43210"
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-slate-50/70 focus:bg-white focus:border-indigo-500 outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Emergency Contact Number *</label>
                <input
                  type="text"
                  data-testid="patient-profile-emergency"
                  value={pForm.emergencyContact}
                  onChange={(e) => setPForm((p) => ({ ...p, emergencyContact: e.target.value }))}
                  placeholder="Name & phone (e.g. Priya +91 98...)"
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-slate-50/70 focus:bg-white focus:border-indigo-500 outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">City *</label>
                <input
                  type="text"
                  required
                  value={pForm.city}
                  onChange={(e) => setPForm((p) => ({ ...p, city: e.target.value }))}
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-slate-50/70 focus:bg-white focus:border-indigo-500 outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Area / Neighbourhood</label>
                <input
                  type="text"
                  value={pForm.area}
                  onChange={(e) => setPForm((p) => ({ ...p, area: e.target.value }))}
                  placeholder="Indiranagar"
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-slate-50/70 focus:bg-white focus:border-indigo-500 outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">Home Address (kept private until booking accepted)</label>
                <input
                  type="text"
                  value={pForm.address}
                  onChange={(e) => setPForm((p) => ({ ...p, address: e.target.value }))}
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-slate-50/70 focus:bg-white focus:border-indigo-500 outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Mobility / Additional Care Notes</label>
              <textarea
                rows={3}
                value={pForm.additionalNotes}
                onChange={(e) => setPForm((p) => ({ ...p, additionalNotes: e.target.value }))}
                className="w-full p-2.5 rounded-xl border border-slate-300 bg-slate-50/70 focus:bg-white focus:border-indigo-500 outline-none"
              />
            </div>
          </>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={cForm.fullName}
                  onChange={(e) => setCForm((p) => ({ ...p, fullName: e.target.value }))}
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-slate-50/70 focus:bg-white focus:border-indigo-500 outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Phone</label>
                <input
                  type="tel"
                  value={cForm.phone}
                  onChange={(e) => setCForm((p) => ({ ...p, phone: e.target.value }))}
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-slate-50/70 focus:bg-white focus:border-indigo-500 outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Gender</label>
                <select
                  value={cForm.gender}
                  onChange={(e) => setCForm((p) => ({ ...p, gender: e.target.value }))}
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-white outline-none"
                >
                  <option value="">Prefer not to say</option>
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Experience (Years)</label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  step="0.5"
                  value={cForm.experienceYears}
                  onChange={(e) => setCForm((p) => ({ ...p, experienceYears: e.target.value }))}
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-slate-50/70 focus:bg-white focus:border-indigo-500 outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Hourly Rate (₹)</label>
                <input
                  type="number"
                  min={100}
                  max={10000}
                  value={cForm.hourlyRateInr}
                  onChange={(e) => setCForm((p) => ({ ...p, hourlyRateInr: e.target.value }))}
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-slate-50/70 focus:bg-white focus:border-indigo-500 outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Daily Rate (₹)</label>
                <input
                  type="number"
                  min={300}
                  max={50000}
                  value={cForm.dailyRateInr}
                  onChange={(e) => setCForm((p) => ({ ...p, dailyRateInr: e.target.value }))}
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-slate-50/70 focus:bg-white focus:border-indigo-500 outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">City *</label>
                <input
                  type="text"
                  required
                  value={cForm.city}
                  onChange={(e) => setCForm((p) => ({ ...p, city: e.target.value }))}
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-slate-50/70 focus:bg-white focus:border-indigo-500 outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Area / Service Zone</label>
                <input
                  type="text"
                  value={cForm.area}
                  onChange={(e) => setCForm((p) => ({ ...p, area: e.target.value }))}
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-slate-50/70 focus:bg-white focus:border-indigo-500 outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Languages (comma separated)</label>
                <input
                  type="text"
                  value={cForm.languages}
                  onChange={(e) => setCForm((p) => ({ ...p, languages: e.target.value }))}
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-slate-50/70 focus:bg-white focus:border-indigo-500 outline-none"
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Skills (comma separated)</label>
                  <input
                    type="text"
                    value={cForm.skills}
                    onChange={(e) => setCForm((p) => ({ ...p, skills: e.target.value }))}
                    className="w-full p-2.5 rounded-xl border border-slate-300 bg-slate-50/70 focus:bg-white focus:border-indigo-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Qualifications (comma separated)</label>
                  <input
                    type="text"
                    value={cForm.qualifications}
                    onChange={(e) => setCForm((p) => ({ ...p, qualifications: e.target.value }))}
                    className="w-full p-2.5 rounded-xl border border-slate-300 bg-slate-50/70 focus:bg-white focus:border-indigo-500 outline-none"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Professional Bio / About</label>
              <textarea
                rows={3}
                value={cForm.about}
                onChange={(e) => setCForm((p) => ({ ...p, about: e.target.value }))}
                className="w-full p-2.5 rounded-xl border border-slate-300 bg-slate-50/70 focus:bg-white focus:border-indigo-500 outline-none"
              />
            </div>

            <label className="inline-flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={cForm.isAvailableNow}
                onChange={(e) => setCForm((p) => ({ ...p, isAvailableNow: e.target.checked }))}
                className="w-4 h-4 rounded text-indigo-600"
              />
              Available for new bookings today
            </label>
          </>
        )}

        <div className="pt-2 flex items-center justify-between border-t border-slate-100">
          <span className="text-[11px] text-slate-400 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            Stored securely in MySQL 8.0
          </span>
          <button
            type="submit"
            disabled={saving}
            data-testid="profile-save-btn"
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{saving ? 'Saving...' : 'Save Profile Changes'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
