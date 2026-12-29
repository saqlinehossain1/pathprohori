const CHANNELS = [
  ['sms', 'SMS'],
  ['call', 'Phone call'],
  ['email', 'Email'],
];

const locationLine = (source) => {
  if (source === 'LAST_KNOWN') return 'Your last known location went with it.';
  if (source === 'NONE') return 'Your location was not found. Tell them where you are if you can.';
  return source ? 'Your location went with it.' : '';
};

/**
 * What the alarm screen says. It must never claim more than the server confirmed.
 * channels: [{ key, name, state: 'sent' | 'busy' | 'failed', count }], empty when nothing is known.
 * urgent: the person should call for help themselves. canRetry: sending again is possible.
 */
export const describeSos = (status, result) => {
  const say = (title, line, more = {}) => ({ title, line, channels: [], urgent: false, canRetry: false, ...more });

  if (status === 'SENDING') return say('Sending your alarm', 'Keep this screen open.', { isSending: true });
  if (status === 'FAILED') {
    return say('Your alarm may not have been sent', 'We could not confirm that anyone was told. Call 999.', { urgent: true, canRetry: true });
  }

  const delivery = result?.delivery;
  if (!delivery) return say('Your alarm is on', 'Enter your PIN to turn it off.');

  const where = locationLine(result.locationSource);
  if (!delivery.guardians) {
    return say('You have no guardians', 'Only the response team was told, in the app. Call 999 if you are in danger.', { urgent: true });
  }

  const channels = CHANNELS.map(([key, name]) => ({
    key,
    name,
    count: delivery[key] || 0,
    state: delivery[key] > 0 ? 'sent' : delivery.pending ? 'busy' : 'failed',
  }));
  const sent = channels.filter((channel) => channel.state === 'sent').length;

  if (sent === channels.length) return say('Alarm sent', where, { channels });
  if (sent) return say(delivery.pending ? 'Alarm sent' : 'Alarm partly sent', where, { channels });
  if (delivery.pending) return say('Still sending your alarm', 'Nothing is confirmed yet. Call 999 if you are in danger.', { channels, urgent: true });
  return say(
    'No guardian was reached',
    delivery.push > 0 ? 'Only an app notification went out. Call them or 999.' : 'No SMS, call or email went out. Call them or 999.',
    { channels, urgent: true }
  );
};
