import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Clock, LocateFixed, Map, PencilLine, Search } from 'lucide-react';
import { usePlaceSearch } from '../../hooks/usePlaceSearch';
import { fieldClass } from '../common/Input';
import PlaceMap from '../common/PlaceMap';
import { PlaceResults, PlaceRow } from '../common/PlaceRows';

const TEXTS = {
  from: { label: 'Choose a start point', placeholder: 'Where do you start?', confirm: 'Start from here' },
  to: { label: 'Choose a destination', placeholder: 'Where are you going?', confirm: 'Go to this place' },
};

/**
 * Covers the page area only, so the bar and SOS stay in reach.
 * onPick gets { name, coords, minutes }. Without coords the place is only a name. null means "where I am".
 */
export const PlaceSearch = ({ side, here, isLocationOff, onAskLocation, mapStart, recent, onPick, onClose }) => {
  const [text, setText] = useState('');
  const [isOnMap, setIsOnMap] = useState(false);
  // Kept from when the page opened, so a new GPS fix does not pull the map away from the finger.
  const [firstCentre] = useState(mapStart);
  const search = usePlaceSearch(isOnMap ? '' : text);
  const field = useRef(null);
  const words = TEXTS[side];
  const typed = text.trim();

  useEffect(() => {
    if (!isOnMap) field.current?.focus();
  }, [isOnMap]);

  const back = () => (isOnMap ? setIsOnMap(false) : onClose());

  return (
    <div
      role="dialog"
      aria-label={words.label}
      onKeyDown={(event) => event.key === 'Escape' && back()}
      className="page-light animate-rise absolute inset-0 z-40 flex flex-col px-4 pt-1"
    >
      <div className="flex items-center gap-1">
        <button
          type="button"
          aria-label="Back"
          onClick={back}
          className="-ml-2 grid h-12 w-12 shrink-0 cursor-pointer place-items-center rounded-full transition-transform duration-quick ease-settle active:scale-[0.96]"
        >
          <ArrowLeft className="h-6 w-6" aria-hidden="true" />
        </button>
        {isOnMap ? (
          <h2 className="text-title">Pick on the map</h2>
        ) : (
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              ref={field}
              value={text}
              onChange={(event) => setText(event.target.value)}
              aria-label="Search a place"
              placeholder={words.placeholder}
              enterKeyHint="search"
              autoComplete="off"
              className={`${fieldClass} pl-12`}
            />
          </div>
        )}
      </div>

      {isOnMap ? (
        <PlaceMap
          className="mt-3 min-h-0 flex-1 overflow-y-auto pb-4"
          start={firstCentre}
          confirmLabel={words.confirm}
          onConfirm={({ address, lat, lng }) => onPick({ name: address, coords: { lat, lng } })}
        />
      ) : (
        <div className="-mx-4 mt-3 min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-6">
          <ul className="divide-y divide-line overflow-hidden rounded-sheet bg-surface shadow-raise">
            {!typed && <PlaceRow icon={Map} title="Pick on the map" onOpen={() => setIsOnMap(true)} />}
            {!typed && side === 'from' && here && (
              <PlaceRow icon={LocateFixed} title="Where I am now" detail={here.name} onOpen={() => onPick(null)} />
            )}
            {!typed && side === 'from' && isLocationOff && (
              <PlaceRow icon={LocateFixed} title="Turn on location" detail="Then your ride starts from where you are" onOpen={onAskLocation} />
            )}
            {!typed &&
              side === 'to' &&
              recent.map(({ destination, destinationCoords, minutes }) => (
                <PlaceRow
                  key={destination}
                  icon={Clock}
                  title={destination}
                  onOpen={() => onPick({ name: destination, coords: destinationCoords, minutes })}
                />
              ))}
            {typed && <PlaceResults search={search} onPick={({ name, coords }) => onPick({ name, coords })} />}
            {typed && search.status !== 'loading' && (
              <PlaceRow icon={PencilLine} title={`Use “${typed}”`} detail="Name only. We cannot check your route." onOpen={() => onPick({ name: typed })} />
            )}
          </ul>
        </div>
      )}
    </div>
  );
};

export default PlaceSearch;
