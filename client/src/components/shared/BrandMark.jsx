import { cn } from '../../lib/cn';

/**
 * Original minimal geometric brand mark for CAREX PILOT.
 */
export function BrandMark({ className, light = false, showTagline = false }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <svg
        width="34"
        height="34"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="36" height="36" rx="10" fill={light ? '#8EB69B' : '#163832'} />
        <path
          d="M18 8.5C12.753 8.5 8.5 12.753 8.5 18C8.5 23.247 12.753 27.5 18 27.5C21.1 27.5 23.85 26.01 25.58 23.7"
          stroke={light ? '#051F20' : '#DAF1DE'}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M18 13.5V22.5M13.5 18H22.5"
          stroke={light ? '#051F20' : '#8EB69B'}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            'font-display text-base font-bold tracking-tight',
            light ? 'text-warm' : 'text-darkest'
          )}
        >
          CAREX PILOT
        </span>
        {showTagline && (
          <span className={cn('text-[11px] mt-0.5', light ? 'text-mint/80' : 'text-muted')}>
            Trusted Care Coordination
          </span>
        )}
      </span>
    </span>
  );
}
