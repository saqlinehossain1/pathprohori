import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import tripApi from '../api/tripApi';
import { useBatteryEmergency } from '../hooks/useBatteryEmergency';
import { useSafetyCheck } from '../hooks/useSafetyCheck';
import { flushOfflineQueue } from '../services/offlineQueueService';
import { enqueueLocationPoint } from '../utils/offlineLocationQueueDb';
import { AuthContext } from './AuthContext';
import { SocketContext } from './SocketContext';

const RideTrackingContext = createContext(null);

const NORMAL_INTERVAL = 30000;
const URGENT_INTERVAL = 15000;
const RETRY_LOAD_INTERVAL = 30000;
// The server's answers for a ride that is over, gone or not ours.
const RIDE_ENDED = [400, 403, 404];

const getBatteryLevel = async () => {
  try {
    const battery = await navigator.getBattery();
    return Math.round(battery.level * 100);
  } catch {
    return undefined;
  }
};

const getTrackingMode = (trip) => {
  if (trip?.status === 'EMERGENCY' || trip?.status === 'DURESS') return 'EMERGENCY';
  return trip?.safetyStatus === 'UNSAFE' ? 'UNSAFE' : 'NORMAL';
};

/**
 * Follows a running ride on every page: sends the location, keeps points while offline, watches the battery and
 * listens for the server's safety check. After two minutes without a signal the server warns the guardians, and an
 * unanswered safety check becomes an SOS, so none of this may depend on which page is open.
 */
export const RideTrackingProvider = ({ children }) => {
  const { user } = useContext(AuthContext);
  const { activeTrip, setActiveTrip, setSignalLossAlert } = useContext(SocketContext);
  const userId = user?._id;
  const trip = userId ? activeTrip : null;
  const tripId = trip?._id;
  const trackingMode = getTrackingMode(trip);

  const [position, setPosition] = useState(null);
  const positionRef = useRef(null);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const failedRef = useRef(false);

  // A page may open without ever asking about the ride (a reload on Profile), so ask here.
  useEffect(() => {
    if (!userId) {
      setActiveTrip(null);
      return undefined;
    }
    let done = false;
    const load = async () => {
      if (done) return;
      try {
        const current = await tripApi.getActiveTrip();
        if (done) return;
        done = true;
        // A ride started while this was loading is newer.
        setActiveTrip((prev) => prev || current);
      } catch (error) {
        console.warn('Could not check for a running ride, trying again:', error.message);
      }
    };
    load();
    const retry = setInterval(load, RETRY_LOAD_INTERVAL);
    return () => {
      done = true;
      clearInterval(retry);
    };
  }, [userId, setActiveTrip]);

  useEffect(() => {
    positionRef.current = null;
    setPosition(null);
    failedRef.current = false;
    if (!tripId || !navigator.geolocation) return undefined;
    const watchId = navigator.geolocation.watchPosition(
      ({ coords }) => {
        const next = { lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy };
        positionRef.current = next;
        setPosition(next);
      },
      (error) => console.warn('Ride location error:', error.message),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 10000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, [tripId]);

  useBatteryEmergency(trip, positionRef, user);
  const safetyCheck = useSafetyCheck(trip);

  const send = useCallback(async () => {
    if (!tripId) return false;
    // Only a real GPS fix is ever sent: guardians see these points as the live position.
    const coords = positionRef.current;
    const keepForLater = () =>
      coords &&
      enqueueLocationPoint({ lat: coords.lat, lng: coords.lng, timestamp: new Date().toISOString(), tripId, trackingMode });

    if (!navigator.onLine) {
      await keepForLater();
      return false;
    }
    try {
      await tripApi.sendHeartbeat(tripId, {
        ...(coords && { latitude: coords.lat, longitude: coords.lng }),
        batteryLevel: await getBatteryLevel(),
        trackingMode,
      });
      setIsOffline(false);
      // The server marks the ride active again when a signal arrives, but does not tell this phone.
      setSignalLossAlert((alert) => (String(alert?.tripId) === String(tripId) ? null : alert));
      setActiveTrip((prev) => (prev?._id === tripId && prev.status === 'SIGNAL_LOST' ? { ...prev, status: 'ACTIVE' } : prev));
      if (failedRef.current) {
        failedRef.current = false;
        flushOfflineQueue();
      }
      return true;
    } catch (error) {
      if (RIDE_ENDED.includes(error.response?.status)) {
        const current = await tripApi.getActiveTrip().catch(() => undefined);
        if (current !== undefined) setActiveTrip((prev) => (prev?._id === tripId ? current : prev));
        return false;
      }
      // The browser can say "online" on a dead network. Keep the point, and try again on the next turn.
      console.warn('Ride location was not sent:', error.message);
      failedRef.current = true;
      setIsOffline(true);
      await keepForLater();
      return false;
    }
  }, [tripId, trackingMode, setActiveTrip, setSignalLossAlert]);

  // Sends at once when the ride starts, when the first fix arrives and when the mode changes, then on a timer.
  const hasPosition = Boolean(position);
  useEffect(() => {
    if (!tripId) return undefined;
    send();
    const timer = setInterval(send, trackingMode === 'NORMAL' ? NORMAL_INTERVAL : URGENT_INTERVAL);
    return () => clearInterval(timer);
  }, [tripId, trackingMode, hasPosition, send]);

  // Phones slow or stop timers in the background, so catch up when the person or the network comes back.
  useEffect(() => {
    const goOffline = () => setIsOffline(true);
    const goOnline = () => {
      setIsOffline(false);
      send();
    };
    const comeBack = () => document.visibilityState === 'visible' && send();
    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);
    document.addEventListener('visibilitychange', comeBack);
    return () => {
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
      document.removeEventListener('visibilitychange', comeBack);
    };
  }, [send]);

  const value = useMemo(() => ({ position, isOffline, send, safetyCheck }), [
    position,
    isOffline,
    send,
    safetyCheck.pendingCheck,
    safetyCheck.responding,
    safetyCheck.respondSafe,
  ]);

  return <RideTrackingContext.Provider value={value}>{children}</RideTrackingContext.Provider>;
};

export const useRideTracking = () => useContext(RideTrackingContext);
