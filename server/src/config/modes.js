import { env } from './env.js';

export function getIntegrationModes() {
  const smtpConfigured = Boolean(
    env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS && env.MAIL_FROM
  );
  const razorpayConfigured = Boolean(
    env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET
  );
  const geminiConfigured = Boolean(env.GEMINI_API_KEY);
  const mapsConfigured = Boolean(env.GOOGLE_MAPS_API_KEY);
  const clamavConfigured = Boolean(env.CLAMAV_HOST);

  return {
    smtp: {
      live: smtpConfigured,
      mode: smtpConfigured ? 'live' : 'mock',
      label: smtpConfigured ? 'SMTP Email' : '[MOCK EMAIL] Console delivery only',
    },
    gemini: {
      live: geminiConfigured,
      mode: geminiConfigured ? 'live' : 'mock',
      label: geminiConfigured ? 'Gemini AI' : '[MOCK] Simulated AI analysis & assistant',
    },
    razorpay: {
      live: razorpayConfigured,
      mode: razorpayConfigured ? 'live' : 'mock',
      label: razorpayConfigured ? 'Razorpay' : '[MOCK] Simulated payment gateway',
    },
    maps: {
      live: mapsConfigured,
      mode: mapsConfigured ? 'live' : 'mock',
      label: mapsConfigured ? 'Google Maps API' : '[MOCK] Haversine approximate distance',
    },
    clamav: {
      live: clamavConfigured,
      mode: clamavConfigured ? 'live' : 'unconfigured',
      label: clamavConfigured ? 'ClamAV' : 'Antivirus scan not configured (gap noted)',
    },
  };
}

export function getPublicMockBanner() {
  const modes = getIntegrationModes();
  const mockServices = Object.entries(modes)
    .filter(([key, value]) => !value.live && key !== 'clamav')
    .map(([key, value]) => ({ service: key, label: value.label }));

  return {
    hasMockServices: mockServices.length > 0,
    mockServices,
  };
}
