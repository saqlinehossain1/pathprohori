import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { LocateOff, Maximize2, Minimize2 } from 'lucide-react';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { cn } from '../../utils/cn';
import HomeMap from './HomeMap';
import { StatusHead } from './HomeParts';

/**
 * Where things go on Home. Phone: one column, with the status on the map card and the main action below it,
 * in reach of the thumb. From 768px the panel moves into the side column (sideSlot), next to the map.
 * isShort: a smaller map. foot: stays in view below the scrolling part.
 */
export const HomeView = ({ mode, status, map, isShort, isLocationOff, sideSlot, foot, children }) => {
  const isWide = useMediaQuery('(min-width: 768px)');
  const [isTall, setIsTall] = useState(false);
  const isUrgent = mode === 'sos' || mode === 'unsafe';
  // Calling for help never waits below a large map.
  const showTall = isTall && !isUrgent && Boolean(map);

  const mapArea = map ? (
    // On the small card a finger scrolls the page, not the map.
    <HomeMap {...map} canDrag={isWide || showTall} topInset={isWide || !status ? 24 : 88} />
  ) : (
    <div className="streets flex h-full flex-col items-center justify-center gap-2 bg-tint px-8 pt-16 text-center text-muted md:pt-0">
      {isLocationOff && (
        <>
          <LocateOff className="h-8 w-8" aria-hidden="true" />
          <p>The map needs your location.</p>
        </>
      )}
    </div>
  );

  if (isWide) {
    return (
      <div className="h-full p-4">
        <div className="h-full overflow-hidden rounded-sheet shadow-raise">{mapArea}</div>
        {sideSlot &&
          createPortal(
            <div className="space-y-4 p-4">
              {status && <StatusHead {...status} />}
              <div key={mode} className={isUrgent ? 'space-y-4' : 'arrive space-y-4'}>
                {children}
              </div>
              {foot && <div className="sticky bottom-4">{foot}</div>}
            </div>,
            sideSlot
          )}
      </div>
    );
  }

  const SizeIcon = showTall ? Minimize2 : Maximize2;
  return (
    <div className="flex h-full flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-5 pt-1">
        <div
          className={cn(
            'relative isolate overflow-hidden rounded-sheet shadow-raise',
            showTall ? 'h-[62dvh]' : isShort ? 'h-[24dvh] min-h-[130px]' : isUrgent ? 'h-[26dvh] min-h-[150px]' : 'h-[34dvh] min-h-[170px]'
          )}
        >
          {mapArea}
          {status && (
            <div className="glass absolute left-2.5 top-2.5 z-10 max-w-[calc(100%-20px)] rounded-control py-2 pl-2 pr-4 shadow-float">
              <StatusHead {...status} compact />
            </div>
          )}
          {map && !isUrgent && (
            <button
              type="button"
              onClick={() => setIsTall(!showTall)}
              aria-label={showTall ? 'Make the map smaller' : 'Make the map larger'}
              className="glass absolute bottom-2.5 left-2.5 z-10 grid h-12 w-12 cursor-pointer place-items-center rounded-full shadow-float transition-transform duration-quick ease-settle active:scale-[0.96]"
            >
              <SizeIcon className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </div>
        <section key={mode} aria-label="What you can do" className={cn('mt-3 space-y-3', !isUrgent && 'arrive')}>
          {children}
        </section>
      </div>
      {foot && (
        <div data-foot className="relative z-20 shrink-0 px-4 pb-2">
          <div className="pointer-events-none absolute inset-x-0 bottom-full h-5 bg-gradient-to-t from-page to-transparent" aria-hidden="true" />
          {foot}
        </div>
      )}
    </div>
  );
};

export default HomeView;
