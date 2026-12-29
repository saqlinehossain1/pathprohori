import React from 'react';
import { MapPin } from 'lucide-react';
import Button from './Button';
import Skeleton from './Skeleton';

export const PlaceRow = ({ icon: Icon = MapPin, title, detail, onOpen }) => (
  <li>
    <button type="button" onClick={onOpen} className="flex min-h-[64px] w-full cursor-pointer items-center gap-3 px-3 py-2 text-left active:bg-tint">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-control bg-tint text-primary">
        <Icon className="h-[22px] w-[22px]" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-bold">{title}</span>
        {detail && <span className="block truncate text-small text-muted">{detail}</span>}
      </span>
    </button>
  </li>
);

/** What usePlaceSearch found, as rows of a list. */
export const PlaceResults = ({ search, onPick }) => (
  <>
    {search.places.map((place) => (
      <PlaceRow key={place.id} title={place.title} detail={place.detail} onOpen={() => onPick(place)} />
    ))}
    {search.status === 'loading' &&
      [0, 1, 2].map((row) => (
        <li key={row} className="flex min-h-[64px] items-center gap-3 px-3">
          <Skeleton className="h-10 w-10 rounded-control" />
          <Skeleton className="h-5 w-40" />
          {row === 0 && <span role="status" className="sr-only">Searching</span>}
        </li>
      ))}
    {search.status === 'ready' && !search.places.length && (
      <li role="status" className="p-4 text-muted">No place found. Try another spelling, or pick it on the map.</li>
    )}
    {search.status === 'failed' && (
      <li role="alert" className="flex items-center gap-2 py-2 pl-4 pr-2">
        <span className="min-w-0 flex-1">Search did not work. Check your connection.</span>
        <Button type="button" variant="ghost" size="sm" onClick={search.retry}>Try again</Button>
      </li>
    )}
  </>
);
