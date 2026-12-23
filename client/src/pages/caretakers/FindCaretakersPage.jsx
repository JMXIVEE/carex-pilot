import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  BadgeCheck,
  CalendarClock,
  Heart,
  MapPin,
  Search,
  Sparkles,
  Star,
  Zap,
} from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { Button } from '../../components/ui/Button';
import { Alert, Badge, Card, Skeleton } from '../../components/ui/Feedback';
import { Input, Select } from '../../components/ui/Input';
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

export function FindCaretakersPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [params] = useSearchParams();

  const [filters, setFilters] = useState({
    q: '',
    city: '',
    careType: params.get('careType') || '',
    skills: '',
    minExperience: '',
    maxRate: '',
    sort: 'best_match',
    availableNow: false,
  });
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedId, setExpandedId] = useState(null);

  const loadResults = useCallback(async (f) => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams();
      if (f.q) qs.set('q', f.q);
      if (f.city) qs.set('city', f.city);
      if (f.careType) qs.set('careType', f.careType);
      if (f.skills) qs.set('skills', f.skills);
      if (f.minExperience) qs.set('minExperience', f.minExperience);
      if (f.maxRate) qs.set('maxRate', f.maxRate);
      if (f.availableNow) qs.set('availableNow', 'true');
      qs.set('sort', f.sort || 'best_match');

      const res = await apiRequest(`/matching/search?${qs.toString()}`);
      setResults(res.caretakers || []);
    } catch (err) {
      setError(err.message || 'Could not load caretakers.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadResults(filters);
  }, []); // initial load

  async function toggleFavorite(ctId) {
    if (!user || user.role !== 'patient') {
      showToast('Log in as a Patient / Guardian to save favorites.', 'info');
      return;
    }
    try {
      const res = await apiRequest(`/matching/favorites/${ctId}`, { method: 'POST' });
      setResults((prev) =>
        prev.map((c) => (c.id === ctId ? { ...c, isFavorite: res.isFavorite } : c))
      );
      showToast(res.isFavorite ? 'Added to favorites.' : 'Removed from favorites.', 'success');
    } catch (err) {
      showToast(err.message || 'Could not update favorite.', 'error');
    }
  }

  return (
    <PublicLayout>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
        {/* Top discovery heading + split Quick Action cards (Mapping.pdf p3 pattern) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center space-y-2">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-teal-brand">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              Verified Discovery
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-darkest">
              Find verified caretakers near you
            </h1>
            <p className="text-sm text-muted">
              Public listings show approximate area and distance only. Exact addresses are never exposed publicly.
            </p>
          </div>
          <div className="lg:col-span-5 grid grid-cols-2 gap-3">
            <Card className="p-4 flex flex-col justify-between">
              <CalendarClock className="h-5 w-5 text-forest" aria-hidden="true" />
              <div className="mt-3">
                <p className="font-display text-sm font-bold text-darkest">Schedule Care</p>
                <p className="text-xs text-muted">Book date &amp; time slot</p>
              </div>
            </Card>
            <Link
              to={user?.role === 'patient' ? '/patient?tab=instant' : '/login'}
              className="cx-interactive rounded-card bg-forest p-4 text-white flex flex-col justify-between hover:bg-midgreen"
            >
              <Zap className="h-5 w-5 text-sage" aria-hidden="true" />
              <div className="mt-3">
                <p className="font-display text-sm font-bold">Instant Care</p>
                <p className="text-xs text-mint/80">Priority request · ₹99</p>
              </div>
            </Link>
          </div>
        </div>

        {/* Filter bar */}
        <Card className="p-4 sm:p-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadResults(filters);
            }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end"
          >
            <Input
              label="Search"
              placeholder="Name, area, skill..."
              value={filters.q}
              onChange={(e) => setFilters((p) => ({ ...p, q: e.target.value }))}
            />
            <Input
              label="City"
              placeholder="Bengaluru"
              value={filters.city}
              onChange={(e) => setFilters((p) => ({ ...p, city: e.target.value }))}
            />
            <Select
              label="Care Type"
              value={filters.careType}
              onChange={(e) => setFilters((p) => ({ ...p, careType: e.target.value }))}
            >
              <option value="">All categories</option>
              {CARE_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </Select>
            <Input
              label="Max ₹/hr"
              type="number"
              min="100"
              placeholder="e.g. 600"
              value={filters.maxRate}
              onChange={(e) => setFilters((p) => ({ ...p, maxRate: e.target.value }))}
            />
            <Select
              label="Sort by"
              value={filters.sort}
              onChange={(e) => {
                const next = { ...filters, sort: e.target.value };
                setFilters(next);
                loadResults(next);
              }}
            >
              <option value="best_match">Best Match</option>
              <option value="highest_rating">Highest Rating</option>
              <option value="most_experienced">Most Experienced</option>
              <option value="nearest">Nearest</option>
              <option value="available_now">Available Now</option>
              <option value="lowest_price">Lowest Rate</option>
            </Select>
            <Button type="submit" loading={loading} data-testid="search-caretakers-btn" className="w-full">
              <Search className="h-4 w-4" aria-hidden="true" />
              Apply Filters
            </Button>
          </form>
        </Card>

        {error && <Alert variant="error" role="alert">{error}</Alert>}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Skeleton className="h-48 rounded-card" />
            <Skeleton className="h-48 rounded-card" />
          </div>
        ) : results.length === 0 ? (
          <Card className="p-10 text-center space-y-2">
            <p className="font-display text-lg font-bold text-darkest">
              No verified caretakers match these filters yet
            </p>
            <p className="text-sm text-muted">
              Try clearing filters or check back after caretakers complete administrator verification.
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {results.map((ct) => (
              <Card key={ct.id} className="p-5 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      {ct.photoUrl ? (
                        <img
                          src={ct.photoUrl}
                          alt={ct.fullName}
                          className="h-14 w-14 rounded-card object-cover border border-line shrink-0"
                        />
                      ) : (
                        <div className="h-14 w-14 rounded-card bg-mint text-forest font-display font-bold text-lg flex items-center justify-center shrink-0">
                          {ct.fullName.charAt(0)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <h2 className="font-display text-lg font-bold text-darkest truncate">
                          {ct.fullName}
                        </h2>
                        <p className="text-xs text-muted flex items-center gap-1 flex-wrap">
                          <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                          {ct.serviceAreaLabel}
                          {ct.match?.distanceKm != null && ` · ${ct.match.distanceKm} km away`}
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {ct.isVerified && (
                            <Badge variant="mint">
                              <BadgeCheck className="h-3 w-3" aria-hidden="true" />
                              Verified
                            </Badge>
                          )}
                          {ct.isDemo && <Badge variant="amber">Demo data</Badge>}
                          <Badge variant="forest">
                            <Sparkles className="h-3 w-3" aria-hidden="true" />
                            {ct.match?.matchScore ?? 0}% Match
                          </Badge>
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label={ct.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                      onClick={() => toggleFavorite(ct.id)}
                      className="h-10 w-10 rounded-pill border border-line flex items-center justify-center text-muted hover:text-[#8B2635] hover:border-[#8B2635]/40 shrink-0"
                    >
                      <Heart
                        className={`h-4 w-4 ${ct.isFavorite ? 'fill-[#8B2635] text-[#8B2635]' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>

                  <p className="text-sm text-muted line-clamp-2">{ct.about || 'Verified caregiving profile.'}</p>

                  <div className="flex flex-wrap gap-1.5">
                    {(ct.skills || []).slice(0, 4).map((sk) => (
                      <Badge key={sk} variant="neutral">{sk}</Badge>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted pt-1 border-t border-line">
                    <span className="font-semibold text-darkest tabular-nums">
                      ₹{ct.hourlyRateInr}/hr · ₹{ct.dailyRateInr}/day
                    </span>
                    <span>{ct.experienceYears} yrs exp</span>
                    <span className="inline-flex items-center gap-1">
                      <Star className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
                      {ct.reviewCount > 0 ? `${ct.avgRating.toFixed(1)} (${ct.reviewCount})` : 'No reviews yet'}
                    </span>
                  </div>

                  {/* Transparent Match Breakdown Toggle */}
                  <button
                    type="button"
                    onClick={() => setExpandedId(expandedId === ct.id ? null : ct.id)}
                    className="text-xs font-semibold text-teal-brand hover:underline"
                  >
                    {expandedId === ct.id ? 'Hide match breakdown' : 'View match breakdown'}
                  </button>

                  {expandedId === ct.id && ct.match && (
                    <div className="rounded-ctrl bg-warm border border-line p-3 space-y-1.5 text-xs">
                      {ct.match.breakdown.map((b) => (
                        <div key={b.key} className="flex items-center justify-between gap-2">
                          <span className="font-medium text-charcoal">
                            {b.label} ({b.effectiveWeight}%)
                          </span>
                          <span className="text-muted text-right">{b.reason}</span>
                        </div>
                      ))}
                      {ct.match.excludedCriteria?.length > 0 && (
                        <p className="pt-1.5 border-t border-line text-[11px] text-muted">
                          Excluded (insufficient data, weights renormalized):{' '}
                          {ct.match.excludedCriteria.map((ex) => ex.key).join(', ')}.
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <Link to={`/caretakers/${ct.id}`} className="flex-1">
                    <Button variant="secondary" size="sm" className="w-full">
                      View Profile
                    </Button>
                  </Link>
                  <Link to={`/book/${ct.id}`} className="flex-1">
                    <Button size="sm" className="w-full">
                      Book Appointment
                    </Button>
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
