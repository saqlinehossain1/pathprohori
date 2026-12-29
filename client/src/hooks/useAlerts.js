import { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { endAlert } from '../api/alertApi';
import { KINDS } from '../components/alerts/alertKinds';
import { useNotifications } from '../context/NotificationContext';
import { SocketContext } from '../context/SocketContext';
import { readAlert } from '../utils/readAlert';

export const isAlarm = ({ kind }) => KINDS[kind].level === 'alarm';
const byUrgency = (a, b) => isAlarm(b) - isAlarm(a) || b.time - a.time;

/** Newest known position of each ride that is being watched. An alert may know its ride by id or only by token. */
const useLivePositions = (socket) => {
  const [positions, setPositions] = useState({});
  useEffect(() => {
    if (!socket) return undefined;
    const onMove = ({ tripId, trackingToken, latitude, longitude } = {}) => {
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;
      const position = { at: [latitude, longitude], seenAt: Date.now() };
      // Only real ids: an empty one would match every alert that has none.
      const keys = [tripId, trackingToken].filter(Boolean);
      setPositions((old) => ({ ...old, ...Object.fromEntries(keys.map((key) => [key, position])) }));
    };
    socket.on('LOCATION_UPDATED', onMove);
    return () => socket.off('LOCATION_UPDATED', onMove);
  }, [socket]);
  return positions;
};

/**
 * people: those with an active alert, the most urgent first: { id, name, phone, photo, main, others }.
 * earlier: alerts that ask for nothing any more, newest first.
 * status: 'loading' | 'ready' | 'failed'.
 */
export const useAlerts = () => {
  const { notifications, loadStatus, reload, markAsRead, markAsResolved } = useNotifications();
  const { socket } = useContext(SocketContext);
  const positions = useLivePositions(socket);
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, [notifications, positions]);

  const alerts = useMemo(() => {
    const read = notifications.map(readAlert);
    // Warnings come without a number or photo. Another alert from the same person may have them.
    const known = {};
    read.forEach(({ personId, person }) => {
      known[personId] = { phone: known[personId]?.phone || person.phone, photo: known[personId]?.photo || person.photo };
    });
    return read
      .map((alert) => ({
        ...alert,
        ...(alert.isActive && (positions[alert.tripId] || positions[alert.trackingToken])),
        person: { ...alert.person, ...known[alert.personId] },
      }))
      .sort((a, b) => b.time - a.time);
  }, [notifications, positions]);

  const people = useMemo(() => {
    const groups = new Map();
    alerts.filter(({ isActive }) => isActive).sort(byUrgency).forEach((alert) => {
      const group = groups.get(alert.personId);
      if (group) group.others.push(alert);
      else groups.set(alert.personId, { id: alert.personId, ...alert.person, main: alert, others: [] });
    });
    return [...groups.values()];
  }, [alerts]);

  const earlier = useMemo(() => alerts.filter(({ isActive }) => !isActive), [alerts]);

  /** Ends everything that is active for one person. What did not end stays active, and the error is thrown. */
  const finish = useCallback(async ({ main, others }) => {
    for (const { id, raw } of [main, ...others]) {
      await endAlert(raw);
      markAsResolved(id);
    }
  }, [markAsResolved]);

  return { people, earlier, status: loadStatus, reload, now, markAsRead, finish };
};
