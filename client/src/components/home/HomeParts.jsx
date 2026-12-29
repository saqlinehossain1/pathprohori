import React, { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from '../../utils/cn';
import Skeleton from '../common/Skeleton';

const TONES = {
  plain: 'bg-tint text-primary',
  hazard: 'sheen bg-hazard text-hazard-on',
  sos: 'sheen bg-sos text-sos-on',
};

const Tile = ({ icon: Icon, tone = 'plain', className = 'h-10 w-10' }) => (
  <span className={cn('grid shrink-0 place-items-center rounded-control shadow-[inset_0_1px_0_var(--edge-light)]', TONES[tone], className)}>
    <Icon className="h-[22px] w-[22px]" aria-hidden="true" />
  </span>
);

/** The answer to "how am I right now". It is the page heading. */
export const StatusHead = ({ icon, tone, title, detail, isLoading, compact }) =>
  isLoading ? (
    <div role="status" className="w-48 py-0.5">
      <span className="sr-only">Loading</span>
      <Skeleton className="h-6 w-44" />
      <Skeleton className="mt-2 w-32" />
    </div>
  ) : (
    <div className="flex items-start gap-3">
      <Tile icon={icon} tone={tone} className={compact ? undefined : 'h-12 w-12'} />
      <div className="min-w-0" aria-live="polite">
        <h1 className={cn('break-words', compact ? 'line-clamp-2 text-lead' : 'text-title')}>{title}</h1>
        {detail && <p className="break-words text-small text-muted">{detail}</p>}
      </div>
    </div>
  );

const Switch = ({ on }) => (
  <span className={cn('relative h-8 w-[52px] shrink-0 rounded-full border-2', on ? 'border-primary bg-primary' : 'border-edge bg-surface')} aria-hidden="true">
    <span className={cn('absolute top-1/2 h-5 w-5 -translate-y-1/2 rounded-full transition-[left] duration-quick ease-settle', on ? 'left-[24px] bg-primary-on' : 'left-1 bg-edge')} />
  </span>
);

/**
 * One line in the panel. With onOpen it is a button; without, plain information.
 * The arrow means "opens something": isAction leaves it out, and on (true or false) shows a switch instead.
 */
export const Row = ({ icon, tone, title, detail, onOpen, isAction, on }) => {
  const isSwitch = on !== undefined;
  const Tag = onOpen ? 'button' : 'div';
  return (
    <li className="border-b border-line first:rounded-t-sheet last:rounded-b-sheet last:border-0">
      <Tag
        {...(onOpen && { type: 'button', onClick: onOpen })}
        {...(isSwitch && { role: 'switch', 'aria-checked': on })}
        className={cn('flex min-h-[64px] w-full items-center gap-3 rounded-[inherit] px-3 py-2 text-left transition-colors duration-quick', onOpen && 'group cursor-pointer hover:bg-tint/50 active:bg-tint')}
      >
        <Tile icon={icon} tone={tone} />
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 break-words font-semibold">{title}</span>
          {detail && <span className="block break-words text-small text-muted">{detail}</span>}
        </span>
        {isSwitch && <Switch on={on} />}
        {onOpen && !isAction && !isSwitch && <ChevronRight className="h-5 w-5 shrink-0 text-muted transition-transform duration-quick ease-settle group-hover:translate-x-1 group-active:translate-x-1" aria-hidden="true" />}
      </Tag>
    </li>
  );
};

/** Rows on one raised ground. */
export const RowList = ({ title, children }) => (
  <section>
    {title && <h2 className="mb-2 text-small font-semibold text-muted">{title}</h2>}
    <ul className="rounded-sheet bg-surface shadow-raise empty:hidden">{children}</ul>
  </section>
);

const TILE_LOOKS = { plain: 'bg-surface', petal: 'bg-logo-petal', hazard: 'bg-hazard/25' };

/** A short thing with its own card. An odd last one takes the full width. */
export const InfoTile = ({ icon: Icon, look = 'plain', top, title, detail, onOpen }) => (
  <button
    type="button"
    onClick={onOpen}
    className={cn(
      'flex min-h-[128px] cursor-pointer flex-col items-start rounded-sheet p-4 text-left shadow-raise transition-transform duration-quick ease-settle active:scale-[0.96]',
      TILE_LOOKS[look]
    )}
  >
    {top || <Icon className={cn('h-6 w-6 shrink-0', look === 'plain' ? 'text-primary' : 'text-ink')} aria-hidden="true" />}
    <span className="mt-auto w-full pt-3">
      <span className="line-clamp-2 break-words font-bold">{title}</span>
      <span className="block break-words text-small text-muted">{detail}</span>
    </span>
  </button>
);

export const TileGrid = ({ children }) => (
  <div className="grid grid-cols-2 gap-3 empty:hidden [&>:last-child:nth-child(odd)]:col-span-2">{children}</div>
);

/** A person's photo, or their first letter while it loads, when it fails and when there is none. */
export const Face = ({ name, photo, className = '' }) => {
  const [failed, setFailed] = useState(null);
  return (
    <span
      aria-hidden="true"
      className={cn('relative grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full border-2 border-logo-petal bg-logo-wine font-bold text-logo-petal', className)}
    >
      {[...name][0]?.toUpperCase()}
      {photo && failed !== photo && <img src={photo} alt="" onError={() => setFailed(photo)} className="absolute inset-0 h-full w-full object-cover object-[50%_25%]" />}
    </span>
  );
};

/** people: [{ name, photo }], for those who are told. */
export const Faces = ({ people }) => (
  <span className="flex shrink-0" aria-hidden="true">
    {people.slice(0, 3).map((person, index) => (
      <Face key={`${person.name}-${index}`} {...person} className={cn(index % 2 && 'bg-surface text-logo-wine', index && '-ml-3')} />
    ))}
  </span>
);

export const LoadingRows = () => (
  <div className="space-y-3">
    <Skeleton className="h-36 rounded-sheet" />
    <div className="grid grid-cols-2 gap-3">
      <Skeleton className="h-32 rounded-sheet" />
      <Skeleton className="h-32 rounded-sheet" />
    </div>
  </div>
);
