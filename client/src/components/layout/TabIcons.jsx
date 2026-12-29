import React from 'react';

// The current tab shows its icon filled in; the others are outlines from lucide. Same shapes, same 24px grid.
const Solid = ({ children, className }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);
// What is cut out of the filled shape.
const CUT = { fill: 'none', stroke: 'rgb(var(--c-surface))' };

export const HomeSolid = (props) => (
  <Solid {...props}>
    <path d="M3 10a2 2 0 0 1 .7-1.5l7-6a2 2 0 0 1 2.6 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <path d="M9.4 21v-6a1 1 0 0 1 1-1h3.2a1 1 0 0 1 1 1v6z" fill="rgb(var(--c-surface))" stroke="none" />
  </Solid>
);

export const CarSolid = (props) => (
  <Solid {...props}>
    <path d="m21 8-2 2M3 8l2 2M5 18v2M19 18v2" />
    <path d="M5 10h14l-1.5-3.7A2 2 0 0 0 15.6 5H8.4a2 2 0 0 0-1.9 1.3z" />
    <rect x="3" y="10" width="18" height="8" rx="2" />
    <path d="M5.5 10.2h13" {...CUT} strokeWidth="1.75" />
    <path d="M7 14.2h.01M17 14.2h.01" {...CUT} strokeWidth="2.75" />
  </Solid>
);

export const DangerSolid = (props) => (
  <Solid {...props}>
    <path d="m21.7 18-8-14a2 2 0 0 0-3.5 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3" />
    <path d="M12 9v4M12 17h.01" {...CUT} strokeWidth="2.25" />
  </Solid>
);

export const BellSolid = (props) => (
  <Solid {...props}>
    <path d="M10.3 21a2 2 0 0 0 3.4 0" fill="none" />
    <path d="M3.3 15.3A1 1 0 0 0 4 17h16a1 1 0 0 0 .7-1.7C19.4 14 18 12.5 18 8A6 6 0 0 0 6 8c0 4.5-1.4 6-2.7 7.3" />
  </Solid>
);
