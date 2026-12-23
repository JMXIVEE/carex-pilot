import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Caretaker } from '../types';
import { getMonthYearLabel } from '../utils/dateUtils';
import {
  X,
  Star,
  ShieldCheck,
  CheckCircle2,
  Calendar,
  Clock,
  MapPin,
  Award,
  FileCheck2,
  Languages,
  Phone,
  Mail,
  Heart,
  Sparkles,
  MessageSquare,
} from 'lucide-react';

export const CaretakerProfileModal: React.FC = () => {
  const {
    selectedCaretakerProfile,
    setSelectedCaretakerProfile,
    openBookingForCaretaker,
    openChatWith,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'about' | 'credentials' | 'reviews'>('about');

  if (!selectedCaretakerProfile || !selectedCaretakerProfile.id) return null;
  const c: Caretaker = selectedCaretakerProfile;

  const handleBookNow = () => {
    const caretakerToBook = c;
    setSelectedCaretakerProfile(null);
    openBookingForCaretaker(caretakerToBook);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-8 animate-in fade-in zoom-in-95 max-h-[90vh] flex flex-col">
        {/* Header Hero Area */}
        <div className="relative cx-dark-gradient text-white p-6 pb-8 border-b border-indigo-900/40 shrink-0">
          <button
            onClick={() => setSelectedCaretakerProfile(null)}
            className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
            <div className="relative">
              <img
                src={c?.avatar || 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=400&q=80'}
                alt={c?.name || 'Caretaker'}
                className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover ring-4 ring-white/10 shadow-lg"
              />
              {c.verified && (
                <span className="absolute -bottom-2 -right-2 bg-emerald-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 shadow-sm">
                  <CheckCircle2 className="w-3 h-3" />
                  VERIFIED
                </span>
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <h2 className="text-xl sm:text-2xl font-black text-white">{c.name}</h2>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 font-semibold border border-indigo-400/20">
                  {c.matchScore || 92}% Match
                </span>
              </div>
              <p className="text-xs sm:text-sm text-indigo-200 mb-2 font-medium">{c.title}</p>

              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
                <span className="flex items-center gap-1 text-amber-400 font-bold">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  {c.rating} ({c.reviewCount} reviews)
                </span>
                <span>·</span>
                <span>{c.experienceYears} Years Experience</span>
                <span>·</span>
                <span className="flex items-center gap-1 text-slate-300">
                  <MapPin className="w-3.5 h-3.5 text-indigo-400" />
                  {c.city}
                </span>
                <span>·</span>
                <span className="text-emerald-400 font-semibold">{c.availability}</span>
              </div>
            </div>

            {/* Quick Price & Action */}
            <div className="sm:text-right w-full sm:w-auto pt-3 sm:pt-0 border-t sm:border-t-0 border-white/10 flex sm:flex-col justify-between items-center sm:items-end">
              <div>
                <span className="text-[11px] text-slate-400 block">Standard Rate</span>
                <span className="text-xl font-black text-white">₹{c.hourlyRate}</span>
                <span className="text-xs text-slate-400">/hr</span>
              </div>
              <button
                onClick={handleBookNow}
                className="px-4 py-2 text-xs font-bold rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white transition-colors shadow-sm"
              >
                Book Appointment
              </button>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 bg-slate-50/80 px-6 shrink-0">
          <button
            onClick={() => setActiveTab('about')}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition-colors ${
              activeTab === 'about'
                ? 'border-indigo-600 text-indigo-800'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            About & Clinical Skills
          </button>
          <button
            onClick={() => setActiveTab('credentials')}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition-colors ${
              activeTab === 'credentials'
                ? 'border-indigo-600 text-indigo-800'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            AI Verified Credentials ({c.certificates.length})
          </button>
          <button
            onClick={() => setActiveTab('reviews')}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition-colors ${
              activeTab === 'reviews'
                ? 'border-indigo-600 text-indigo-800'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Patient Reviews ({c.reviewCount})
          </button>
        </div>

        {/* Tab Content (Scrollable) */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {activeTab === 'about' && (
            <div className="space-y-6">
              <div>
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
                  Professional Bio
                </h4>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{c.about}</p>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
                  Caregiver Competencies & Skills
                </h4>
                <div className="flex flex-wrap gap-2">
                  {c.skills.map((skill, i) => (
                    <span
                      key={i}
                      className="px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-800 text-xs font-semibold border border-indigo-200/70"
                    >
                      ✓ {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                  <h5 className="font-bold text-slate-900 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-indigo-600" />
                    Service Radius & Coverage
                  </h5>
                  <p className="text-slate-600">Base: {c.address || c.city}</p>
                  <p className="text-slate-500">Servicing families within a {c.serviceRadiusKm} km travel radius.</p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                  <h5 className="font-bold text-slate-900 flex items-center gap-1.5">
                    <Languages className="w-4 h-4 text-indigo-600" />
                    Spoken Languages
                  </h5>
                  <p className="text-slate-700 font-medium">{c.languages.join(', ')}</p>
                  <p className="text-slate-500">Effective bedside communication with elderly patients.</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'credentials' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <p>
                  <strong>CareX Multi-Stage Credential Verification:</strong> Certificates undergo automated AI Document extraction followed by mandatory clinical background check and official state board authorization by CareX Medical Administration.
                </p>
              </div>

              {c.certificates.map((cert) => (
                <div
                  key={cert.id}
                  className="p-4 rounded-xl border border-slate-200 bg-white shadow-2xs space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <Award className="w-4 h-4 text-indigo-600" />
                        <h5 className="text-xs font-bold text-slate-900">{cert.title}</h5>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {cert.institution} · Reg #{cert.certificateNumber}
                      </p>
                    </div>
                    <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      Approved
                    </span>
                  </div>

                  {cert.aiAnalysisResult && (
                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80 text-[11px] space-y-1">
                      <div className="flex items-center justify-between text-slate-500">
                        <span>AI Document Integrity Score:</span>
                        <span className="font-bold text-indigo-700">
                          {cert.aiAnalysisResult.authenticityScore}% Authenticity
                        </span>
                      </div>
                      <p className="text-slate-600 italic">"{cert.aiAnalysisResult.remarks}"</p>
                      {cert.adminNotes && (
                        <p className="text-slate-700 font-semibold pt-1 border-t border-slate-200">
                          Medical Board Note: {cert.adminNotes}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {activeTab === 'reviews' && (
            <div className="space-y-4">
              <div className="flex items-center gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-center">
                  <span className="text-3xl font-black text-slate-900">{c.rating}</span>
                  <div className="flex items-center justify-center gap-0.5 mt-1 text-amber-500">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star key={s} className="w-3.5 h-3.5 fill-amber-500" />
                    ))}
                  </div>
                  <span className="text-[11px] text-slate-400 block mt-0.5">Overall Rating</span>
                </div>
                <div className="border-l border-slate-200 pl-4 text-xs text-slate-600">
                  <p className="font-bold text-slate-900">{c.reviewCount} Verified Family Reviews</p>
                  <p className="text-slate-500">
                    Only patients who have completed appointments on CareX Pilot are eligible to submit reviews.
                  </p>
                </div>
              </div>

              {/* Sample patient reviews */}
              <div className="space-y-3">
                {[
                  {
                    author: 'Suresh Kumar (Indiranagar)',
                    rating: 5,
                    date: getMonthYearLabel(0),
                    comment:
                      'Extremely knowledgeable and reassuring bedside nurse. Managed my father’s post-operative surgical wound with sterile perfection.',
                    tags: ['Medical Precision', 'Gentle', 'Punctual'],
                  },
                  {
                    author: 'Pooja Iyer (Koramangala)',
                    rating: 5,
                    date: getMonthYearLabel(-1),
                    comment:
                      'Very dependable. Communicated vitals and medication times diligently every hour. We booked her for 3 continuous weeks.',
                    tags: ['Dementia Expert', 'Patient', 'Compassionate'],
                  },
                ].map((r, idx) => (
                  <div key={idx} className="p-3.5 rounded-xl border border-slate-200 bg-white text-xs space-y-1.5">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-bold text-slate-900">{r.author}</span>
                        <span className="text-[10px] text-slate-400 ml-2">{r.date}</span>
                      </div>
                      <div className="flex items-center gap-1 text-amber-500">
                        <Star className="w-3 h-3 fill-amber-500" />
                        <span className="text-[11px] font-bold text-slate-700">{r.rating}.0</span>
                      </div>
                    </div>
                    <p className="text-slate-600">{r.comment}</p>
                    <div className="flex flex-wrap gap-1 pt-1">
                      {r.tags.map((t, i) => (
                        <span key={i} className="text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Booking Trigger */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
          <div>
            <span className="text-xs text-slate-500 block">Rate per hour</span>
            <span className="text-base font-extrabold text-slate-900">₹{c.hourlyRate}</span>
            <span className="text-xs text-slate-500"> / hour</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const partnerUserId = c.userId;
                setSelectedCaretakerProfile(null);
                openChatWith(partnerUserId);
              }}
              data-testid="modal-chat-caretaker-btn"
              className="px-4 py-2.5 text-xs font-bold rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 transition-colors flex items-center gap-1.5"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              Message Caretaker
            </button>
            <button
              onClick={handleBookNow}
              className="px-6 py-2.5 text-xs font-bold rounded-xl bg-slate-950 hover:bg-slate-900 text-white transition-colors shadow-sm flex items-center gap-2"
            >
              <Calendar className="w-3.5 h-3.5 text-indigo-400" />
              Proceed with Booking
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
