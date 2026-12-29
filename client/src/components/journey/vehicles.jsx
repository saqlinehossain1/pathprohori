// Side views of what people really ride in. Body: text colour. Glass: --pane. Small parts: the logo's wine and rose.
import React from 'react';

const Wheel = ({ x, r = 5.5, y = 35 }) => <><circle cx={x} cy={y} r={r} fill="rgb(var(--c-ink))" /><circle cx={x} cy={y} r={r * 0.42} fill="#fff" /></>;
const Spokes = ({ x, r }) => <g fill="none" stroke="rgb(var(--c-ink))"><circle cx={x} cy={41 - r} r={r - 1} strokeWidth="2" /><path d={`M${x - r} ${41 - r}h${r * 2}M${x} ${41 - r * 2}v${r * 2}`} strokeWidth=".9" /></g>;
const pane = { fill: 'var(--pane, rgb(var(--c-tint)))' };
const wine = { fill: 'rgb(var(--c-wine))' };
const petal = { fill: 'rgb(var(--c-rose))' };

const ART = {
  CNG: <><path d="M7 35V17C7 9 12 5 21 5h15c7 0 11 4 14 12l6 10c1 2 1 3 1 8z" fill="currentColor" /><path d="M12 21v-4c0-5 3-8 9-8h5v12zM30 9h6c5 0 8 4 10 12H30z" {...pane} /><path d="M7 25h48l1 3H7z" {...petal} /><Wheel x={17} /><Wheel x={48} /></>,
  Rickshaw: <><Spokes x={17} r={10} /><Spokes x={53} r={9} /><path d="M17 31h22l12-15M39 31 34 19M29 19h9M48 14l7-2" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /><path d="M6 24C3 11 11 3 26 6l-7 18z" {...wine} /><path d="M9 12c4 2 8 3 14 2M7 18c5 1 9 2 14 1" fill="none" stroke="rgb(var(--c-petal))" strokeWidth="1.2" /><path d="M6 24h20v4H8z" fill="currentColor" /></>,
  Bus: <><path d="M4 10c0-3 2-5 5-5h46c3 0 5 2 5 5v25H4z" fill="currentColor" /><path d="M8 10h9v9H8zM20 10h9v9h-9zM32 10h9v9h-9zM45 10h12v14H45z" {...pane} /><path d="M4 24h38v3H4z" {...petal} /><Wheel x={15} /><Wheel x={48} /></>,
  'Ride app': <><path d="M3 35v-7c0-3 2-5 5-5l5-1 7-8c1-2 3-3 6-3h12c3 0 5 1 7 3l7 8 6 1c3 1 4 3 4 6v6z" fill="currentColor" /><path d="m18 22 5-6c1-1 2-2 4-2h4v8zM35 14h3c2 0 3 1 4 2l5 6H35z" {...pane} /><path d="M32 13c-1-4-6-6-6-9a6 6 0 0 1 12 0c0 3-5 5-6 9z" transform="translate(0 2)" {...wine} stroke="#fff" strokeWidth="1.4" /><Wheel x={16} /><Wheel x={48} /></>,
  Car: <><path d="M3 35v-7c0-3 2-5 5-5l5-1 7-9c1-2 3-3 6-3h12c3 0 5 1 7 3l7 9 6 1c3 1 4 3 4 6v6z" fill="currentColor" /><path d="m18 22 5-7c1-1 2-2 4-2h4v9zM35 13h3c2 0 3 1 4 2l5 7H35z" {...pane} /><path d="M57 26h5v3h-5z" {...petal} /><Wheel x={16} /><Wheel x={48} /></>,
};

/** value is what the server stores. */
export const VEHICLES = [
  { value: 'CNG Auto', label: 'CNG' },
  { value: 'Rickshaw', label: 'Rickshaw' },
  { value: 'Bus / Local Shuttle', label: 'Bus' },
  { value: 'Uber / Pathao Car', label: 'Ride app' },
  { value: 'Taxi / Private Car', label: 'Car' },
];

export const vehicleLabel = (value) => VEHICLES.find((vehicle) => vehicle.value === value)?.label || value;

/** value: the server's name. Anything unknown is drawn as a car. */
export const VehicleArt = ({ value, className }) => (
  <svg viewBox="0 0 64 42" className={className} aria-hidden="true">
    {ART[vehicleLabel(value)] || ART.Car}
  </svg>
);
