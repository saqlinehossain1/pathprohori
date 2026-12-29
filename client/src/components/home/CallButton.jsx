import React from 'react';
import { Phone } from 'lucide-react';
import { cn } from '../../utils/cn';

const LOOKS = {
  sos: 'sheen min-h-urgent bg-sos text-lead text-sos-on',
  secondary: 'min-h-control border border-line bg-surface text-body text-ink',
};

/** A phone call works without the app's connection, so it is a plain link. */
export const CallButton = ({ name, phone, look = 'secondary' }) => (
  <a
    href={`tel:${phone}`}
    className={cn('flex w-full items-center justify-center gap-2 rounded-control px-5 text-center font-semibold shadow-raise transition-transform duration-quick ease-settle active:scale-[0.96]', LOOKS[look])}
  >
    <Phone className="h-5 w-5 shrink-0" aria-hidden="true" />
    <span className="min-w-0 break-words">Call {name}</span>
  </a>
);

export default CallButton;
