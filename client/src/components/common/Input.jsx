import React, { forwardRef, useId } from 'react';
import { cn } from '../../utils/cn';

/** Shared look for inputs, selects and text areas. */
export const fieldClass =
  'block w-full min-h-control rounded-control border-[1.5px] border-edge bg-surface px-4 py-2 text-body text-ink ' +
  'placeholder:text-muted transition-[border-color,box-shadow] duration-quick focus-visible:border-primary focus-visible:shadow-[0_0_0_4px_rgb(var(--c-primary)/0.18)] focus-visible:outline-none ' +
  'disabled:cursor-not-allowed disabled:border-line disabled:bg-tint disabled:text-muted ' +
  'aria-[invalid=true]:border-danger';

export const Input = forwardRef(function Input(
  { label, hint, error, action, id, className = '', labelClassName = '', ...props },
  ref
) {
  const autoId = useId();
  const fieldId = id || autoId;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={fieldId} className={cn('mb-1.5 block text-small font-semibold text-ink', labelClassName)}>
          {label}
        </label>
      )}
      <div className="relative">
        <input
          ref={ref}
          id={fieldId}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={[errorId, hintId].filter(Boolean).join(' ') || undefined}
          className={cn(fieldClass, className)}
          {...props}
        />
        {/* A button inside the field, such as "Show password" */}
        {action && <div className="absolute inset-y-0 right-1 flex items-center">{action}</div>}
      </div>
      {hint && (
        <p id={hintId} className="mt-1.5 text-small text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="mt-1.5 text-small font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
});

export default Input;
