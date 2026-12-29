import React from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Polyline, TileLayer } from 'react-leaflet';
import { drawRoute, endPin } from '../../utils/mapPins';

const START = [23.7583, 90.3893];
const END = [23.7555, 90.3752];
const ROUTE = [START, [23.7561, 90.3853], [23.7543, 90.3797], END];

const pin = (className, size) =>
  L.divIcon({ className: '', html: `<div class="h-full w-full border-4 border-surface ${className}"></div>`, iconSize: [size, size] });

const startIcon = pin('rounded-full bg-primary', 26);

/** Picture of a ride in Dhaka for the empty half of a wide screen. It shows no real person or report. */
const AuthMap = () => (
  <MapContainer
    center={[23.7568, 90.3825]}
    zoom={15}
    zoomControl={false}
    dragging={false}
    scrollWheelZoom={false}
    doubleClickZoom={false}
    boxZoom={false}
    keyboard={false}
    touchZoom={false}
    className="h-full w-full !rounded-none !bg-tint"
  >
    <TileLayer
      className="map-tiles"
      url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      attribution="© OpenStreetMap"
    />
    <Polyline positions={ROUTE} pathOptions={{ color: 'rgb(var(--c-surface))', weight: 11 }} interactive={false} />
    <Polyline positions={ROUTE} pathOptions={{ color: 'rgb(var(--c-primary))', weight: 6, className: 'draw-route' }} eventHandlers={drawRoute} interactive={false} />
    <Marker position={START} icon={startIcon} interactive={false} keyboard={false} />
    <Marker position={END} icon={endPin} interactive={false} keyboard={false} />
  </MapContainer>
);

export default AuthMap;
