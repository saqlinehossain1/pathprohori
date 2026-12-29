import React, { useEffect, useRef, useState } from 'react';
import { Check, Search, X } from 'lucide-react';
import { FILTERS } from '../../hooks/useIncidents';
import { cn } from '../../utils/cn';
import { fieldClass } from '../common/Input';

const PRESS = 'cursor-pointer transition-transform duration-quick ease-settle active:scale-[0.96]';

/** Search takes the place of the filters while it is open, so both fit one line. */
export const DangerFilters = ({ filter, setFilter, text, setText, hasLocation }) => {
  const [isSearching, setIsSearching] = useState(Boolean(text));
  const field = useRef(null);
  const chips = useRef(null);

  useEffect(() => {
    if (isSearching) field.current?.focus();
  }, [isSearching]);

  // "Show all" clears the text from outside; an empty search field then only stands in the way.
  const typed = useRef(text);
  useEffect(() => {
    if (typed.current && !text) setIsSearching(false);
    typed.current = text;
  }, [text]);

  // The chosen filter is never hidden past the edge.
  useEffect(() => {
    const on = chips.current?.querySelector('[aria-pressed=true]');
    if (on) chips.current.scrollLeft = on.offsetLeft - (chips.current.offsetWidth - on.offsetWidth) / 2;
  }, [filter, isSearching]);

  if (isSearching) {
    return (
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" aria-hidden="true" />
        <input
          ref={field}
          value={text}
          onChange={(event) => {
            typed.current = event.target.value;
            setText(event.target.value);
          }}
          aria-label="Search dangers"
          placeholder="Search a place or danger"
          enterKeyHint="search"
          autoComplete="off"
          className={cn(fieldClass, 'pl-12 pr-14')}
        />
        <button
          type="button"
          aria-label="Close search"
          onClick={() => {
            setText('');
            setIsSearching(false);
          }}
          className="absolute right-1 top-1/2 grid h-11 w-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <div ref={chips} role="group" aria-label="Show" className="relative -mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none]">
      <button
        type="button"
        aria-label="Search dangers"
        onClick={() => setIsSearching(true)}
        className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-full bg-surface shadow-raise', PRESS)}
      >
        <Search className="h-5 w-5" aria-hidden="true" />
      </button>
      {Object.entries(FILTERS)
        .filter(([key]) => key !== 'near' || hasLocation)
        .map(([key, { label }]) => {
          const isOn = filter === key;
          return (
            <button
              key={key}
              type="button"
              aria-pressed={isOn}
              onClick={() => setFilter(key)}
              className={cn('flex min-h-touch shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-small font-semibold shadow-raise', PRESS, isOn ? 'bg-primary text-primary-on' : 'bg-surface')}
            >
              {isOn && <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />}
              {label}
            </button>
          );
        })}
    </div>
  );
};

export default DangerFilters;
