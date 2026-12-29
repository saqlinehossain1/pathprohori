import { useEffect, useState } from 'react';

const MIN_LETTERS = 3;
const WAIT = 400;

/** Places in Bangladesh that match the text. status: 'idle' | 'loading' | 'ready' | 'failed'. */
export const usePlaceSearch = (text) => {
  const query = text.trim();
  const [result, setResult] = useState({ status: 'idle', places: [] });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (query.length < MIN_LETTERS) {
      setResult({ status: 'idle', places: [] });
      return undefined;
    }
    setResult({ status: 'loading', places: [] });
    const stop = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&countrycodes=bd&limit=5`,
          { signal: stop.signal }
        );
        if (!response.ok) throw new Error(`Place search answered ${response.status}`);
        const found = (await response.json()).map((item) => {
          const parts = item.display_name.split(',').map((part) => part.trim());
          return {
            id: item.place_id,
            title: parts[0],
            detail: parts.slice(1, 4).join(', '),
            name: parts.slice(0, 3).join(', '),
            coords: { lat: parseFloat(item.lat), lng: parseFloat(item.lon) },
          };
        });
        // One street often comes back in several pieces that read the same.
        const places = [...new Map(found.map((place) => [`${place.title}|${place.detail}`, place])).values()];
        setResult({ status: 'ready', places });
      } catch (error) {
        if (error.name === 'AbortError') return;
        console.warn('Place search failed:', error.message);
        setResult({ status: 'failed', places: [] });
      }
    }, WAIT);
    return () => {
      clearTimeout(timer);
      stop.abort();
    };
  }, [query, attempt]);

  return { ...result, retry: () => setAttempt((count) => count + 1) };
};

export default usePlaceSearch;
