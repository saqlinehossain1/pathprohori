import { useEffect, useState } from 'react';

/** The road between two { lat, lng } points as [lat, lng] pairs, for drawing only. Empty until found: a straight line would lie. */
export const useRoadRoute = (from, to) => {
  const [route, setRoute] = useState([]);
  const key = from && to ? `${from.lng},${from.lat};${to.lng},${to.lat}` : '';

  useEffect(() => {
    setRoute([]);
    if (!key) return undefined;
    const stop = new AbortController();
    fetch(`https://router.project-osrm.org/route/v1/driving/${key}?overview=full&geometries=geojson`, { signal: stop.signal })
      .then((response) => response.json())
      .then((data) => setRoute((data.routes?.[0]?.geometry.coordinates || []).map(([lng, lat]) => [lat, lng])))
      .catch((error) => error.name !== 'AbortError' && console.warn('Could not load the road route:', error.message));
    return () => stop.abort();
  }, [key]);

  return route;
};

export default useRoadRoute;
