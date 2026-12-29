import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import incidentApi from '../api/incidentApi';
import { getLevel } from '../components/incidents/dangerKinds';
import { AuthContext } from '../context/AuthContext';
import { metresBetween } from '../utils/format';
import { useNearby } from './useNearby';

const NEAR_METRES = 5000;
// Distances and order change only after this much movement, so the list stays still while it is being read.
const STEP_METRES = 100;
// The server marks a report once this many people have confirmed it.
const CONFIRMED_BY = 10;
const LOCATION_WAIT = 2000;

export const idOf = (value) => String(value?._id || value || '');
const without = (list, id) => (list || []).filter((item) => idOf(item) !== id);

/** The list with this person's answer put in or taken out: the same answer again takes it away, as on the server. */
export const withAnswer = (item, mine, other, userId) => {
  const had = (item[mine] || []).some((voter) => idOf(voter) === userId);
  const rest = without(item[mine], userId);
  return { ...item, [mine]: had ? rest : [...rest, userId], [other]: without(item[other], userId) };
};

/** A report as the pages show it. spot: [lat, lng], or nothing when it is not known; then metres is null. */
export const readIncident = (item, userId, spot) => {
  const [lng, lat] = item.location?.coordinates || [];
  const at = Number.isFinite(lat) && Number.isFinite(lng) ? [lat, lng] : null;
  const up = item.upvotes || [];
  const down = item.downvotes || [];
  const has = (list) => list.some((voter) => idOf(voter) === userId);
  return {
    ...item,
    at,
    level: getLevel(item.severity),
    metres: at && spot ? metresBetween(spot, at) : null,
    yes: up.length,
    no: down.length,
    myVote: has(up) ? 'up' : has(down) ? 'down' : null,
    isConfirmed: Boolean(item.isVerified) || up.length >= CONFIRMED_BY,
    isMine: Boolean(userId) && idOf(item.reportedBy) === userId,
  };
};

export const FILTERS = {
  all: { label: 'All', test: () => true },
  high: { label: 'Serious', test: (item) => item.level === 'high' },
  near: { label: 'Within 5 km', test: (item) => item.metres !== null && item.metres <= NEAR_METRES },
  confirmed: { label: 'Confirmed', test: (item) => item.isConfirmed },
  mine: { label: 'Mine', test: (item) => item.isMine },
};

/**
 * Danger reports, nearest first. Without a location the newest come first and metres is null: a guessed
 * position would show wrong distances and hide real dangers.
 * status: 'loading' | 'ready' | 'failed'. vote, create, update and remove throw when they fail.
 */
export const useIncidents = () => {
  const { user } = useContext(AuthContext);
  const userId = idOf(user);
  const { position, area, locationStatus, askForLocation } = useNearby({ withDangers: false });
  const [raw, setRaw] = useState([]);
  const [status, setStatus] = useState('loading');
  const [text, setText] = useState('');
  const [filter, setFilter] = useState('all');
  const [now, setNow] = useState(Date.now);
  const [spot, setSpot] = useState(null);
  const [isWaiting, setIsWaiting] = useState(true);

  useEffect(() => {
    if (position && (!spot || metresBetween(position, spot) >= STEP_METRES)) setSpot(position);
  }, [position, spot]);

  // A short wait for the location, so the list does not change order right after it appears.
  useEffect(() => {
    const timer = setTimeout(() => setIsWaiting(false), LOCATION_WAIT);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      const data = await incidentApi.getAllIncidents();
      setRaw(Array.isArray(data) ? data : []);
      setNow(Date.now());
      setStatus('ready');
    } catch (error) {
      console.error('Could not load dangers:', error);
      setStatus('failed');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const replace = (id, change) => setRaw((list) => list.map((item) => (item._id === id ? change(item) : item)));

  // Shown at once and taken back if it fails.
  // One at a time for each report, or a quick second tap would undo the first.
  const voting = useRef(new Set());
  const vote = async (id, type) => {
    if (voting.current.has(id)) return;
    voting.current.add(id);
    const { upvotes, downvotes } = raw.find((item) => item._id === id);
    const [mine, other] = type === 'up' ? ['upvotes', 'downvotes'] : ['downvotes', 'upvotes'];
    replace(id, (item) => withAnswer(item, mine, other, userId));
    try {
      const saved = await incidentApi.voteIncident(id, type);
      replace(id, () => saved);
    } catch (error) {
      replace(id, (item) => ({ ...item, upvotes, downvotes }));
      throw error;
    } finally {
      voting.current.delete(id);
    }
  };

  const create = async (fields) => {
    const saved = await incidentApi.createIncident(fields);
    setNow(Date.now());
    setRaw((list) => [saved, ...list]);
  };

  const update = async (id, fields) => {
    const saved = await incidentApi.updateIncident(id, fields);
    replace(id, () => saved);
  };

  const forget = (id) => setRaw((list) => list.filter((item) => item._id !== id));
  const remove = async (id) => {
    await incidentApi.deleteIncident(id);
    forget(id);
  };

  const all = useMemo(
    () =>
      raw
        .filter((item) => item && !(new Date(item.expiresAt) < now))
        .map((item) => readIncident(item, userId, spot))
        .sort((a, b) => (a.metres ?? Infinity) - (b.metres ?? Infinity) || new Date(b.createdAt) - new Date(a.createdAt)),
    [raw, spot, now, userId]
  );

  const wanted = text.trim().toLowerCase();
  const shown = all.filter(
    (item) => FILTERS[filter].test(item) && `${item.title} ${item.locationName} ${item.description || ''}`.toLowerCase().includes(wanted)
  );

  return {
    all, shown, now, text, setText, filter, setFilter, load, vote, create, update, remove, forget,
    status: status === 'ready' && locationStatus === 'waiting' && isWaiting ? 'loading' : status,
    position: spot,
    area,
    locationStatus,
    askForLocation,
  };
};

export default useIncidents;
