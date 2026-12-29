import React from 'react';
import { MessageCircle, Phone } from 'lucide-react';
import { cn } from '../../utils/cn';
import { isResponder } from './navigation';
import MicButton from './MicButton';
import SosButton from './SosButton';

const buttonClass =
  'flex min-h-[48px] cursor-pointer select-none flex-col items-center justify-center gap-0.5 rounded-control px-1 py-2 text-center text-small text-ink transition-colors duration-quick hover:bg-tint';

/**
 * Right edge on tablets and desktops: help tools, with SOS in the bottom corner as on the phone.
 * With slotRef the column widens (App sets --side-column) and the page fills the slot above the tools.
 */
export const SideColumn = ({ user, sos, slotRef, onAskAssistant, onCall }) => {
  const isWide = Boolean(slotRef);
  const toolClass = cn(buttonClass, isWide ? 'min-w-[60px]' : 'w-full');

  return (
    <aside
      aria-label={isWide ? 'Status and help' : 'Help'}
      className="relative z-40 hidden w-[var(--side-column)] shrink-0 flex-col  pr-[env(safe-area-inset-right)] text-ink md:flex"
    >
      {isWide && <div ref={slotRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain" />}
      <div
        className={cn(
          'flex pb-[max(1.25rem,env(safe-area-inset-bottom))]',
          isWide ? 'relative items-center justify-between gap-2 rounded-t-sheet bg-surface pl-3 pr-5 pt-4 shadow-sheet' : 'min-h-0 flex-1 flex-col justify-between border-l border-line bg-surface pt-3'
        )}
      >
        <div className={cn('flex', isWide ? '' : 'flex-col gap-1 px-2')}>
          <MicButton className={toolClass} />
          <button type="button" onClick={onAskAssistant} className={toolClass}>
            <MessageCircle className="h-[22px] w-[22px]" aria-hidden="true" />
            {isWide ? 'Ask' : 'Ask Prohori'}
          </button>
          <button type="button" onClick={onCall} className={toolClass}>
            <Phone className="h-[22px] w-[22px]" aria-hidden="true" />
            {isWide ? 'Call' : 'Call someone'}
          </button>
        </div>
        {!isResponder(user) && (
          <div className="flex justify-center">
            <SosButton {...sos} />
          </div>
        )}
      </div>
    </aside>
  );
};

export default SideColumn;
