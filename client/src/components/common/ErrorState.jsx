import React from 'react';
import { AlertTriangle } from 'lucide-react';
import Button from './Button';

/** A part of the page that could not load. Say what failed and offer a way on. */
export const ErrorState = ({ title, message, onRetry, retryLabel = 'Try again' }) => (
  <div role="alert" className="flex flex-col items-center px-5 py-12 text-center">
    <AlertTriangle className="mb-3 h-8 w-8 text-danger" aria-hidden="true" />
    <p className="text-lead text-ink">{title}</p>
    {message && <p className="mt-1 max-w-sm text-pretty text-body text-muted">{message}</p>}
    {onRetry && (
      <Button type="button" variant="secondary" className="mt-5" onClick={onRetry}>
        {retryLabel}
      </Button>
    )}
  </div>
);

export default ErrorState;
