import React, { useContext, useEffect, useMemo, useState } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Polyline, TileLayer, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { LocateFixed } from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';
import { drawRoute, endPin } from '../../utils/mapPins';
import Button from '../common/Button';

const icon = (html, size) => L.divIcon({ className: '', html, iconSize: [size, size], iconAnchor: [size / 2, size / 2] });

// The ring runs only while a ride is sending its location, so it means something.
// Built as elements, not as text, because the name and the photo address come from people.
const youIcon = ({ name, photo, faded, live, ring = 'border-white' }) => {
  const mark = document.createElement('div');
  mark.className = `relative isolate h-12 w-12 ${live ? 'ring-out' : ''}`;
  const face = document.createElement('div');
  face.className = `relative grid h-12 w-12 place-items-center overflow-hidden rounded-full border-[3px] bg-clip-padding ${ring} text-lead font-bold shadow-float ${faded ? 'bg-muted text-surface' : 'bg-primary text-primary-on'}`;
  // The letter stays under the photo, so it shows while the photo loads or when it fails.
  face.textContent = [...(name || '')][0]?.toUpperCase() || '';
  if (photo) {
    const image = document.createElement('img');
    image.src = photo;
    image.alt = '';
    // Leaflet sets width: auto on pictures in marks, so a tall photo would leave a blue strip beside it.
    // Slightly zoomed in, a little above the middle, where the face is.
    image.className = `absolute inset-0 !h-full !w-full scale-110 object-cover object-[50%_25%] ${faded ? 'grayscale' : ''}`;
    image.onerror = () => image.remove();
    face.append(image);
  }
  mark.append(face);
  return icon(mark, 48);
};
// The visible sign is 28px; the pin around it is a full touch target.
const dangerIcon = icon(
  '<div class="grid h-11 w-11 place-items-center"><div class="grid h-7 w-7 rotate-45 place-items-center rounded-[5px] border-2 border-hazard-on bg-hazard"><b class="-rotate-45 text-body leading-none text-hazard-on">!</b></div></div>',
  44
);
const labelIcon = (text, colours) =>
  icon(
    `<div class="grid h-14 w-14 place-items-center"><span class="whitespace-nowrap rounded-full border-[3px] border-white px-2 py-0.5 text-small font-bold ${colours}">${text}</span></div>`,
    56
  );
const PIN_ICONS = {
  danger: dangerIcon,
  sos: labelIcon('SOS', 'bg-sos text-sos-on'),
  warning: labelIcon('Alert', 'bg-hazard text-hazard-on'),
};

/** Fits everything once, and again when the set of points or the size changes. It never fights the person's own panning. */
const Frame = ({ points, fitKey, topInset, bottomInset, canDrag, following, focus }) => {
  const map = useMap();

  const fit = (animate = false, showAll = false) => {
    if (focus && !showAll) {
      map.setView(focus, 16, { animate });
      return;
    }
    if (!points.length) return;
    map.fitBounds(points, { paddingTopLeft: [40, topInset], paddingBottomRight: [40, bottomInset], maxZoom: 16, animate });
  };

  useEffect(() => {
    if (canDrag) map.dragging.enable();
    else map.dragging.disable();
  }, [map, canDrag]);

  useEffect(() => {
    fit();
  }, [map, fitKey, topInset, focus?.join()]);

  // Follow a moving person only once they near the edge, so the map stays still while it is being read.
  useEffect(() => {
    if (following && !map.getBounds().pad(-0.15).contains(following)) map.panTo(following);
  }, [map, following?.[0], following?.[1]]);

  useEffect(() => {
    const watcher = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
      fit();
    });
    watcher.observe(map.getContainer());
    return () => watcher.disconnect();
  }, [map, fitKey, topInset, focus?.join()]);

  return (
    <button
      type="button"
      onClick={() => fit(!window.matchMedia('(prefers-reduced-motion: reduce)').matches, true)}
      aria-label="Center the map"
      className="glass absolute bottom-2.5 right-2.5 z-[1000] grid h-12 w-12 cursor-pointer place-items-center rounded-full text-ink shadow-float transition-transform duration-quick ease-settle active:scale-[0.96] md:bottom-4 md:right-4"
    >
      <LocateFixed className="h-[22px] w-[22px]" aria-hidden="true" />
    </button>
  );
};

/**
 * pins: [{ id, at: [lat, lng], kind: 'danger' | 'sos' | 'warning', name, onOpen }]
 * A pin may bring its own icon. isFront puts it over the others. fitTo: the points to show first, when not all pins. focus: one point to go to.
 * route: the solid line. road: the dotted line under it, for the way still to go.
 * person: { name, avatarUrl, ring } on the mark, the signed-in person if left out. ring: a border colour class. follow: keep that mark in view as it moves.
 * topInset, bottomInset: space that something over the top or bottom of the map needs.
 */
export const HomeMap = ({ topInset = 20, bottomInset = 28, canDrag = true, you, isLive = false, isFaded = false, pins = [], route = [], road = [], end, person, follow = false, fitTo, focus }) => {
  const signedIn = useContext(AuthContext)?.user;
  const user = person || signedIn;
  const markerIcon = useMemo(
    () => youIcon({ name: user?.name, photo: user?.avatarUrl, faded: isFaded, live: isLive, ring: person?.ring }),
    [user?.name, user?.avatarUrl, isFaded, isLive, person?.ring]
  );
  const points = [you, end, ...(end ? [] : fitTo || pins.map((pin) => pin.at))].filter(Boolean);
  // 'loading' | 'shown' | 'failed'. One missing tile is not a failure once others are there.
  const [tiles, setTiles] = useState('loading');
  const [attempt, setAttempt] = useState(0);
  const tileEvents = useMemo(
    () => ({
      tileload: () => setTiles('shown'),
      tileerror: () => setTiles((now) => (now === 'shown' ? now : 'failed')),
    }),
    []
  );
  const retry = () => {
    setTiles('loading');
    setAttempt((count) => count + 1);
  };
  const fitKey = [Boolean(you), end, ...pins.map((pin) => pin.id)].join();

  return (
    <div className="relative isolate h-full w-full bg-tint">
      <MapContainer
        center={focus || points[0]}
        zoom={16}
        zoomControl={false}
        attributionControl={false}
        className="h-full w-full !rounded-none !bg-tint"
      >
        <TileLayer
          key={attempt}
          className="map-tiles"
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          eventHandlers={tileEvents}
        />
        {road.length > 1 && (
          <Polyline positions={road} pathOptions={{ color: 'rgb(var(--c-primary))', weight: 5, opacity: 0.55, dashArray: '1 10' }} interactive={false} />
        )}
        {route.length > 1 && (
          <>
            <Polyline positions={route} pathOptions={{ color: 'rgb(var(--c-surface))', weight: 11 }} interactive={false} />
            <Polyline positions={route} pathOptions={{ color: 'rgb(var(--c-primary))', weight: 6, className: 'draw-route' }} eventHandlers={drawRoute} interactive={false} />
          </>
        )}
        {end && <Marker position={end} icon={endPin} interactive={false} keyboard={false} />}
        {pins.map((pin) => (
          <Marker
            key={pin.id}
            position={pin.at}
            icon={pin.icon || PIN_ICONS[pin.kind]}
            title={pin.name}
            zIndexOffset={pin.isFront ? 1000 : 0}
            eventHandlers={{ click: pin.onOpen }}
          />
        ))}
        {you && <Marker position={you} icon={markerIcon} interactive={false} keyboard={false} zIndexOffset={500} />}
        <Frame points={points} fitKey={fitKey} topInset={topInset} bottomInset={bottomInset} canDrag={canDrag} following={follow ? you : undefined} focus={focus} />
      </MapContainer>
      {tiles === 'failed' && (
        <div className="glass absolute bottom-2.5 left-[68px] z-[1000] flex items-center gap-1 rounded-control pl-4 shadow-float md:bottom-4 md:left-4">
          <p className="text-small">Map not loaded</p>
          <Button variant="ghost" size="sm" onClick={retry}>
            Try again
          </Button>
        </div>
      )}
      <a
        href="https://www.openstreetmap.org/copyright"
        target="_blank"
        rel="noreferrer"
        className="absolute bottom-0 left-1/2 z-[1000] -translate-x-1/2 whitespace-nowrap rounded-t-md bg-surface/90 px-1.5 text-[12px] leading-5 text-muted"
      >
        © OpenStreetMap
      </a>
    </div>
  );
};

export default HomeMap;
