import React from 'react';
import { formatClock, formatMinutes } from '../../utils/format';
import { getRideTime } from '../home/homeStatus';
import PanicButton from './PanicButton';
import { VehicleArt } from './vehicles';

/** The blue ground of the most important card on a page. */
export const heroClass = 'surface-deep streets w-full overflow-hidden rounded-sheet p-5 text-left shadow-float';

/** The ride by the clock. The line shows time gone, not how far along the road the person is. */
export const RideCard = ({ trip, now, onArrived }) => {
  const { start, due, minutes, isLate, part } = getRideTime(trip, now);
  return (
    <div className={heroClass}>
      <p className="line-clamp-2 break-words text-deep-muted">
        {trip.destination ? `On the way to ${trip.destination}` : 'On the way'}
      </p>
      <p className="mt-0.5 text-[1.5rem] font-extrabold leading-[1.3] tracking-[-0.02em] tabular-nums min-[360px]:text-alert">{isLate ? `Was due ${formatClock(due)}` : `${minutes < 60 ? 'About ' : ''}${formatMinutes(minutes)} left`}</p>
      <div className="mb-3 mt-6 h-2 rounded-full bg-deep-on/25" aria-hidden="true">
        {/* The inner track is one vehicle shorter, so the vehicle never leaves the line. */}
        <div className="relative mr-14 h-2">
          <div className="absolute inset-y-0 left-0 -right-14 origin-left overflow-hidden rounded-full">
            <div className="h-full rounded-full bg-deep-on" style={{ width: `calc((100% - 56px) * ${part} + 28px)` }} />
          </div>
          <span
            className="absolute -top-4 grid h-10 w-14 place-items-center rounded-full bg-logo-petal text-primary shadow-float"
            style={{ left: `${part * 100}%` }}
          >
            <VehicleArt value={trip.vehicleType} className="h-6" />
          </span>
        </div>
      </div>
      <div className="flex justify-between gap-3 pt-2 text-small tabular-nums">
        <span>Started {formatClock(start)}</span>
        <span className="font-bold">Due {formatClock(due)}</span>
      </div>
      <div className="mt-4 flex gap-3">
        <button
          type="button"
          onClick={onArrived}
          className="min-h-control min-w-0 flex-1 cursor-pointer rounded-control bg-deep-on px-3 font-bold text-deep transition-transform duration-quick ease-settle active:scale-[0.96]"
        >
          I've arrived
        </button>
        {/* The white edge keeps the red clear of the blue. */}
        <PanicButton className="border-2 border-deep-on" />
      </div>
    </div>
  );
};

export default RideCard;
