import React from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Check, KeyRound, MapPin, Mic, Quote } from 'lucide-react';
import { cn } from '../../utils/cn';
import { PRESS } from './formParts';
import { SetupPanel } from './SetupPanels';

/** The open form is in the address (?open=pin), so the phone's back button closes it and other pages can link to it. */
export const usePanel = () => {
  const [params, setParams] = useSearchParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  return {
    name: params.get('open'),
    open: (name) => setParams({ open: name }, { state: { isFromHere: true } }),
    // From one form to the next: Back then goes to the page, not to the form before.
    swap: (name) => setParams({ open: name }, { replace: true, state }),
    close: () => (state?.isFromHere ? navigate(-1) : setParams({}, { replace: true })),
  };
};

/** A page that scrolls by itself. A form covers this area only, so SOS and the bar stay in reach. */
export const SetupPage = ({ setup, panel, children }) => (
  <div className="relative h-full">
    <div inert={panel.name ? '' : undefined} className="h-full overflow-y-auto overscroll-contain px-4 pb-8 pt-1">
      <div className="arrive mx-auto max-w-xl space-y-3">{children}</div>
    </div>
    {panel.name && <SetupPanel key={panel.name} setup={setup} panel={panel} />}
  </div>
);

const ICONS = { phrase: Quote, pin: KeyRound, mic: Mic, location: MapPin };

const Tile = ({ check, onOpen }) => {
  const Icon = ICONS[check.key];
  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn('flex min-h-[136px] flex-col items-start rounded-sheet bg-surface p-4 text-left shadow-raise', PRESS, !check.done && 'shadow-[inset_0_0_0_2px_rgb(var(--c-hazard))]')}
    >
      <span className="flex w-full items-center justify-between">
        <Icon className={cn('h-7 w-7', check.done && 'text-primary')} aria-hidden="true" />
        {check.done ? (
          <span className="grid h-6 w-6 place-items-center rounded-full bg-primary text-primary-on">
            <Check className="h-4 w-4" strokeWidth={3.5} aria-hidden="true" />
          </span>
        ) : (
          <span className="rounded-full bg-hazard px-2.5 text-small font-bold leading-6 text-hazard-on">To do</span>
        )}
      </span>
      <span className="mt-auto pt-3 font-bold">{check.title}</span>
      <span className="text-small text-muted">{check.detail}</span>
    </button>
  );
};

export const SetupTiles = ({ checks, onOpen }) => (
  <div className="grid grid-cols-2 gap-3 [&>:last-child:nth-child(odd)]:col-span-2">
    {checks.map((check) => (
      <Tile key={check.key} check={check} onOpen={() => onOpen(check.panel)} />
    ))}
  </div>
);
