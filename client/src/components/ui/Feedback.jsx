import { AlertCircle, CheckCircle2, Info, TriangleAlert } from 'lucide-react';
import { cn } from '../../lib/cn';

const ALERT_STYLES = {
  info: {
    box: 'bg-mint/50 border-sage text-darkest',
    Icon: Info,
  },
  success: {
    box: 'bg-mint border-midgreen/30 text-darkest',
    Icon: CheckCircle2,
  },
  warning: {
    box: 'bg-[#FDF6E7] border-[#D9A441]/50 text-[#5C410C]',
    Icon: TriangleAlert,
  },
  error: {
    box: 'bg-[#FBECEE] border-[#8B2635]/30 text-[#661A25]',
    Icon: AlertCircle,
  },
};

export function Alert({ variant = 'info', title, children, className, role = 'status' }) {
  const { box, Icon } = ALERT_STYLES[variant] || ALERT_STYLES.info;
  return (
    <div
      role={role}
      className={cn(
        'flex items-start gap-2.5 rounded-ctrl border px-3.5 py-3 text-sm leading-snug',
        box,
        className
      )}
    >
      <Icon className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold mb-0.5">{title}</p>}
        <div>{children}</div>
      </div>
    </div>
  );
}

const BADGE_STYLES = {
  forest: 'bg-forest text-white',
  mint: 'bg-mint text-darkest border border-sage/60',
  sage: 'bg-sage/35 text-darkest',
  amber: 'bg-[#FDF6E7] text-[#5C410C] border border-[#D9A441]/40',
  red: 'bg-[#FBECEE] text-[#661A25] border border-[#8B2635]/25',
  navy: 'bg-navy-card text-mint border border-navy-border',
  neutral: 'bg-warm text-charcoal border border-line',
};

export function Badge({ variant = 'neutral', className, children }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-pill px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap',
        BADGE_STYLES[variant] || BADGE_STYLES.neutral,
        className
      )}
    >
      {children}
    </span>
  );
}

export function Card({ className, children, ...props }) {
  return (
    <div
      className={cn(
        'rounded-card border border-line bg-white shadow-card',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function Skeleton({ className }) {
  return (
    <div
      aria-hidden="true"
      className={cn('animate-pulse rounded-ctrl bg-line/70', className)}
    />
  );
}
