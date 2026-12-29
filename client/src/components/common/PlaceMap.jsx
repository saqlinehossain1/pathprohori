import React, { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { Loader2, LocateFixed } from 'lucide-react';
import { describePlace } from '../../services/placeNames';
import { cn } from '../../utils/cn';
import Button from './Button';

// Only where the map opens when nothing is known yet. It is never used as anybody's position.
const DHAKA = { lat: 23.8103, lng: 90.4125 };
const NAME_WAIT = 300;

const Watch = ({ centre, onMove, onRest }) => {
  const map = useMap();
  const read = () => ({ lat: map.getCenter().lat, lng: map.getCenter().lng });
  useMapEvents({
    movestart: onMove,
    moveend: () => onRest(read()),
    click: (event) => map.panTo(event.latlng),
  });

  useEffect(() => {
    map.setView([centre.lat, centre.lng], map.getZoom());
  }, [map, centre]);

  useEffect(() => {
    onRest(read());
    const watcher = new ResizeObserver(() => map.invalidateSize({ animate: false }));
    watcher.observe(map.getContainer());
    return () => watcher.disconnect();
  }, [map]);

  return null;
};

/**
 * Move the map under a fixed pin, then confirm. It fills its parent.
 * start: { lat, lng }; a new object moves the map there.
 */
export const PlaceMap = ({ start, onConfirm, confirmLabel = 'Use this place', className = '' }) => {
  const [centre, setCentre] = useState(start || DHAKA);
  const [point, setPoint] = useState(centre);
  const [name, setName] = useState('');
  const [isMoving, setIsMoving] = useState(false);
  const [locating, setLocating] = useState('no'); // 'no' | 'yes' | 'failed'

  useEffect(() => {
    if (start) setCentre(start);
  }, [start]);

  // The name belongs to one point. An answer for an older point is dropped.
  const latest = useRef(0);
  useEffect(() => {
    const turn = ++latest.current;
    setName('');
    const timer = setTimeout(async () => {
      const found = await describePlace(point.lat, point.lng).catch(() => '');
      if (turn === latest.current) setName(found || 'Point on the map');
    }, NAME_WAIT);
    return () => clearTimeout(timer);
  }, [point.lat, point.lng]);

  const goToMe = () => {
    if (!navigator.geolocation) {
      setLocating('failed');
      return;
    }
    setLocating('yes');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating('no');
        setCentre({ lat: coords.latitude, lng: coords.longitude });
      },
      () => setLocating('failed'),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      <div className="relative isolate min-h-[180px] flex-1 overflow-hidden rounded-sheet bg-tint shadow-raise">
        <MapContainer center={[centre.lat, centre.lng]} zoom={16} zoomControl={false} attributionControl={false} className="h-full w-full !rounded-none !bg-tint">
          <TileLayer className="map-tiles" url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <Watch
            centre={centre}
            onMove={() => setIsMoving(true)}
            onRest={(next) => {
              setIsMoving(false);
              setPoint(next);
            }}
          />
        </MapContainer>

        {/* The tip of the pin is the exact middle of the map. */}
        <div className="pointer-events-none absolute left-1/2 top-1/2 z-[1000]" aria-hidden="true">
          <span className="absolute -left-1.5 -top-1 h-2 w-3 rounded-[50%] bg-scrim/40" />
          <svg viewBox="0 0 36 46" className={cn('absolute -left-[22px] -top-[54px] h-14 w-11 transition-transform duration-quick ease-settle', isMoving && '-translate-y-2')}>
            <path d="M18 44C15 38 3 28 3 17a15 15 0 0 1 30 0c0 11-12 21-15 27Z" fill="rgb(130 38 69)" stroke="#fff" strokeWidth="3" />
            <circle cx="18" cy="17" r="5.5" fill="#fff" />
          </svg>
        </div>

        <button
          type="button"
          onClick={goToMe}
          disabled={locating === 'yes'}
          aria-label="Move the map to where I am"
          className="glass absolute bottom-2.5 right-2.5 z-[1000] grid h-12 w-12 cursor-pointer place-items-center rounded-full text-ink shadow-float transition-transform duration-quick ease-settle active:scale-[0.96]"
        >
          {locating === 'yes' ? <Loader2 className="h-[22px] w-[22px] animate-spin" aria-hidden="true" /> : <LocateFixed className="h-[22px] w-[22px]" aria-hidden="true" />}
        </button>
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noreferrer"
          className="absolute bottom-0 left-1/2 z-[1000] -translate-x-1/2 whitespace-nowrap rounded-t-md bg-surface/90 px-1.5 text-[12px] leading-5 text-muted"
        >
          © OpenStreetMap
        </a>
      </div>

      {locating === 'failed' && (
        <p role="alert" className="px-1 text-small">
          Could not find where you are. Allow location for this site, or move the map by hand.
        </p>
      )}
      <p className="line-clamp-2 min-h-[3rem] px-1 font-bold" aria-live="polite">
        {name || <span className="font-normal text-muted">{isMoving ? 'Move the map under the pin' : 'Finding the name of this place'}</span>}
      </p>
      <Button size="lg" type="button" className="w-full shrink-0" disabled={isMoving} onClick={() => onConfirm({ ...point, address: name || 'Point on the map' })}>
        {confirmLabel}
      </Button>
    </div>
  );
};

export default PlaceMap;
