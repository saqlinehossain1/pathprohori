import { useCallback, useEffect, useRef, useState } from 'react';
import tripApi from '../api/tripApi';
import { socket } from '../services/socket';

const REFRESH_MS = 60 * 1000;
const RETRY_MS = 15 * 1000;
const isPoint = (coords) => Number.isFinite(coords?.lat) && Number.isFinite(coords?.lng);

/** Turns the server's answer into what the page needs. All times are moved to this phone's clock, which may be wrong. */
const readRide = ({ trip, commuter, breadcrumbs = [], serverTime }) => {
  const clockGap = serverTime ? Date.now() - new Date(serverTime).getTime() : 0;
  const here = (time) => (time ? new Date(time).getTime() + clockGap : null);
  const points = breadcrumbs.filter(isPoint);
  const last = points.at(-1);
  const seenAt = here(last?.recordedAt);
  return {
    trip,
    commuter,
    trail: points.map(({ lat, lng }) => [lat, lng]),
    seenAt,
    newsAt: Math.max(seenAt || 0, here(trip.lastHeartbeatAt) || 0),
    battery: Number.isFinite(last?.batteryLevel) ? last.batteryLevel : null,
    mode: trip.trackingMode,
  };
};

/**
 * The ride behind a shared link, kept up to date.
 * status: 'loading' | 'open' | 'arrived' | 'expired' | 'closed' | 'wrong' | 'failed'
 * isCutOff: this phone cannot reach the server, so old news says nothing about the traveller's phone.
 * wasAlarm: an alarm that ran while this page was open has been turned off.
 */
export const usePublicRide = (token) => {
  const [view, setView] = useState({ status: 'loading' });
  const [isCutOff, setIsCutOff] = useState(false);
  const lastRequest = useRef(0);

  const load = useCallback(async () => {
    lastRequest.current += 1;
    const request = lastRequest.current;
    const show = (next, isCut = false) => {
      if (request !== lastRequest.current) return;
      setView(next);
      setIsCutOff(isCut);
    };
    try {
      const answer = await tripApi.getPublicTracking(token);
      if (!answer.valid) {
        const status = { TRIP_COMPLETED: 'arrived', EXPIRED: 'expired' }[answer.reason] || 'closed';
        show((old) => ({ status, ride: old.ride, ended: answer.trip }));
        return;
      }
      const ride = readRide(answer);
      show((old) => ({ status: 'open', ride, wasAlarm: ride.mode !== 'EMERGENCY' && Boolean(old.wasAlarm || old.ride?.mode === 'EMERGENCY') }));
    } catch (error) {
      if (error.response?.status === 404) show((old) => ({ status: 'wrong', ride: old.ride }));
      else show((old) => (old.status === 'loading' ? { status: 'failed' } : old), true);
    }
  }, [token]);

  const retry = () => {
    setView({ status: 'loading' });
    load();
  };

  useEffect(() => {
    setView({ status: 'loading' });
    load();
  }, [load]);

  // Live news comes over the socket. Asking again now and then also catches what the socket missed.
  const isWaiting = view.status === 'open' || view.status === 'failed';
  useEffect(() => {
    if (!isWaiting) return undefined;
    const refresh = () => document.visibilityState === 'visible' && load();
    const timer = setInterval(refresh, isCutOff ? RETRY_MS : REFRESH_MS);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('online', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('online', refresh);
    };
  }, [isWaiting, isCutOff, load]);

  const tripId = view.status === 'open' ? view.ride.trip._id : null;
  const mode = view.ride?.mode;
  useEffect(() => {
    if (!tripId) return undefined;
    const join = () => socket.emit('JOIN_PUBLIC_TRACKING', token);
    const rejoin = () => {
      join();
      load();
    };
    const onLocation = (news) => {
      if (!isPoint(news.coords)) return;
      setView((old) =>
        old.status !== 'open'
          ? old
          : {
              ...old,
              ride: {
                ...old.ride,
                trail: [...old.ride.trail, [news.coords.lat, news.coords.lng]],
                seenAt: Date.now(),
                newsAt: Date.now(),
                battery: Number.isFinite(news.batteryLevel) ? news.batteryLevel : old.ride.battery,
              },
            }
      );
      if (news.trackingMode && news.trackingMode !== mode) load();
    };
    // A signed-in guardian also hears about other rides here.
    const onChange = (news) => String(news?.tripId) === String(tripId) && load();

    join();
    socket.on('connect', rejoin);
    socket.on('TRACKING_LOCATION_UPDATE', onLocation);
    socket.on('TRIP_STATUS_UPDATED', onChange);
    socket.on('EMERGENCY_RESOLVED', onChange);
    return () => {
      socket.off('connect', rejoin);
      socket.off('TRACKING_LOCATION_UPDATE', onLocation);
      socket.off('TRIP_STATUS_UPDATED', onChange);
      socket.off('EMERGENCY_RESOLVED', onChange);
    };
  }, [tripId, token, mode, load]);

  return { ...view, isCutOff, retry };
};

export default usePublicRide;
