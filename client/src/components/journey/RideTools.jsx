import React, { useEffect, useState } from 'react';
import { AlarmClock, Send } from 'lucide-react';
import { useToast } from '../../context/FeedbackContext';
import { useRideTracking } from '../../context/RideTrackingContext';
import { useVoice } from '../../hooks/useVoice';
import { Row, RowList } from '../home/HomeParts';

const showTime = (seconds) => {
  const two = (number) => String(number).padStart(2, '0');
  const hours = Math.floor(seconds / 3600);
  const rest = `${Math.floor((seconds % 3600) / 60)}:${two(seconds % 60)}`;
  return hours ? `${hours}:${rest.padStart(5, '0')}` : rest;
};

/**
 * Things a person may want during a ride. The arrival alarm is off until they turn it on. When its time is up it
 * starts the panic countdown, which they can still stop.
 */
export const RideTools = ({ trip }) => {
  const toast = useToast();
  const { position, send } = useRideTracking();
  const { triggerAlarmTimer } = useVoice();
  const [isSending, setIsSending] = useState(false);

  const full = Math.max(1, Number(trip.estimatedTimeMinutes) || 30) * 60;
  const [left, setLeft] = useState(full);
  const [endsAt, setEndsAt] = useState(null);

  useEffect(() => {
    setLeft(full);
    setEndsAt(null);
  }, [trip._id, full]);

  useEffect(() => {
    if (!endsAt) return undefined;
    const tick = () => {
      const seconds = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setLeft(seconds);
      if (seconds) return;
      setEndsAt(null);
      triggerAlarmTimer(false);
    };
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [endsAt, triggerAlarmTimer]);

  const toggleAlarm = () => {
    if (endsAt) {
      setEndsAt(null);
      return;
    }
    const seconds = left || full;
    setLeft(seconds);
    setEndsAt(Date.now() + seconds * 1000);
  };

  const sendNow = async () => {
    if (isSending) return;
    if (!position) {
      toast('Your phone has not found your location yet.', 'error');
      return;
    }
    setIsSending(true);
    const sent = await send();
    setIsSending(false);
    if (sent) toast('Location sent');
    else toast('Not sent. We keep trying while this app is open.', 'error');
  };

  let alarm = `Off. Turn it on to start the panic countdown in ${full / 60} min.`;
  if (endsAt) alarm = `Panic countdown starts in ${showTime(left)}. Leaving this page turns it off.`;
  else if (!left) alarm = 'The time is up.';
  else if (left < full) alarm = `Paused at ${showTime(left)}.`;

  return (
    <RowList>
      <Row icon={Send} title={isSending ? 'Sending your location' : 'Send my location now'} isAction onOpen={sendNow} />
      <Row icon={AlarmClock} title="Arrival alarm" on={Boolean(endsAt)} detail={<span className="tabular-nums">{alarm}</span>} onOpen={toggleAlarm} />
    </RowList>
  );
};

export default RideTools;
