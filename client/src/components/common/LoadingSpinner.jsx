import React from 'react';
import { Loader2 } from 'lucide-react';
import Logo from './Logo';

export const LoadingSpinner = ({ label = 'Loading…', withLogo }) => (
  <div role="status" className="flex flex-col items-center justify-center gap-3 p-12">
    {withLogo && <Logo large className="mb-3 text-ink" />}
    <Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden="true" />
    <p className="text-small font-medium text-muted">{label}</p>
  </div>
);

export default LoadingSpinner;
