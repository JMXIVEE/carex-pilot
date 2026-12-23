import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Appointment } from '../types';
import { X, Star, ShieldCheck, Check } from 'lucide-react';

interface ReviewModalProps {
  appointment: Appointment | null;
  onClose: () => void;
}

export const ReviewModal: React.FC<ReviewModalProps> = ({ appointment, onClose }) => {
  const { submitReview } = useApp();

  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [comment, setComment] = useState<string>('');
  const [selectedTags, setSelectedTags] = useState<string[]>(['Compassionate', 'Punctual']);
  const [submitting, setSubmitting] = useState<boolean>(false);

  if (!appointment) return null;

  const availableTags = [
    'Compassionate',
    'Punctual',
    'Medical Expertise',
    'Patient with Elder',
    'Great Bedside Manner',
    'Skilled Mobility Support',
    'Gentle & Caring',
  ];

  const toggleTag = (tag: string) => {
    if (selectedTags.includes(tag)) {
      setSelectedTags(selectedTags.filter((t) => t !== tag));
    } else {
      setSelectedTags([...selectedTags, tag]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;

    setSubmitting(true);
    try {
      await submitReview({
        appointmentId: appointment.id,
        caretakerId: appointment.caretakerId,
        rating,
        comment: comment.trim(),
        tags: selectedTags,
      });
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95">
        <div className="bg-slate-900 text-white p-5 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-indigo-400 uppercase tracking-wider">
              Verified Appointment Review
            </span>
            <h3 className="font-bold text-base text-white">Rate & Review Caregiver</h3>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
            <img
              src={appointment.caretakerAvatar}
              alt={appointment.caretakerName}
              className="w-12 h-12 rounded-xl object-cover"
            />
            <div>
              <h4 className="font-bold text-xs text-slate-900">{appointment.caretakerName}</h4>
              <p className="text-[11px] text-slate-500">{appointment.careType}</p>
              <p className="text-[10px] text-indigo-700 font-semibold mt-0.5">
                Completed on {appointment.date}
              </p>
            </div>
          </div>

          {/* Star selector */}
          <div className="text-center py-2">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Overall Care Rating
            </label>
            <div className="flex items-center justify-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  type="button"
                  key={star}
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  className="p-1 text-slate-300 transition-transform hover:scale-110 focus:outline-none"
                >
                  <Star
                    className={`w-8 h-8 transition-colors ${
                      star <= (hoverRating || rating)
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-slate-300'
                    }`}
                  />
                </button>
              ))}
            </div>
            <span className="text-xs font-bold text-slate-700 mt-1 block">
              {rating === 5 && 'Outstanding Care & Dedication'}
              {rating === 4 && 'Very Good & Professional'}
              {rating === 3 && 'Average Service'}
              {rating === 2 && 'Needs Improvement'}
              {rating === 1 && 'Unsatisfactory'}
            </span>
          </div>

          {/* Tag selection */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Highlight Caregiver Qualities
            </label>
            <div className="flex flex-wrap gap-1.5">
              {availableTags.map((tag) => {
                const isSelected = selectedTags.includes(tag);
                return (
                  <button
                    type="button"
                    key={tag}
                    onClick={() => toggleTag(tag)}
                    className={`text-xs px-2.5 py-1 rounded-lg border transition-all ${
                      isSelected
                        ? 'bg-indigo-50 border-indigo-500 text-indigo-900 font-semibold'
                        : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    {isSelected && '✓ '}
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Review text */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Your Written Review
            </label>
            <textarea
              required
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Describe how the caregiver supported your patient, bedside manner, and reliability..."
              className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !comment.trim()}
              className="px-5 py-2 text-xs font-bold rounded-xl bg-slate-950 text-white hover:bg-slate-900 disabled:opacity-50 transition-colors"
            >
              {submitting ? 'Publishing Review...' : 'Publish Verified Review'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
