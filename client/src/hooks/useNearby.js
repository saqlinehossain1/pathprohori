import { useCallback, useEffect, useMemo, useState } from 'react';
import incidentApi from '../api/incidentApi';
import { reverseGeocodeArea } from '../services/geocodingService';
import { metresBetween } from '../utils/format';

export const NEARBY_METRES = 800;
const MOVED_METRES = 300;

const samePlace = (a, b) => a && b && metresBetween(a, b) < MOVED_METRES;

/**
 * Where the person is, what that area is called and which reported dangers are close.
 * locationStatus: 'waiting' | 'on' | 'off'. dangerStatus: 'loading' | 'ready' | 'failed'.
 * withDangers: false skips loading the reports.
 * There is no fallback position: a guessed one would hide real dangers or show the wrong ones.
 */
export const useNearby = ({ withDangers = true } = {}) => {
  const [position, setPosition] = useState(null);
  const [locationStatus, setLocationStatus] = useState('waiting');
  const [attempt, setAttempt] = useState(0);
  const [anchor, setAnchor] = useState(null);
  const [area, setArea] = useState('');
  const [incidents, setIncidents] = useState([]);
  const [dangerStatus, setDangerStatus] = useState('loading');

  useEffect(() => {
    if (!('geolocation' in navigator)) {
      setLocationStatus('off');
      return undefined;
    }
    const watchId = navigator.geolocation.watchPosition(
      ({ coords }) => {
        setPosition([coords.latitude, coords.longitude]);
        setLocationStatus('on');
      },
      // One missed fix is normal. Only a refusal, or never having had a fix, counts as off.
      (error) => setLocationStatus((now) => (now === 'on' && error.code !== error.PERMISSION_DENIED ? now : 'off')),
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 10000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, [attempt]);

  const askForLocation = useCallback(() => {
    setLocationStatus('waiting');
    setAttempt((count) => count + 1);
  }, []);

  // The area name needs a new lookup only after real movement.
  useEffect(() => {
    if (position && !samePlace(position, anchor)) setAnchor(position);
  }, [position, anchor]);

  useEffect(() => {
    if (!anchor) return undefined;
    let cancelled = false;
    reverseGeocodeArea(anchor[0], anchor[1])
      .then((name) => !cancelled && setArea(name || ''))
      .catch(() => !cancelled && setArea(''));
    return () => {
      cancelled = true;
    };
  }, [anchor]);

  const loadDangers = useCallback(async () => {
    setDangerStatus('loading');
    try {
      const data = await incidentApi.getAllIncidents();
      setIncidents(Array.isArray(data) ? data : []);
      setDangerStatus('ready');
    } catch (error) {
      console.error('Could not load dangers for Home:', error);
      setDangerStatus('failed');
    }
  }, []);

  useEffect(() => {
    if (withDangers) loadDangers();
  }, [withDangers, loadDangers]);

  const dangers = useMemo(() => {
    if (!position) return [];
    return incidents
      .filter(({ location, expiresAt }) => location?.coordinates?.length === 2 && !(new Date(expiresAt) < new Date()))
      .map((incident) => {
        const [lng, lat] = incident.location.coordinates;
        return { ...incident, at: [lat, lng], metres: metresBetween(position, [lat, lng]) };
      })
      .filter(({ metres }) => metres <= NEARBY_METRES)
      .sort((a, b) => a.metres - b.metres);
  }, [incidents, position]);

  return { position, area, locationStatus, askForLocation, dangers, dangerStatus, loadDangers };
};

export default useNearby;
