import { useEffect, useState } from 'react';
import { describePlace } from '../services/placeNames';

/** The name of a point on the map, or '' while it is not known. */
export const usePlaceName = (at) => {
  const [name, setName] = useState('');
  // About 100 metres, so the name is not asked for again at every step.
  const key = at ? at.map((value) => value.toFixed(3)).join() : '';
  useEffect(() => {
    setName('');
    if (!key) return undefined;
    let isCurrent = true;
    describePlace(...at)
      .then((found) => isCurrent && setName(found || ''))
      .catch(() => {});
    return () => {
      isCurrent = false;
    };
  }, [key]);
  return name;
};
