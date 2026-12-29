import { useEffect, useState } from 'react';

/** What the browser says about "microphone" or "geolocation": 'granted', 'prompt', 'denied', or null when it does not say. */
export const usePermission = (name) => {
  const [state, setState] = useState(null);

  useEffect(() => {
    let status;
    let isGone = false;
    const read = () => setState(status.state);
    navigator.permissions
      ?.query({ name })
      .then((answer) => {
        if (isGone) return;
        status = answer;
        read();
        status.addEventListener?.('change', read);
      })
      .catch(() => {});
    return () => {
      isGone = true;
      status?.removeEventListener?.('change', read);
    };
  }, [name]);

  return [state, setState];
};

export default usePermission;
