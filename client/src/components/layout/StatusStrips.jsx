import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Navigation, Siren, WifiOff } from 'lucide-react';

const stripClass = 'flex min-h-touch w-full items-center gap-3 px-5 py-2 text-left text-body font-semibold';

/** Lines across the top of a page. Each appears only when there is something to say. */
export const StatusStrips = ({ isConnected, hasRide, sosFrom, onOpenSos }) => (
  <>
    {sosFrom && (
      <button type="button" onClick={onOpenSos} className={`${stripClass} cursor-pointer bg-sos text-sos-on`}>
        <Siren className="h-[22px] w-[22px] shrink-0" aria-hidden="true" />
        <span className="min-w-0 flex-1 break-words">{sosFrom} needs help</span>
        <ChevronRight className="h-5 w-5 shrink-0" aria-hidden="true" />
      </button>
    )}
    {!isConnected && (
      <p role="status" className={`${stripClass} bg-hazard text-hazard-on`}>
        <WifiOff className="h-[22px] w-[22px] shrink-0" aria-hidden="true" />
        No live connection. Trying again.
      </p>
    )}
    {/* hasRide is false on Home and Ride, which already show the ride. */}
    {hasRide && (
      <Link to="/log-journey" className={`${stripClass} bg-tint text-primary`}>
        <Navigation className="h-[22px] w-[22px] shrink-0" aria-hidden="true" />
        <span className="flex-1">Ride in progress</span>
        <ChevronRight className="h-5 w-5 shrink-0" aria-hidden="true" />
      </Link>
    )}
  </>
);

export default StatusStrips;
