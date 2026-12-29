import React from 'react';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useRoadRoute } from '../../hooks/useRoadRoute';
import HomeMap from '../home/HomeMap';

const RINGS = { alarm: 'border-sos', warning: 'border-hazard' };
const toPoint = (coords) => (Number.isFinite(coords?.lat) && Number.isFinite(coords?.lng) ? [coords.lat, coords.lng] : undefined);

/** Where they are, the way they came, and the road to where they are going. */
export const RideMap = ({ ride, look, isOld }) => {
  // One finger scrolls the page on a phone; two fingers move the map.
  const hasMouse = useMediaQuery('(pointer: fine)');
  const { startCoords, destinationCoords } = ride.trip;
  const end = toPoint(destinationCoords);
  const road = useRoadRoute(toPoint(startCoords) && startCoords, end && destinationCoords);
  return (
    <HomeMap
      person={{ ...ride.commuter, ring: RINGS[look] }}
      you={ride.trail.at(-1)}
      isLive={look === 'calm' && !isOld}
      isFaded={isOld}
      follow
      canDrag={hasMouse}
      route={ride.trail}
      road={road}
      end={end}
      topInset={36}
      bottomInset={28}
    />
  );
};

export default RideMap;
