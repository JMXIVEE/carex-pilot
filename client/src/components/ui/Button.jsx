import { forwardRef } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/cn';

const VARIANT_CLASSES = {
  primary:
    'bg-forest text-white hover:bg-midgreen active:bg-darkest border border-transparent shadow-sm',
  secondary:
    'bg-white text-forest border border-line hover:bg-mint/45 hover:border-sage active:bg-mint/70',
  ghost:
    'bg-transparent text-charcoal border border-transparent hover:bg-mint/40 active:bg-mint/60',
  danger:
    'bg-[#8B2635] text-white border border-transparent hover:bg-[#701D29] active:bg-[#591620]',
  teal:
    'bg-teal-brand text-white border border-transparent hover:bg-teal-hover active:bg-forest',
  sage:
    'bg-sage text-darkest border border-transparent hover:bg-mint active:bg-sage/85',
};

const SIZE_CLASSES = {
  sm: 'h-9 px-3.5 text-sm gap-1.5 rounded-ctrl',
  md: 'h-11 px-5 text-sm gap-2 rounded-ctrl min-h-[44px]',
  lg: 'h-12 px-6 text-base gap-2.5 rounded-ctrl min-h-[48px]',
};

/**
 * Single calibrated Button component shared across CAREX PILOT (Section 27).
 * Loading state disables clicks automatically to prevent double submission.
 */
export const Button = forwardRef(function Button(
  {
    className,
    variant = 'primary',
    size = 'md',
    loading = false,
    disabled = false,
    type = 'button',
    children,
    ...props
  },
  ref
) {
  const isDisabled = disabled || loading;

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={cn(
        'cx-interactive inline-flex items-center justify-center font-medium select-none whitespace-nowrap',
        'disabled:opacity-60 disabled:cursor-not-allowed',
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary,
        SIZE_CLASSES[size] || SIZE_CLASSES.md,
        className
      )}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />}
      {children}
    </button>
  );
});
