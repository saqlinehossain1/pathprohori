const joinWords = (words) =>
  words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;

const locationLine = (source) => {
  if (source === 'LAST_KNOWN') return 'Your current location was not available, so we sent your last known one.';
  if (source === 'NONE') return 'Your location could not be found. Tell them where you are if you can.';
  return '';
};

/**
 * What the SOS screen says. It must never claim more than the server confirmed.
 * urgent: the person should call for help themselves.
 */
export const describeSos = (status, result) => {
  if (status === 'SENDING') {
    return { badge: 'Sending SOS', title: 'Sending your alert…', lines: ['Keep this screen open.'], urgent: false };
  }
  if (status === 'FAILED') {
    return {
      badge: 'SOS not confirmed',
      title: 'Your alert may not have been sent',
      lines: ['We could not confirm that anyone was told. Call 999 or someone you trust, and try again.'],
      urgent: true,
    };
  }

  const delivery = result?.delivery;
  const base = { badge: 'SOS active', title: 'Your SOS is active' };
  if (!delivery) return { ...base, lines: ['Enter your PIN to turn it off.'], urgent: false };

  const location = locationLine(result.locationSource);
  const withLocation = (line) => [line, location].filter(Boolean);

  if (!delivery.guardians) {
    return {
      ...base,
      lines: withLocation('You have no guardians added, so only the response team was alerted in the app. Call 999 if you are in danger.'),
      urgent: true,
    };
  }

  const channels = [
    delivery.sms > 0 && 'SMS',
    delivery.call > 0 && 'phone call',
    delivery.email > 0 && 'email',
    delivery.push > 0 && 'app notification',
  ].filter(Boolean);
  if (channels.length) {
    return { ...base, lines: withLocation(`Sent to your guardians by ${joinWords(channels)}.`), urgent: false };
  }
  if (delivery.pending) {
    return {
      ...base,
      lines: withLocation('We are still sending messages to your guardians. Call 999 if you are in danger.'),
      urgent: true,
    };
  }
  return {
    ...base,
    lines: withLocation('No SMS, call or email reached your guardians. They will only see this if they open the app. Call them or 999.'),
    urgent: true,
  };
};
