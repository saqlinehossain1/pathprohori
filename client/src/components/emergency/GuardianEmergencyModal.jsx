import React, { useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, Clock, Image, LocateOff, MapPin, Minus, Navigation, Phone, Radio } from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';
import { SocketContext } from '../../context/SocketContext';
import { useDialog } from '../../hooks/useDialog';
import { usePlaceName } from '../../hooks/usePlaceName';
import { ago } from '../../utils/ago';
import { cn } from '../../utils/cn';
import { KINDS } from '../alerts/alertKinds';
import Button from '../common/Button';
import Modal from '../common/Modal';
import HomeMap from '../home/HomeMap';
import EvidenceLockerViewer from './EvidenceLockerViewer';

// Older than this, a position is shown as "last seen", not as live.
const LIVE_FOR_MS = 3 * 60 * 1000;
// Alarms that the phone or the server sent, not the person.
const AUTOMATIC = {
  BATTERY_CRITICAL: KINDS.battery.says,
  ROUTE_DEVIATION: KINDS.route.says,
  UNEXPECTED_STOP: KINDS.stop.says,
};
const RED_MARKS = { '--c-primary': 'var(--c-sos)' };
const ACTION =
  'flex min-w-0 flex-1 cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-control px-3 text-center font-bold transition-transform duration-quick ease-settle active:scale-[0.96]';

const Face = ({ person, className }) => {
  const [hasFailed, setHasFailed] = useState(false);
  useEffect(() => setHasFailed(false), [person.avatarUrl]);
  return (
    <span className={cn('grid shrink-0 place-items-center overflow-hidden rounded-full border-[3px] border-white bg-logo-petal text-title text-logo-wine', className)} aria-hidden="true">
      {person.avatarUrl && !hasFailed ? (
        <img src={person.avatarUrl} alt="" onError={() => setHasFailed(true)} className="h-full w-full object-cover object-[50%_25%]" />
      ) : (
        [...person.name][0]?.toUpperCase()
      )}
    </span>
  );
};

const CallThem = ({ person, className }) => (
  <a href={`tel:${person.phone}`} className={cn(ACTION, 'sheen min-h-urgent bg-primary text-lead text-primary-on', className)}>
    <Phone className="h-5 w-5 shrink-0" aria-hidden="true" />
    <span className="truncate">Call {person.name}</span>
  </a>
);

/** Where the person is, newest first, with the time it was true. */
const usePosition = (alert, socket) => {
  const [live, setLive] = useState(null);

  // A position from an earlier alert must not show up on this one.
  useEffect(() => setLive(null), [alert?.tripId]);

  useEffect(() => {
    if (!socket || !alert?.tripId) return undefined;
    const onMove = (data) => {
      if (String(data?.tripId) !== String(alert.tripId)) return;
      if (Number.isFinite(data.latitude) && Number.isFinite(data.longitude)) setLive({ at: [data.latitude, data.longitude], time: Date.now() });
    };
    socket.on('LOCATION_UPDATED', onMove);
    return () => socket.off('LOCATION_UPDATED', onMove);
  }, [socket, alert?.tripId]);

  if (live) return live;
  const { latitude, longitude, recordedAt, source } = alert?.location || {};
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  // An old place without a time must not pass for a live one.
  const time = recordedAt || (source === 'LAST_KNOWN' ? null : alert.timestamp);
  return { at: [latitude, longitude], time: time ? new Date(time).getTime() : null };
};

const Alert = ({ alert, person, socket, now, onHide }) => {
  const [showEvidence, setShowEvidence] = useState(false);
  const position = usePosition(alert, socket);
  const place = usePlaceName(position?.at);
  const isForced = alert.status === 'DURESS' || alert.alertType === 'SILENT_DURESS';
  const isLive = Boolean(position?.time) && now - position.time < LIVE_FOR_MS;
  const PlaceIcon = !position ? LocateOff : isLive ? MapPin : Clock;
  const ride = [alert.vehicleColor, alert.vehicleType, alert.destination && `to ${alert.destination}`].filter(Boolean).join(' ');
  const canCall = person.phone && !isForced;
  const call999 = (
    <a href="tel:999" className={cn(ACTION, 'sheen bg-sos text-sos-on', canCall ? 'min-h-control' : 'min-h-urgent text-lead')}>
      <Phone className="h-5 w-5 shrink-0" aria-hidden="true" />
      Call 999
    </a>
  );
  const link = 'flex min-h-touch cursor-pointer items-center gap-2 text-small font-semibold text-primary';

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-page text-ink">
      <div className="bg-sos px-4 pb-4 pt-[max(1rem,env(safe-area-inset-top))] text-sos-on">
        <div className="flex items-center gap-3">
          <Face person={person} className="h-16 w-16" />
          <div className="min-w-0 flex-1">
            <h2 id="guardian-alert-title" className="text-title">
              {/* The name may be cut short. What is wrong never is. */}
              <span className="block truncate">{person.name}</span> {isForced ? 'may be in danger' : AUTOMATIC[alert.alertType] || 'needs help'}
            </h2>
            <p>Alarm sent {ago(alert.timestamp, now)}</p>
          </div>
          <button type="button" onClick={onHide} aria-label="Make smaller. It stays at the top of the page." className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full focus-visible:outline-white">
            <Minus className="h-6 w-6" aria-hidden="true" />
          </button>
        </div>
        {isForced && (
          <p className="mt-3 flex gap-2 rounded-control bg-hazard p-3 text-small font-semibold text-hazard-on">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            Someone may be forcing them to look safe. Do not call or text this phone. Call 999.
          </p>
        )}
      </div>

      <div className="min-h-[110px] flex-1" style={RED_MARKS}>
        {position ? (
          <HomeMap person={person} you={position.at} isLive={isLive} isFaded={!isLive} follow topInset={40} />
        ) : (
          <div className="streets grid h-full place-content-center justify-items-center gap-2 bg-tint px-8 py-4 text-center text-muted">
            <LocateOff className="h-8 w-8" aria-hidden="true" />
            <p>No location yet. It shows here when their phone sends one.</p>
          </div>
        )}
      </div>

      <div className="shrink-0 space-y-3 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="flex items-start gap-3">
          <PlaceIcon className="mt-0.5 h-6 w-6 shrink-0 text-sos" aria-hidden="true" />
          <p className="min-w-0">
            <b className="line-clamp-2 break-words">{position ? place || 'Place on the map' : 'Location not known'}</b>
            <span className="text-small text-muted">
              {position ? (isLive ? `Live, updated ${ago(position.time, now)}` : position.time ? `Last seen here ${ago(position.time, now)}` : 'Last place their phone sent') : 'Their phone sent no location'}
            </span>
          </p>
        </div>
        {(ride || alert.numberPlate) && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {ride && <span className="line-clamp-2 min-w-0 break-words font-semibold">{ride}</span>}
            {alert.numberPlate && <span className="max-w-full break-words rounded-md border-2 border-[rgb(16_24_44)] bg-white px-2 py-0.5 text-small font-extrabold tracking-wide text-[rgb(16_24_44)]">{alert.numberPlate}</span>}
          </div>
        )}
        <div className="!mt-1 flex flex-wrap gap-x-5">
          <button type="button" onClick={() => setShowEvidence(true)} className={link}>
            <Image className="h-5 w-5" aria-hidden="true" />
            Photos and sound
          </button>
          {alert.trackingToken && (
            <a href={`/track/${alert.trackingToken}`} target="_blank" rel="noopener noreferrer" className={link}>
              <Radio className="h-5 w-5" aria-hidden="true" />
              Live page
            </a>
          )}
        </div>
        <div className="!mt-1 space-y-2">
          {canCall && <CallThem person={person} />}
          <div className="flex gap-2">
            {position && (
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${position.at.join(',')}`}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(ACTION, 'min-h-control border border-line bg-surface')}
              >
                <Navigation className="h-5 w-5 shrink-0" aria-hidden="true" />
                Open map
              </a>
            )}
            {call999}
          </div>
        </div>
      </div>

      <Modal isOpen={showEvidence} onClose={() => setShowEvidence(false)} title="Photos and sound">
        <EvidenceLockerViewer emergencyId={alert.emergencyId || alert._id || alert.id} initialEvidence={alert.evidence} isLive />
      </Modal>
    </div>
  );
};

const Over = ({ person, onClose }) => (
  <div className="page-light flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-ink">
    <Face person={person} className="h-24 w-24 shadow-float" />
    <h2 id="guardian-alert-title" className="max-w-full break-words text-alert">
      {person.name}: the alarm is over
    </h2>
    <p className="text-muted">It was turned off. Call to be sure.</p>
    {person.phone && <CallThem person={person} className="mt-3 w-full max-w-md flex-none" />}
    <Button variant="secondary" className="w-full max-w-md" onClick={onClose}>
      Close
    </Button>
  </div>
);

/** Fills the guardian's screen when someone raises an alarm. Making it smaller leaves a red line at the top of the page. */
export const GuardianEmergencyModal = () => {
  const { socket, latestEmergencyAlert: alert, showGuardianModal, closeGuardianEmergencyModal } = useContext(SocketContext);
  const { user } = useContext(AuthContext);
  const [ended, setEnded] = useState(null);
  const [now, setNow] = useState(Date.now());
  const shown = useRef(null);

  const isMine = String(alert?.commuterId) === String(user?._id);
  const isOn = Boolean(user && showGuardianModal && alert && !isMine);

  // If the alarm ends while it fills the screen, say so instead of just vanishing.
  useEffect(() => {
    if (isOn) {
      shown.current = alert;
      setEnded(null);
    } else {
      if (shown.current && !alert && user) setEnded(shown.current);
      shown.current = null;
    }
  }, [isOn, alert, user]);

  useEffect(() => {
    if (!isOn) return undefined;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(timer);
  }, [isOn]);

  const view = isOn ? alert : user ? ended : null;
  const close = isOn ? closeGuardianEmergencyModal : () => setEnded(null);
  const panelRef = useDialog(Boolean(view), close);
  if (!view) return null;

  const person = { name: view.commuterName || 'A commuter', phone: view.commuterPhone, avatarUrl: view.avatarUrl };
  return createPortal(
    // The same layer as other dialogs: it opens above the ones already there, and its own photos open above it.
    <div ref={panelRef} role="alertdialog" aria-modal="true" aria-labelledby="guardian-alert-title" tabIndex={-1} className="fixed inset-x-0 top-0 z-[9999] h-[100dvh] outline-none">
      {isOn ? <Alert key={view.emergencyId || view.tripId} alert={view} person={person} socket={socket} now={Math.max(now, new Date(view.timestamp || 0).getTime())} onHide={close} /> : <Over person={person} onClose={close} />}
    </div>,
    document.body
  );
};

export default GuardianEmergencyModal;
