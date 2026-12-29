import L from 'leaflet';

/** Where the ride ends: the pin from the logo, so no other mark on the map looks like it. Its tip is the place. */
export const endPin = L.divIcon({
  className: '',
  iconSize: [36, 46],
  iconAnchor: [18, 44],
  html: '<svg viewBox="0 0 36 46" width="36" height="46" aria-hidden="true"><path d="M18 44C15 38 3 28 3 17a15 15 0 0 1 30 0c0 11-12 21-15 27Z" fill="rgb(130 38 69)" stroke="#fff" stroke-width="3"/><circle cx="18" cy="17" r="5.5" fill="#fff"/></svg>',
});

/** Lets the route draw itself once. Goes with the class draw-route. */
export const drawRoute = { add: ({ target }) => target.getElement()?.setAttribute('pathLength', 1) };
