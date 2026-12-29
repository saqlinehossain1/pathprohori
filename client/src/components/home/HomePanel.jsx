import React from 'react';
import { AlertTriangle, ArrowRight, Car, Clock, Phone, Siren, UserPlus } from 'lucide-react';
import { useGuardians } from '../../context/GuardianContext';
import { cn } from '../../utils/cn';
import { formatAgo, formatClock, formatDay, formatDistance, formatMinutes, joinNames } from '../../utils/format';
import Button from '../common/Button';
import PanicButton from '../journey/PanicButton';
import RideCard, { heroClass } from '../journey/RideCard';
import { VehicleArt } from '../journey/vehicles';
import CallButton from './CallButton';
import { describeAlert, getArrivalTime, isWarning } from './homeStatus';
import { Face, InfoTile, LoadingRows, Row, RowList, TileGrid } from './HomeParts';

const DANGERS_SHOWN = 3;
const ALERTS_SHOWN = 5;

const dangerDetail = ({ metres, createdAt, upvotes = [], isVerified }, now) => {
  const confirmed = upvotes.length ? `confirmed by ${upvotes.length}` : isVerified ? 'confirmed' : 'not confirmed yet';
  return `${formatDistance(metres)} away, ${formatAgo(createdAt, now)}, ${confirmed}`;
};

const DangerRow = ({ danger, now, go }) => (
  <Row
    icon={AlertTriangle}
    tone="hazard"
    title={danger.title}
    detail={dangerDetail(danger, now)}
    onOpen={() => go(`/incident/${danger._id}`)}
  />
);

const nameOf = (guardian) => guardian.name || guardian.email || 'Guardian';

const DangerTile = ({ danger, go }) => (
  <InfoTile
    icon={AlertTriangle}
    look="hazard"
    title={danger.title}
    detail={`${formatDistance(danger.metres)} away`}
    onOpen={() => go(`/incident/${danger._id}`)}
  />
);

/** Each guardian with a call button of their own. A call works without the app's connection. Tapping the name opens Profile. */
const GuardianTile = ({ guardians, go }) => {
  const waiting = useGuardians().sent.filter(({ status }) => status === 'waiting');
  return guardians.length ? (
    <ul className="divide-y divide-logo-wine/15 rounded-sheet bg-logo-petal px-4 py-1.5 shadow-raise">
      {guardians.map((guardian, index) => (
        <li key={guardian._id || index} className="flex min-h-[68px] items-center gap-3 py-2">
          <button type="button" onClick={() => go('/profile')} className="flex min-h-touch min-w-0 flex-1 cursor-pointer items-center gap-3 text-left">
            <Face name={nameOf(guardian)} photo={guardian.avatarUrl} className="h-11 w-11" />
            <span className="min-w-0 flex-1">
              <span className="line-clamp-2 break-words font-bold">{nameOf(guardian)}</span>
              <span className="block text-small text-muted">{guardian.phone ? 'Gets your SOS' : 'No phone number saved'}</span>
            </span>
          </button>
          {guardian.phone && (
            <a
              href={`tel:${guardian.phone}`}
              aria-label={`Call ${nameOf(guardian)}`}
              className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-logo-wine text-logo-petal shadow-raise transition-transform duration-quick ease-settle active:scale-[0.96]"
            >
              <Phone className="h-[22px] w-[22px]" aria-hidden="true" />
            </a>
          )}
        </li>
      ))}
    </ul>
  ) : (
    <TileGrid>
      {waiting.length ? (
        <InfoTile icon={Clock} look="petal" title={`Waiting for ${joinNames(waiting.map(nameOf))}`} detail="No one you know gets your SOS before they say yes" onOpen={() => go('/profile')} />
      ) : (
        <InfoTile icon={UserPlus} look="petal" title="Add a guardian" detail="No one you know gets your SOS yet" onOpen={() => go('/profile?open=add')} />
      )}
    </TileGrid>
  );
};

const vehicleName = (trip) => [trip.vehicleType || 'Vehicle not given', trip.numberPlate].filter(Boolean).join(', ');

const VehicleTile = ({ trip, go }) => (
  <InfoTile
    top={<VehicleArt value={trip.vehicleType} className="h-10 text-primary" />}
    title={trip.numberPlate || trip.vehicleType || 'Vehicle not given'}
    detail={(trip.numberPlate && trip.vehicleType) || 'Ride details'}
    onOpen={() => go('/log-journey')}
  />
);

const VehicleRow = ({ trip, go }) => (
  <Row
    icon={Car}
    title={vehicleName(trip)}
    detail={`Started at ${formatClock(trip.createdAt)}, due at ${formatClock(getArrivalTime(trip))}`}
    onOpen={() => go('/log-journey')}
  />
);

const Calls = ({ guardians, urgent }) => {
  const reachable = guardians.find((guardian) => guardian.phone);
  return (
    <>
      {urgent && <CallButton name="999" phone="999" look="sos" />}
      {reachable && <CallButton name={reachable.name || 'your guardian'} phone={reachable.phone} />}
    </>
  );
};

/** The one thing most people open the app for. */
const WhereTo = ({ go }) => (
  <button
    type="button"
    onClick={() => go('/log-journey')}
    className={cn(heroClass, 'group flex min-h-[132px] cursor-pointer items-end gap-3 transition-transform duration-quick ease-settle active:scale-[0.98]')}
  >
    <span className="min-w-0 flex-1">
      <span className="block text-balance text-[1.625rem] font-extrabold leading-[1.2] tracking-[-0.02em]">Where are you going?</span>
      <span className="mt-1 block text-small text-deep-muted">Set a place and start your ride</span>
    </span>
    <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-logo-petal text-logo-wine shadow-float transition-transform duration-quick ease-settle group-hover:translate-x-1 group-active:translate-x-1">
      <ArrowRight className="h-6 w-6" aria-hidden="true" />
    </span>
  </button>
);

const Idle = ({ nearby, recentPlaces, guardians, now, go }) => (
  <>
    {nearby.locationStatus === 'off' && (
      <Button variant="secondary" className="w-full" onClick={nearby.askForLocation}>
        Turn on location
      </Button>
    )}
    {nearby.locationStatus !== 'off' && nearby.dangerStatus === 'failed' && (
      <Button variant="secondary" className="w-full" onClick={nearby.loadDangers}>
        Try again
      </Button>
    )}
    <WhereTo go={go} />
    {recentPlaces.length > 0 && (
      <TileGrid>
        {recentPlaces.map(({ destination, destinationCoords, minutes, completedAt }) => (
          <InfoTile
            key={destination}
            icon={Clock}
            title={destination}
            detail={`Took about ${formatMinutes(minutes)} ${formatDay(completedAt, now)}`}
            onOpen={() => go('/log-journey', { state: { destination, destinationCoords, minutes } })}
          />
        ))}
      </TileGrid>
    )}
    <GuardianTile guardians={guardians} go={go} />
    {nearby.dangers[0] && (
      <TileGrid>
        <DangerTile danger={nearby.dangers[0]} go={go} />
      </TileGrid>
    )}
    {nearby.dangers.length > 1 && (
      <RowList title="Also near you">
        {nearby.dangers.slice(1, DANGERS_SHOWN).map((danger) => (
          <DangerRow key={danger._id} danger={danger} now={now} go={go} />
        ))}
      </RowList>
    )}
  </>
);

const rideNote = ({ isLost, nearby, battery, guardians }) => {
  if (isLost) return 'We keep trying to send your location. A phone call may still work.';
  if (nearby.locationStatus === 'off') return 'Turn on location so the people you trust can follow this ride.';
  if (battery !== null && guardians.length) {
    return `At 5% ${joinNames(guardians.map(nameOf))} ${guardians.length === 1 ? 'gets' : 'get'} a last alert with your location.`;
  }
  return 'Your location is sent while Path Prohori is open on your screen.';
};

const Ride = ({ trip, isLost, nearby, battery, guardians, now, go, onArrived }) => (
  <>
    <RideCard trip={trip} now={now} onArrived={onArrived} />
    <p className="text-pretty px-1 text-small text-muted">{rideNote({ isLost, nearby, battery, guardians })}</p>
    {!isLost && nearby.locationStatus === 'off' && (
      <Button variant="secondary" className="w-full" onClick={nearby.askForLocation}>
        Turn on location
      </Button>
    )}
    {isLost && <Calls guardians={guardians} />}
    <GuardianTile guardians={guardians} go={go} />
    <TileGrid>
      <VehicleTile trip={trip} go={go} />
      {!isLost && nearby.dangers[0] && <DangerTile danger={nearby.dangers[0]} go={go} />}
    </TileGrid>
  </>
);

const Urgent = ({ mode, trip, guardians, go, onTurnOffSos, onArrived }) => (
  <>
    <p className="text-pretty">
      {mode === 'sos'
        ? 'Turn it off with your PIN when it is over.'
        : guardians.length
          ? 'Your guardians can see this in the app. Press “I\'m safe” when it is over.'
          : 'You have no guardians yet. Call 999 if you are in danger.'}
    </p>
    <div className="space-y-2">
      {mode === 'unsafe' && trip && <PanicButton className="min-h-urgent w-full text-lead" />}
      <Calls guardians={guardians} urgent />
      {mode === 'sos' ? (
        <Button variant="secondary" className="w-full" onClick={onTurnOffSos}>
          Turn off SOS
        </Button>
      ) : (
        trip && (
          <Button variant="secondary" className="w-full" onClick={onArrived}>
            I've arrived
          </Button>
        )
      )}
    </div>
    <RowList>
      {trip && <VehicleRow trip={trip} go={go} />}
      {!guardians.length && (
        <Row icon={UserPlus} title="Add a guardian" detail="No one you know gets your SOS yet" onOpen={() => go('/profile?open=add')} />
      )}
    </RowList>
  </>
);

const Responder = ({ alerts, alertStatus, onReloadAlerts, now, go }) => {
  if (alertStatus === 'loading') return <LoadingRows />;
  if (alertStatus === 'failed') {
    return (
      <Button className="w-full" onClick={onReloadAlerts}>
        Try again
      </Button>
    );
  }
  if (!alerts.length) return <p className="text-muted">New alerts appear here as they come in.</p>;
  return (
    <>
      <Button className="w-full" onClick={() => go('/notifications')}>
        Open alerts
      </Button>
      <RowList>
        {alerts.slice(0, ALERTS_SHOWN).map((alert) => (
          <Row
            key={alert.id}
            icon={isWarning(alert) ? AlertTriangle : Siren}
            tone={isWarning(alert) ? 'hazard' : 'sos'}
            {...describeAlert(alert, now)}
            onOpen={() => go('/notifications')}
          />
        ))}
      </RowList>
    </>
  );
};

const Failed = ({ onRetryTrip, go }) => (
  <div className="space-y-2">
    <Button className="w-full" onClick={onRetryTrip}>
      Try again
    </Button>
    <WhereTo go={go} />
  </div>
);

/** What the person can do now, for each mode in homeStatus.js. */
export const HomePanel = ({ mode, ...props }) => {
  if (mode === 'loading') return <LoadingRows />;
  if (mode === 'failed') return <Failed {...props} />;
  if (mode === 'sos' || mode === 'unsafe') return <Urgent mode={mode} {...props} />;
  if (mode === 'ride' || mode === 'lost') return <Ride isLost={mode === 'lost'} {...props} />;
  if (mode === 'responder') return <Responder {...props} />;
  return <Idle {...props} />;
};

export default HomePanel;
