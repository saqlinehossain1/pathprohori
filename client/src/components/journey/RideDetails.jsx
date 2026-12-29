import React from 'react';
import { formatClock } from '../../utils/format';
import { getArrivalTime } from '../home/homeStatus';
import { VehicleArt } from './vehicles';

/** Everything written down about one ride, running or finished. */
export const RideDetails = ({ trip }) => {
  const facts = [
    ['From', trip.startingLocation],
    ['To', trip.destination],
    ['Started', formatClock(trip.createdAt)],
    trip.completedAt ? ['Arrived', formatClock(trip.completedAt)] : ['Due', formatClock(getArrivalTime(trip))],
    ['Number plate', trip.numberPlate],
    ['Colour', trip.vehicleColor],
    ['About the driver', trip.driverDescription],
  ].filter(([, value]) => value);
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <VehicleArt value={trip.vehicleType} className="h-11 shrink-0 text-primary" />
        <p className="text-lead">{trip.vehicleType || 'Vehicle not given'}</p>
      </div>
      {trip.photoUrl && <img src={trip.photoUrl} alt="The vehicle" className="max-h-64 w-full rounded-control bg-tint object-cover" />}
      <dl className="divide-y divide-line">
        {facts.map(([name, value]) => (
          <div key={name} className="py-2.5">
            <dt className="text-small text-muted">{name}</dt>
            <dd className="break-words font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
};

export default RideDetails;
