import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { Caretaker } from '../types';
import { InteractiveMap } from '../components/InteractiveMap';
import {
  Search,
  Filter,
  Star,
  ShieldCheck,
  CheckCircle2,
  MapPin,
  Calendar,
  Sparkles,
  SlidersHorizontal,
  X,
} from 'lucide-react';

export const FindCarePage: React.FC = () => {
  const {
    caretakers,
    careRequirements,
    openBookingForCaretaker,
    setSelectedCaretakerProfile,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCareType, setSelectedCareType] = useState('All');
  const [selectedAvailability, setSelectedAvailability] = useState('All');
  const [minRating, setMinRating] = useState<number>(0);
  const [maxRate, setMaxRate] = useState<number>(600);
  const [selectedCaretakerId, setSelectedCaretakerId] = useState<string>('car_1');

  // Filter logic
  const filteredCaretakers = useMemo(() => {
    return caretakers.filter((c) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesQuery =
          c.name.toLowerCase().includes(q) ||
          c.title.toLowerCase().includes(q) ||
          c.city.toLowerCase().includes(q) ||
          c.skills.some((s) => s.toLowerCase().includes(q));
        if (!matchesQuery) return false;
      }

      if (selectedCareType !== 'All') {
        const matchesType = c.skills.some((s) =>
          s.toLowerCase().includes(selectedCareType.toLowerCase())
        );
        if (!matchesType) return false;
      }

      if (selectedAvailability !== 'All' && c.availability !== selectedAvailability) {
        return false;
      }

      if (c.rating < minRating) return false;
      if (c.hourlyRate > maxRate) return false;

      return true;
    });
  }, [caretakers, searchQuery, selectedCareType, selectedAvailability, minRating, maxRate]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header & Main Search */}
      <div className="space-y-4">
        <div>
          <span className="text-[11px] font-bold text-indigo-700 uppercase tracking-wider bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-200">
            Intelligent Care Matching
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-950 tracking-tight mt-1">
            Find Qualified & Verified Caretakers
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
            Matched with patient profile for <strong>{careRequirements.patientName}</strong> ({careRequirements.city}).
          </p>
        </div>

        {/* Search Bar */}
        <div className="p-2 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-2">
          <div className="flex-1 flex items-center gap-2.5 px-3 py-2 bg-slate-50 rounded-xl">
            <Search className="w-4 h-4 text-indigo-600 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="What kind of care do you need? (e.g. Elderly Care, Dementia, Wound Dressing, Physio)"
              className="w-full text-xs sm:text-sm bg-transparent border-none focus:outline-none text-slate-900 placeholder:text-slate-400"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Filter Controls Bar */}
        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
          <span className="text-slate-400 font-semibold flex items-center gap-1 mr-1">
            <Filter className="w-3.5 h-3.5" />
            Filters:
          </span>

          {/* Care Type filter */}
          <select
            value={selectedCareType}
            onChange={(e) => setSelectedCareType(e.target.value)}
            className="p-2 rounded-xl border border-slate-200 bg-white font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="All">All Care Types</option>
            <option value="Elderly Care">Elderly Care</option>
            <option value="Dementia">Dementia & Alzheimer's</option>
            <option value="Mobility">Mobility & Rehab</option>
            <option value="Medication">Medication & Vitals</option>
            <option value="Pediatric">Pediatric Care</option>
            <option value="Wound">Wound & Surgical Care</option>
          </select>

          {/* Availability filter */}
          <select
            value={selectedAvailability}
            onChange={(e) => setSelectedAvailability(e.target.value)}
            className="p-2 rounded-xl border border-slate-200 bg-white font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="All">Any Availability</option>
            <option value="Available Today">Available Today</option>
            <option value="Available Tomorrow">Available Tomorrow</option>
            <option value="Weekend Only">Weekend Only</option>
          </select>

          {/* Rating filter */}
          <select
            value={minRating}
            onChange={(e) => setMinRating(Number(e.target.value))}
            className="p-2 rounded-xl border border-slate-200 bg-white font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value={0}>Any Rating</option>
            <option value={4.7}>★ 4.7 & higher</option>
            <option value={4.9}>★ 4.9 & higher</option>
          </select>

          {/* Rate ceiling */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 bg-white">
            <span className="text-slate-500">Max: ₹{maxRate}/hr</span>
            <input
              type="range"
              min={250}
              max={600}
              step={25}
              value={maxRate}
              onChange={(e) => setMaxRate(Number(e.target.value))}
              className="w-20 accent-indigo-600"
            />
          </div>

          <span className="text-slate-400 text-[11px] ml-auto">
            Showing {filteredCaretakers.length} matches
          </span>
        </div>
      </div>

      {/* Split-Screen Layout: Caretaker Cards on Left, Interactive Map on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Side: Caretaker Cards List */}
        <div className="lg:col-span-6 space-y-4">
          {filteredCaretakers.length === 0 ? (
            <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 text-slate-400">
              <Search className="w-8 h-8 mx-auto mb-2 text-slate-300" />
              <h4 className="text-sm font-bold text-slate-800">No caretakers found for these filters</h4>
              <p className="text-xs text-slate-500 mt-1">Try relaxing rate or availability filters.</p>
            </div>
          ) : (
            filteredCaretakers.map((c) => (
              <div
                key={c.id}
                onMouseEnter={() => setSelectedCaretakerId(c.id)}
                className={`p-5 rounded-2xl bg-white border transition-all shadow-2xs hover:shadow-md ${
                  selectedCaretakerId === c.id
                    ? 'border-indigo-500 ring-1 ring-indigo-500'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3.5">
                    <div className="relative">
                      <img
                        src={c?.avatar || 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=400&q=80'}
                        alt={c?.name || 'Caretaker'}
                        className="w-16 h-16 rounded-xl object-cover ring-2 ring-slate-100"
                      />
                      {c.verified && (
                        <span className="absolute -bottom-1 -right-1 bg-emerald-600 text-white rounded-full p-0.5 shadow-sm">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                        <h3 className="font-extrabold text-sm sm:text-base text-slate-900">{c.name}</h3>
                        {c.verified && (
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                            ✓ VERIFIED
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 font-medium">{c.title}</p>
                      <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-500 mt-1">
                        <span className="flex items-center gap-1 text-amber-500 font-bold">
                          <Star className="w-3.5 h-3.5 fill-amber-500" />
                          {c.rating}
                        </span>
                        <span>·</span>
                        <span>{c.experienceYears} Years Exp</span>
                        <span>·</span>
                        <span className="flex items-center gap-1 text-slate-600">
                          <MapPin className="w-3 h-3 text-indigo-600" />
                          {c.city}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Match Percentage Badge */}
                  <div className="text-right shrink-0">
                    <span className="inline-flex items-center gap-1 text-xs font-black text-indigo-800 bg-indigo-50 px-2.5 py-1 rounded-full border border-indigo-200">
                      <Sparkles className="w-3 h-3 text-indigo-600" />
                      {c.matchScore || 92}% Match
                    </span>
                    <span className="block text-xs font-black text-slate-900 mt-1.5">
                      ₹{c.hourlyRate}/hr
                    </span>
                  </div>
                </div>

                {/* Skills tags */}
                <div className="flex flex-wrap gap-1.5 mt-3 pt-3 border-t border-slate-100">
                  {c.skills.slice(0, 4).map((s, idx) => (
                    <span
                      key={idx}
                      className="text-[11px] px-2 py-0.5 rounded-md bg-slate-50 text-slate-700 border border-slate-200/80 font-medium"
                    >
                      {s}
                    </span>
                  ))}
                  {c.skills.length > 4 && (
                    <span className="text-[11px] px-1 text-slate-400">+{c.skills.length - 4} more</span>
                  )}
                </div>

                {/* Footer status and action buttons */}
                <div className="flex items-center justify-between pt-3 mt-3 border-t border-slate-100 text-xs">
                  <span className="font-semibold text-emerald-700 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                    {c.availability}
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setSelectedCaretakerProfile(c)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 transition-colors"
                    >
                      View Profile
                    </button>
                    <button
                      onClick={() => openBookingForCaretaker(c)}
                      className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold transition-colors shadow-2xs"
                    >
                      Request Care
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Right Side: Map Display */}
        <div className="lg:col-span-6 sticky top-24">
          <InteractiveMap
            selectedCaretakerId={selectedCaretakerId}
            onSelectCaretaker={(c) => setSelectedCaretakerId(c.id)}
          />
        </div>
      </div>
    </div>
  );
};
