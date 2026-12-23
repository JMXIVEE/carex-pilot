import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { Caretaker } from '../types';
import { INITIAL_CARETAKERS } from '../data/initialData';
import {
  MapPin,
  Navigation,
  ShieldCheck,
  Star,
  Layers,
  Compass,
  Sparkles,
  Phone,
} from 'lucide-react';

interface InteractiveMapProps {
  onSelectCaretaker?: (c: Caretaker) => void;
  selectedCaretakerId?: string;
}

export const InteractiveMap: React.FC<InteractiveMapProps> = ({
  onSelectCaretaker,
  selectedCaretakerId,
}) => {
  const { caretakers, careRequirements, openBookingForCaretaker } = useApp();
  const [activePin, setActivePin] = useState<Caretaker | null>(
    (caretakers.length > 0 ? caretakers : INITIAL_CARETAKERS).find((c) => c.id === selectedCaretakerId) ||
    (caretakers.length > 0 ? caretakers[0] : INITIAL_CARETAKERS[0]) || null
  );

  useEffect(() => {
    if (selectedCaretakerId) {
      const found = caretakers.find((c) => c.id === selectedCaretakerId);
      if (found) setActivePin(found);
    } else if (!activePin && caretakers.length > 0) {
      setActivePin(caretakers[0]);
    }
  }, [selectedCaretakerId, caretakers]);

  // Map coordinates simulation for Bangalore locations
  // Center is patient at Indiranagar (x: 52%, y: 46%)
  const pinCoordinates: Record<string, { x: number; y: number; distanceKm: number }> = {
    car_1: { x: 48, y: 56, distanceKm: 3.8 }, // Koramangala
    car_2: { x: 50, y: 70, distanceKm: 6.2 }, // HSR Layout
    car_3: { x: 56, y: 42, distanceKm: 1.4 }, // Indiranagar North
    car_4: { x: 82, y: 45, distanceKm: 12.0 }, // Whitefield
    car_5: { x: 42, y: 68, distanceKm: 7.5 }, // BTM Layout
  };

  return (
    <div className="relative w-full h-[520px] rounded-2xl overflow-hidden bg-slate-900 border border-slate-700/80 shadow-inner flex flex-col">
      {/* Map Control Header */}
      <div className="absolute top-4 left-4 z-20 flex items-center gap-2">
        <div className="bg-slate-900/90 backdrop-blur-md px-3.5 py-2 rounded-xl border border-slate-700/80 text-white shadow-lg flex items-center gap-2.5">
          <Navigation className="w-4 h-4 text-indigo-400" />
          <div>
            <p className="text-xs font-bold leading-tight">Patient: {careRequirements.city}</p>
            <p className="text-[10px] text-slate-400 leading-tight">5 Verified Caretakers within 15 km</p>
          </div>
        </div>
      </div>

      <div className="absolute top-4 right-4 z-20 flex items-center gap-1.5 bg-slate-900/90 backdrop-blur-md px-2.5 py-1.5 rounded-xl border border-slate-700/80 text-[11px] text-slate-300">
        <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
        <span>Google Maps Radar View</span>
      </div>

      {/* SVG Map Canvas Simulation with road grid lines and area circles */}
      <div
        className="relative flex-1 w-full h-full overflow-hidden select-none transition-colors"
        style={{ backgroundColor: 'var(--cx-map-bg)' }}
      >
        <svg className="absolute inset-0 w-full h-full opacity-40" xmlns="http://www.w3.org/2000/svg">
          {/* Subtle Grid pattern representing city streets */}
          <defs>
            <pattern id="city-grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#1e293b" strokeWidth="0.8" />
            </pattern>
            <radialGradient id="patient-radius" cx="50%" cy="50%" r="50%">
              <stop offset="0%" style={{ stopColor: 'var(--cx-map-accent)', stopOpacity: 0.3 }} />
              <stop offset="100%" style={{ stopColor: 'var(--cx-map-accent)', stopOpacity: 0.02 }} />
            </radialGradient>
          </defs>

          <rect width="100%" height="100%" fill="url(#city-grid)" />

          {/* Major arterials/roads */}
          <path d="M 0 150 Q 250 200, 600 240 T 1200 320" stroke="#334155" strokeWidth="3" fill="none" />
          <path d="M 280 0 L 340 600" stroke="#334155" strokeWidth="2.5" fill="none" />
          <path d="M 500 0 Q 520 300, 560 600" stroke="#334155" strokeWidth="2" fill="none" />
          <path d="M 0 380 L 1000 450" stroke="#1e293b" strokeWidth="2" fill="none" />

          {/* Patient coverage radius ring */}
          <circle cx="52%" cy="46%" r="140" fill="url(#patient-radius)" style={{ stroke: 'var(--cx-map-stroke)' }} strokeWidth="1" strokeDasharray="4 4" />
          <circle cx="52%" cy="46%" r="70" fill="none" style={{ stroke: 'var(--cx-map-accent)' }} strokeWidth="1" strokeOpacity="0.5" />
        </svg>

        {/* Patient Location Center Marker */}
        <div
          className="absolute z-10 -translate-x-1/2 -translate-y-1/2 transition-transform"
          style={{ left: '52%', top: '46%' }}
        >
          <div className="relative group flex flex-col items-center">
            <span className="relative flex h-8 w-8">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-60"></span>
              <span className="relative inline-flex rounded-full h-8 w-8 bg-indigo-500 text-white items-center justify-center font-bold text-xs shadow-lg ring-2 ring-white">
                🏠
              </span>
            </span>
            <div className="mt-1 px-2 py-0.5 rounded bg-slate-900/90 text-indigo-300 text-[10px] font-bold whitespace-nowrap shadow-sm border border-indigo-500/30">
              Patient Residence
            </div>
          </div>
        </div>

        {/* Caretaker Markers */}
        {caretakers.map((c) => {
          const coords = pinCoordinates[c.id] || { x: 50, y: 50, distanceKm: 4.5 };
          const isSelected = activePin?.id === c.id;

          return (
            <div
              key={c.id}
              onClick={() => {
                setActivePin(c);
                if (onSelectCaretaker) onSelectCaretaker(c);
              }}
              className="absolute z-10 -translate-x-1/2 -translate-y-1/2 cursor-pointer transition-all hover:scale-110"
              style={{ left: `${coords.x}%`, top: `${coords.y}%` }}
            >
              <div className="relative flex flex-col items-center">
                <div
                  className={`w-9 h-9 rounded-full overflow-hidden border-2 transition-all shadow-md ${
                    isSelected
                      ? 'ring-4 ring-indigo-400 border-white scale-110'
                      : 'border-slate-800 hover:border-indigo-400'
                  }`}
                >
                  <img
                    src={c?.avatar || 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=400&q=80'}
                    alt={c?.name || 'Caretaker'}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div
                  className={`mt-1 px-2 py-0.5 rounded text-[10px] font-bold whitespace-nowrap shadow-xs transition-colors ${
                    isSelected
                      ? 'bg-indigo-500 text-white'
                      : 'bg-slate-900/90 text-slate-200 border border-slate-700'
                  }`}
                >
                  {c.name.split(' ')[0]} · {coords.distanceKm} km
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Selected Caretaker Floating Drawer Info */}
      {activePin && (
        <div className="p-4 bg-slate-950/95 backdrop-blur-md border-t border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 z-20">
          <div className="flex items-center gap-3">
            <img
              src={activePin?.avatar || 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=400&q=80'}
              alt={activePin?.name || 'Caretaker'}
              className="w-12 h-12 rounded-xl object-cover ring-2 ring-indigo-500/40"
            />
            <div>
              <div className="flex items-center gap-1.5">
                <h4 className="font-bold text-white text-xs sm:text-sm">{activePin.name}</h4>
                {activePin.verified && (
                  <span className="text-[10px] font-bold text-emerald-300 bg-emerald-950/80 border border-emerald-500/40 px-1.5 py-0.2 rounded">
                    VERIFIED
                  </span>
                )}
                <span className="text-[10px] text-indigo-300 font-semibold px-1.5 py-0.2 rounded bg-indigo-900/50">
                  {activePin.matchScore || 92}% Match
                </span>
              </div>
              <p className="text-[11px] text-slate-400">{activePin.title}</p>
              <div className="flex items-center gap-3 text-[11px] text-slate-300 mt-0.5">
                <span className="flex items-center gap-1 text-amber-400 font-semibold">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  {activePin.rating}
                </span>
                <span>·</span>
                <span>{pinCoordinates[activePin.id]?.distanceKm || 3.8} km away (~14 mins transit)</span>
                <span>·</span>
                <span className="font-bold text-white">₹{activePin.hourlyRate}/hr</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={() => openBookingForCaretaker(activePin)}
              className="flex-1 sm:flex-none px-4 py-2 text-xs font-bold rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white transition-colors shadow-sm text-center"
            >
              Book This Caretaker
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
