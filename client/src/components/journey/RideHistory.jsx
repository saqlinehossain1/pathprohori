import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, ChevronRight, History } from 'lucide-react';
import tripApi from '../../api/tripApi';
import { formatClock, formatDay } from '../../utils/format';
import Button from '../common/Button';
import EmptyState from '../common/EmptyState';
import ErrorState from '../common/ErrorState';
import Modal from '../common/Modal';
import Skeleton from '../common/Skeleton';
import RideDetails from './RideDetails';
import { VehicleArt } from './vehicles';

const HOUR = 60 * 60 * 1000;

const deletedIn = (expiresAt) => {
  if (!expiresAt) return 'Deleted after 48 hours';
  const hours = Math.round((new Date(expiresAt) - Date.now()) / HOUR);
  return hours < 1 ? 'Deleted within the hour' : `Deleted in ${hours} h`;
};

/** Finished rides from the last 48 hours. */
export const RideHistory = ({ isOpen, onClose }) => {
  const [status, setStatus] = useState('loading');
  const [rides, setRides] = useState([]);
  const [chosen, setChosen] = useState(null);

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      const found = await tripApi.getTripHistory();
      setRides(Array.isArray(found) ? found : []);
      setStatus('ready');
    } catch (error) {
      console.error('Could not load past rides:', error);
      setStatus('failed');
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setChosen(null);
    load();
  }, [isOpen, load]);

  let body;
  if (chosen) {
    body = (
      <>
        <Button variant="ghost" size="sm" type="button" className="-ml-4 mb-2" onClick={() => setChosen(null)}>
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          All past rides
        </Button>
        <RideDetails trip={chosen} />
        <p className="mt-3 text-small text-muted">{deletedIn(chosen.expiresAt)}</p>
      </>
    );
  } else if (status === 'loading') {
    body = (
      <div role="status" className="space-y-3">
        <span className="sr-only">Loading past rides</span>
        {[0, 1, 2].map((row) => <Skeleton key={row} className="h-[72px]" />)}
      </div>
    );
  } else if (status === 'failed') {
    body = <ErrorState title="Could not load past rides" message="Check your connection." onRetry={load} />;
  } else if (!rides.length) {
    body = <EmptyState icon={History} title="No past rides" message="A finished ride stays here for 48 hours, then it is deleted." />;
  } else {
    body = (
      <ul className="-mx-2 divide-y divide-line">
        {rides.map((ride) => (
          <li key={ride._id}>
            <button type="button" onClick={() => setChosen(ride)} className="flex min-h-[76px] w-full cursor-pointer items-center gap-3 rounded-control px-2 py-2 text-left active:bg-tint">
              <VehicleArt value={ride.vehicleType} className="h-8 w-12 shrink-0 text-primary" />
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 break-words font-bold">{ride.destination || 'Destination not given'}</span>
                <span className="block text-small text-muted">Arrived {formatDay(ride.completedAt || ride.createdAt)} at {formatClock(ride.completedAt || ride.createdAt)}</span>
                <span className="block text-small text-muted">{deletedIn(ride.expiresAt)}</span>
              </span>
              <ChevronRight className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Past rides">
      {body}
    </Modal>
  );
};

export default RideHistory;
