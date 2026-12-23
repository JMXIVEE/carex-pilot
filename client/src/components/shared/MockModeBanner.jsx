import { TriangleAlert } from 'lucide-react';
import { cn } from '../../lib/cn';

/**
 * Visible mock-mode banner (Section 1 rule #9 & Section 6.5).
 * Never hides missing SMTP / Gemini / Razorpay / Maps credentials.
 */
export function MockModeBanner({ mockBanner, dark = false, className }) {
  if (!mockBanner?.hasMockServices) return null;

  const names = mockBanner.mockServices.map((s) => s.label).join(' · ');

  return (
    <div
      role="status"
      className={cn(
        'flex flex-wrap items-center gap-2 border-b px-4 py-2 text-xs font-medium',
        dark
          ? 'border-[#D9A441]/40 bg-[#2C2412] text-[#F9E7BA]'
          : 'border-[#D9A441]/40 bg-[#FDF6E7] text-[#5C410C]',
        className
      )}
    >
      <TriangleAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span className="font-bold uppercase tracking-wide">Mock Mode Active:</span>
      <span>{names}</span>
    </div>
  );
}
