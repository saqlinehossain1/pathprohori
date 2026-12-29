import React, { forwardRef } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/cn';

const FILLED = 'sheen bg-primary text-primary-on !shadow-raise hover:bg-primary/90';
const SOFT = 'border border-line bg-surface text-ink !shadow-raise hover:bg-tint';

const VARIANTS = {
  primary: FILLED,
  secondary: SOFT,
  // Deleting or removing something. Filled red is only for SOS and Call 999.
  danger: 'border-[1.5px] border-danger bg-surface text-danger hover:bg-danger/10',
  sos: 'sheen bg-sos text-sos-on !shadow-raise hover:bg-sos/90',
  ghost: 'text-primary hover:bg-tint',
  // Older names
  brand: FILLED,
  success: FILLED,
  outline: SOFT,
};

const SIZES = {
  sm: 'min-h-touch px-4 text-small',
  md: 'min-h-control px-5 text-body',
  lg: 'min-h-urgent px-6 text-lead',
};

export const Button = forwardRef(function Button(
  { children, variant = 'primary', size = 'md', loading = false, loadingText, className = '', disabled = false, ...props },
  ref
) {
  return (
    <button
      ref={ref}
      className={cn(
        'relative inline-flex cursor-pointer items-center justify-center rounded-control font-semibold',
        'transition-[background-color,transform] duration-quick ease-settle enabled:active:scale-[0.96]',
        'disabled:pointer-events-none',
        !loading && 'disabled:opacity-50',
        SIZES[size] || SIZES.md,
        // Older pages still pass their own shadow, so ours is marked important.
        'shadow-none',
        VARIANTS[variant] || VARIANTS.primary,
        className
      )}
      {...props}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
    >
      {/* Both labels share one grid cell, so the button is as wide as the longer one and never jumps. */}
      <span className="grid place-items-center">
        <span className={cn('col-start-1 row-start-1 inline-flex items-center justify-center gap-2', loading && 'invisible')}>
          {children}
        </span>
        {(loading || loadingText) && (
          <span className={cn('col-start-1 row-start-1 inline-flex items-center justify-center gap-2', !loading && 'invisible')}>
            <Loader2 className={cn('h-5 w-5', loading && 'animate-spin')} aria-hidden="true" />
            {loadingText || <span className="sr-only">Loading</span>}
          </span>
        )}
      </span>
    </button>
  );
});

export default Button;
