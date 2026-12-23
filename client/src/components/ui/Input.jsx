import { forwardRef, useId } from 'react';
import { cn } from '../../lib/cn';

export const Input = forwardRef(function Input(
  { label, error, hint, className, id: providedId, rightSlot, ...props },
  ref
) {
  const autoId = useId();
  const id = providedId || autoId;
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-charcoal">
          {label}
          {props.required && <span className="ml-0.5 text-[#8B2635]" aria-hidden="true">*</span>}
        </label>
      )}
      <div className="relative">
        <input
          ref={ref}
          id={id}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? errorId : hint ? hintId : undefined}
          className={cn(
            'cx-interactive w-full h-11 min-h-[44px] rounded-ctrl border bg-white px-3.5 text-sm text-charcoal placeholder:text-muted/70',
            error
              ? 'border-[#8B2635] focus-visible:outline-[#8B2635]'
              : 'border-line hover:border-sage focus:border-forest',
            rightSlot ? 'pr-11' : '',
            className
          )}
          {...props}
        />
        {rightSlot && (
          <div className="absolute inset-y-0 right-1 flex items-center">{rightSlot}</div>
        )}
      </div>
      {error ? (
        <p id={errorId} className="text-xs font-medium text-[#8B2635]">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-xs text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
});

export function Textarea({ label, error, hint, className, id: providedId, ...props }) {
  const autoId = useId();
  const id = providedId || autoId;
  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-charcoal">
          {label}
          {props.required && <span className="ml-0.5 text-[#8B2635]" aria-hidden="true">*</span>}
        </label>
      )}
      <textarea
        id={id}
        aria-invalid={Boolean(error) || undefined}
        className={cn(
          'cx-interactive w-full rounded-ctrl border bg-white px-3.5 py-2.5 text-sm text-charcoal placeholder:text-muted/70',
          error ? 'border-[#8B2635]' : 'border-line hover:border-sage focus:border-forest',
          className
        )}
        {...props}
      />
      {error ? (
        <p className="text-xs font-medium text-[#8B2635]">{error}</p>
      ) : hint ? (
        <p className="text-xs text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export function Select({ label, error, className, id: providedId, children, ...props }) {
  const autoId = useId();
  const id = providedId || autoId;
  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-charcoal">
          {label}
          {props.required && <span className="ml-0.5 text-[#8B2635]" aria-hidden="true">*</span>}
        </label>
      )}
      <select
        id={id}
        aria-invalid={Boolean(error) || undefined}
        className={cn(
          'cx-interactive w-full h-11 min-h-[44px] rounded-ctrl border bg-white px-3 text-sm text-charcoal',
          error ? 'border-[#8B2635]' : 'border-line hover:border-sage focus:border-forest',
          className
        )}
        {...props}
      >
        {children}
      </select>
      {error && <p className="text-xs font-medium text-[#8B2635]">{error}</p>}
    </div>
  );
}
