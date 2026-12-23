import { env } from '../config/env.js';

/**
 * Computes approximate straight-line distance in kilometers (Haversine formula).
 */
export function haversineKm(lat1, lng1, lat2, lng2) {
  const nums = [lat1, lng1, lat2, lng2].map(Number);
  if (nums.some((n) => !Number.isFinite(n))) return null;

  const [la1, ln1, la2, ln2] = nums;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(la2 - la1);
  const dLng = toRad(ln2 - ln1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(la1)) * Math.cos(toRad(la2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

/**
 * Computes distance using Google Maps Distance Matrix when GOOGLE_MAPS_API_KEY is configured,
 * otherwise falls back transparently to Haversine approximate distance marked [MOCK].
 */
export async function computeDistanceKm(origin, destination) {
  if (
    origin?.lat == null ||
    origin?.lng == null ||
    destination?.lat == null ||
    destination?.lng == null
  ) {
    return { distanceKm: null, durationMinutes: null, isMock: !env.GOOGLE_MAPS_API_KEY, source: 'missing_coords' };
  }

  if (env.GOOGLE_MAPS_API_KEY) {
    try {
      const url = new URL('https://maps.googleapis.com/maps/api/distancematrix/json');
      url.searchParams.set('origins', `${origin.lat},${origin.lng}`);
      url.searchParams.set('destinations', `${destination.lat},${destination.lng}`);
      url.searchParams.set('mode', 'driving');
      url.searchParams.set('key', env.GOOGLE_MAPS_API_KEY);

      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (res.ok) {
        const data = await res.json();
        const el = data?.rows?.[0]?.elements?.[0];
        if (el?.status === 'OK') {
          return {
            distanceKm: Math.round((el.distance.value / 1000) * 10) / 10,
            durationMinutes: Math.round(el.duration.value / 60),
            isMock: false,
            source: 'google_maps',
          };
        }
      }
    } catch {
      // Fall through to approximate Haversine below with explicit flag
    }
  }

  const km = haversineKm(origin.lat, origin.lng, destination.lat, destination.lng);
  return {
    distanceKm: km,
    durationMinutes: km !== null ? Math.max(5, Math.round(km * 3.5)) : null,
    isMock: true,
    source: 'haversine_mock',
  };
}
