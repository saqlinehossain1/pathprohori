import { useEffect, useState } from 'react';

const LOW_PERCENT = 15;

/** The battery in percent while it is low and not charging, otherwise null. Safari and Firefox never say. */
export const useBatteryLevel = (isWatching) => {
  const [low, setLow] = useState(null);

  useEffect(() => {
    if (!isWatching || !navigator.getBattery) return undefined;
    let battery;
    let cancelled = false;
    const read = () => {
      const percent = Math.round(battery.level * 100);
      setLow(!battery.charging && percent <= LOW_PERCENT ? percent : null);
    };
    navigator
      .getBattery()
      .then((found) => {
        if (cancelled) return;
        battery = found;
        read();
        battery.addEventListener('levelchange', read);
        battery.addEventListener('chargingchange', read);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      battery?.removeEventListener('levelchange', read);
      battery?.removeEventListener('chargingchange', read);
      setLow(null);
    };
  }, [isWatching]);

  return low;
};

export default useBatteryLevel;
