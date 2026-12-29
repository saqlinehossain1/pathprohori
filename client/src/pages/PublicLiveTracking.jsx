import React, { Suspense, lazy, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { BatteryLow, LocateOff, WifiOff } from 'lucide-react';
import ErrorState from '../components/common/ErrorState';
import { Face } from '../components/home/HomeParts';
import { BIG_TITLE, CARD, Calls, RideDetails, RideEnded, TrackingHeader, TrackingSkeleton } from '../components/tracking/TrackingParts';
import { describeRide, firstName, lowBattery } from '../components/tracking/rideWords';
import { usePlaceName } from '../hooks/usePlaceName';
import { usePublicRide } from '../hooks/usePublicRide';
import { cn } from '../utils/cn';
import { tabTitle } from '../utils/tabTitle';

const NoMap = () => <p className="grid h-full place-content-center px-8 text-center text-muted">The map could not load. The place is still right above.</p>;
// The answer must not wait for the map, and a map that fails must not take the page with it.
const RideMap = lazy(() => import('../components/tracking/RideMap').catch(() => ({ default: NoMap })));

const LOOKS = {
  calm: { ground: 'surface-deep', quiet: 'text-deep-muted' },
  warning: { ground: 'bg-hazard text-hazard-on', quiet: '' },
  alarm: { ground: 'bg-sos text-sos-on', quiet: '' },
};

const useNow = () => {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 10000);
    return () => clearInterval(timer);
  }, []);
  // A new location can be newer than the last tick.
  return Math.max(now, Date.now());
};

const Note = ({ icon: Icon, children }) => (
  <p className="flex items-center justify-center gap-2 pt-3 text-small font-semibold">
    <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
    {children}
  </p>
);

const OpenRide = ({ ride, wasAlarm, isCutOff }) => {
  const now = useNow();
  const { look, title, detail, first, isQuiet, seen } = describeRide({ ride, wasAlarm, isCutOff, now });
  const { ground, quiet } = LOOKS[look];
  const { commuter, trip } = ride;
  const at = ride.trail.at(-1);
  const place = usePlaceName(at);
  const battery = lowBattery(ride, isQuiet);
  const isOld = isQuiet || isCutOff;
  const isAlarm = look === 'alarm';

  useEffect(() => {
    document.title = tabTitle(title);
  }, [title]);

  return (
    <div className={cn('space-y-3', look === 'calm' && 'arrive')}>
      <section className={cn('streets flex flex-col items-center overflow-hidden rounded-sheet p-5 text-center shadow-float', ground)}>
        <Face name={commuter.name} photo={commuter.avatarUrl} className="h-24 w-24 border-4 text-alert" />
        <h1 className={cn('w-full break-words pt-3', BIG_TITLE)}>{title}</h1>
        <p className={cn('text-pretty pt-1', quiet)}>{detail}</p>
        {isCutOff && title !== 'No connection' && <Note icon={WifiOff}>No connection. This page keeps trying.</Note>}
        {battery !== null && <Note icon={BatteryLow}>Battery {battery}%. Their phone may switch off soon.</Note>}
        <div className="w-full pt-5">
          <Calls look={look} first={first} phone={commuter.phone} />
        </div>
      </section>
      {/* Read out when the situation changes, not every minute. */}
      <p role="status" className="sr-only">{isQuiet && look === 'warning' ? `No recent news from ${first}` : title}</p>

      <section className={cn(CARD, 'overflow-hidden')}>
        {at ? (
          <>
            <div className="px-5 pb-3 pt-4">
              <h2 className="line-clamp-2 break-words text-lead font-bold">
                {place ? `${isOld ? 'Last near' : 'Near'} ${place}` : isOld ? 'The last place we know' : 'Where they are now'}
              </h2>
              <p className="line-clamp-2 break-words text-small text-muted">{seen || `On the way to ${trip.destination}`}</p>
            </div>
            <div className="h-[230px] bg-tint">
              <Suspense fallback={null}>
                <RideMap ride={ride} look={look} isOld={isOld} />
              </Suspense>
            </div>
          </>
        ) : (
          <div className="streets grid min-h-[200px] place-content-center justify-items-center gap-2 bg-tint px-8 py-6 text-center">
            <LocateOff className="h-8 w-8 text-primary" aria-hidden="true" />
            <h2 className="font-bold">No location yet</h2>
            <p className="text-small text-muted">The map shows up here when their phone sends one.</p>
          </div>
        )}
      </section>

      <RideDetails ride={ride} place={place} placeLabel={seen || 'Now near'} isAlarm={isAlarm} />
      <p className="px-4 pt-1 text-center text-small text-muted">This page works until they arrive.</p>
    </div>
  );
};

/** What someone without an account sees behind a shared link: is this person okay, where are they, and whom to call. */
export const PublicLiveTracking = () => {
  const { token } = useParams();
  const { status, ride, ended, wasAlarm, isCutOff, retry } = usePublicRide(token);
  const isOpen = status === 'open';

  useEffect(() => {
    if (!isOpen) document.title = tabTitle();
  }, [isOpen]);

  return (
    <div className="page-light flex min-h-[100dvh] flex-col font-sans text-ink">
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col pt-[env(safe-area-inset-top)]">
        <TrackingHeader canShare={isOpen} />
        <main className="flex flex-1 flex-col px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-1">
          {status === 'loading' && <TrackingSkeleton />}
          {isOpen && <OpenRide ride={ride} wasAlarm={wasAlarm} isCutOff={isCutOff} />}
          {status === 'failed' && (
            <div className="grid flex-1 place-content-center text-center">
              <h1 className="sr-only">Shared ride</h1>
              <ErrorState title="Could not load their ride" message="Check your connection and try again. This does not say that anything is wrong." onRetry={retry} />
              <a href="tel:999" className="inline-flex min-h-touch items-center justify-center font-bold text-danger underline">
                In danger? Call 999
              </a>
            </div>
          )}
          {['arrived', 'expired', 'closed', 'wrong'].includes(status) && (
            <RideEnded status={status} ended={ended} first={ride && firstName(ride.commuter.name)} phone={ride?.commuter.phone} />
          )}
        </main>
      </div>
    </div>
  );
};

export default PublicLiveTracking;
