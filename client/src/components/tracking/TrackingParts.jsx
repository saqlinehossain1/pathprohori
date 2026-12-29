import React from 'react';
import { CarFront, Check, Clock, Flag, Link2Off, MapPin, Navigation, Phone, Share2, Siren, StickyNote, UserRound } from 'lucide-react';
import { useToast } from '../../context/FeedbackContext';
import { cn } from '../../utils/cn';
import { formatClock } from '../../utils/format';
import Logo from '../common/Logo';
import Skeleton from '../common/Skeleton';

const PRESS = 'cursor-pointer transition-transform duration-quick ease-settle active:scale-[0.96]';
const ACTION = cn('flex min-h-control min-w-0 items-center justify-center gap-2 rounded-control px-3 text-center font-bold', PRESS);
export const CARD = 'rounded-sheet bg-surface shadow-raise';
export const BIG_TITLE = 'text-[1.75rem] font-extrabold leading-[1.25] tracking-[-0.02em]';

export const TrackingHeader = ({ canShare }) => {
  const toast = useToast();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast('Link copied');
    } catch {
      toast('Could not copy. Copy the address at the top of your browser.', 'error');
    }
  };
  return (
    <header className="flex min-h-[60px] shrink-0 items-center justify-between px-4 py-2">
      <Logo />
      {canShare && (
        <button type="button" onClick={copy} aria-label="Copy this link" className={cn('grid h-11 w-11 place-items-center rounded-full bg-surface shadow-raise', PRESS)}>
          <Share2 className="h-5 w-5" aria-hidden="true" />
        </button>
      )}
    </header>
  );
};

const CallPerson = ({ first, phone, className }) => (
  <a href={`tel:${phone}`} className={cn(ACTION, 'flex-1', className)}>
    <Phone className="h-5 w-5 shrink-0" aria-hidden="true" />
    <span className="truncate">Call {first}</span>
  </a>
);
const Call999 = ({ className }) => (
  <a href="tel:999" className={cn(ACTION, className)}>
    <Siren className="h-5 w-5 shrink-0" aria-hidden="true" />
    Call 999
  </a>
);

/** The person first, but in an alarm the police first. The same words for every alarm: a ringing phone can put someone at risk. */
export const Calls = ({ look, first, phone }) => {
  if (look === 'alarm') {
    return (
      <div className="space-y-3">
        <Call999 className="bg-white text-sos" />
        {phone && <CallPerson first={first} phone={phone} className="border-2 border-white" />}
        <p className="text-small">{phone ? 'A call may be heard by someone near them.' : `There is no phone number for ${first} here.`}</p>
      </div>
    );
  }
  const isCalm = look === 'calm';
  return (
    <>
      <div className="flex flex-col gap-3 min-[350px]:flex-row">
        {phone && <CallPerson first={first} phone={phone} className={isCalm ? 'bg-white text-deep' : 'bg-primary text-primary-on'} />}
        <Call999 className={cn('bg-sos text-sos-on', phone ? 'shrink-0 px-4' : 'flex-1', isCalm && 'border-2 border-white')} />
      </div>
      {!phone && <p className="pt-2 text-small">There is no phone number for {first} here.</p>}
    </>
  );
};

const Row = ({ icon: Icon, label, children }) =>
  children ? (
    <div className="flex gap-3 py-3">
      <Icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
      <div className="min-w-0">
        <dt className="text-small text-muted">{label}</dt>
        <dd className="break-words font-semibold">{children}</dd>
      </div>
    </div>
  ) : null;

export const RideDetails = ({ ride, place, placeLabel, isAlarm }) => {
  const { trip } = ride;
  const at = ride.trail.at(-1);
  return (
    <section className={cn(CARD, 'p-5 pb-4')}>
      <h2 className="text-lead font-bold">{isAlarm ? 'Tell 999 this' : 'Their ride'}</h2>
      <dl className="divide-y divide-line">
        {isAlarm && <Row icon={MapPin} label={placeLabel}>{at && (place || at.map((value) => value.toFixed(5)).join(', '))}</Row>}
        <Row icon={CarFront} label="Vehicle">{[trip.vehicleType, trip.vehicleColor].filter(Boolean).join(', ')}</Row>
        <Row icon={Flag} label="Number plate">{trip.numberPlate}</Row>
        <Row icon={UserRound} label="Driver">{trip.driverDescription}</Row>
        <Row icon={StickyNote} label="Their note">{trip.journeyNotes}</Row>
        <Row icon={Navigation} label={`From ${trip.startingLocation}, ${formatClock(trip.createdAt)}`}>{trip.destination && `To ${trip.destination}`}</Row>
      </dl>
      {trip.photoUrl && (
        <a href={trip.photoUrl} target="_blank" rel="noreferrer" aria-label="Open the photo of the vehicle" className="mb-3 block">
          <img src={trip.photoUrl} alt="" loading="lazy" className="aspect-[4/3] w-full rounded-control bg-tint object-cover outline outline-1 -outline-offset-1 outline-black/10" />
        </a>
      )}
      {at && (
        <a href={`https://www.google.com/maps/search/?api=1&query=${at.join(',')}`} target="_blank" rel="noreferrer" className={cn(ACTION, 'bg-tint text-primary')}>
          <Navigation className="h-5 w-5 shrink-0" aria-hidden="true" />
          Open in Maps
        </a>
      )}
    </section>
  );
};

const NOT_ARRIVED = 'This does not say that they arrived. Call them to be sure.';
const ENDS = {
  arrived: {
    icon: Check,
    title: (first) => (first ? `${first} arrived` : 'They arrived'),
    detail: ({ destination, completedAt } = {}) =>
      `They ended their ride${destination ? ` to ${destination}` : ''}${completedAt ? ` at ${formatClock(completedAt)}` : ''}. Their location is not shared any more.`,
  },
  expired: { icon: Clock, title: () => 'This link has ended', detail: () => `Nothing was heard from the phone for 4 hours. ${NOT_ARRIVED}` },
  closed: { icon: Clock, title: () => 'This link was closed', detail: () => NOT_ARRIVED },
  wrong: { icon: Link2Off, title: () => 'This link does not work', detail: () => 'It may be old or cut short. Open the whole link from the message again, or ask them for a new one.' },
};

/** Nothing is shared any more. The server then sends no name and no number, so those are known only if the page was open before. */
export const RideEnded = ({ status, ended, first, phone }) => {
  const { icon: Icon, title, detail } = ENDS[status];
  return (
    <>
      <section className="surface-deep streets flex flex-1 flex-col items-center justify-center overflow-hidden rounded-sheet p-6 text-center shadow-float">
        <span className="grid h-28 w-28 shrink-0 place-items-center rounded-full bg-white text-deep shadow-[0_0_0_14px_rgb(255_255_255/0.14)]">
          <Icon className="h-12 w-12" strokeWidth={2.4} aria-hidden="true" />
        </span>
        <h1 className={cn('w-full break-words pt-9', BIG_TITLE)}>{title(first)}</h1>
        <p className="max-w-[32ch] break-words pt-2 text-deep-muted">{detail(ended)}</p>
        {status !== 'arrived' && phone && (
          <div className="flex w-full pt-6">
            <CallPerson first={first} phone={phone} className="bg-white text-deep" />
          </div>
        )}
      </section>
      {status !== 'arrived' && (
        <p className="pt-3 text-center">
          Worried about them?{' '}
          <a href="tel:999" className="inline-flex min-h-touch items-center font-bold text-danger underline">
            Call 999
          </a>
        </p>
      )}
    </>
  );
};

export const TrackingSkeleton = () => (
  <div role="status" aria-label="Loading their ride" className="space-y-3">
    <Skeleton className="h-[290px] !rounded-sheet" />
    <Skeleton className="h-[320px] !rounded-sheet" />
  </div>
);
