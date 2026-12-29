import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ChevronDown, ChevronRight, FileDown, Map as MapIcon, MessageCircle, Pencil, Trash2, Users, X } from 'lucide-react';
import { cn } from '../../utils/cn';
import { ago } from '../../utils/ago';
import { formatDistance } from '../../utils/format';
import { DangerSign, LEVELS } from './dangerKinds';

const PRESS = 'cursor-pointer transition-transform duration-quick ease-settle active:scale-[0.96]';
const MINUTE = 60000;

export const timeLeft = (expiresAt, now) => {
  const minutes = Math.max(1, Math.round((new Date(expiresAt) - now) / MINUTE));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.round(minutes / 60);
  return hours < 48 ? `${hours} h` : `${Math.round(hours / 24)} days`;
};

/** Confirming keeps the list true, so it is one tap. */
export const Votes = ({ danger, onVote }) => (
  <div role="group" aria-label="Is it still there?">
    <p className="text-small font-semibold">Is it still there?</p>
    <div className="mt-2 grid grid-cols-2 gap-2.5">
      {[['up', 'Yes', danger.yes, Check], ['down', 'No', danger.no, X]].map(([type, label, count, Icon]) => {
        const isMine = danger.myVote === type;
        return (
          <button
            key={type}
            type="button"
            aria-pressed={isMine}
            onClick={() => onVote(type)}
            className={cn('flex min-h-[48px] items-center justify-center gap-2 rounded-control font-bold', PRESS, isMine ? 'bg-primary text-primary-on' : 'bg-tint text-primary')}
          >
            <Icon className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" />
            {label}
            <span className="font-semibold tabular-nums">{count}</span>
          </button>
        );
      })}
    </div>
  </div>
);

export const Tool = ({ icon: Icon, children, isBusy, ...props }) => (
  <button type="button" disabled={isBusy} className={cn('flex min-h-touch items-center gap-2 font-bold text-primary disabled:opacity-50', PRESS)} {...props}>
    <Icon className="h-5 w-5" aria-hidden="true" />
    {children}
  </button>
);

/** One danger beside the road: its sign, a card, and the rest of it when opened. */
export const DangerRow = ({ danger, now, isOpen, onToggle, onVote, onShowMap, onEdit, onDelete, onPdf }) => {
  const box = useRef(null);
  const [isPhotoBroken, setIsPhotoBroken] = useState(false);
  const { _id: id, title, level, metres, at, locationName, description, imageUrl, comments, expiresAt } = danger;
  const panelId = `danger-${id}`;
  const talk = comments?.length || 0;

  useEffect(() => {
    if (isOpen) box.current?.scrollIntoView({ block: 'nearest' });
  }, [isOpen]);

  return (
    <li ref={box} className="relative scroll-m-4 pl-[68px]">
      {/* The card's own button does the same, so this one is for fingers only. */}
      <button type="button" tabIndex={-1} aria-hidden="true" onClick={onToggle} className="absolute left-2 top-3 cursor-pointer">
        <DangerSign level={level} title={title} />
      </button>
      <div className="rounded-sheet bg-surface shadow-raise">
        <h2>
          <button
            type="button"
            aria-expanded={isOpen}
            aria-controls={isOpen ? panelId : undefined}
            onClick={onToggle}
            className="flex min-h-[80px] w-full cursor-pointer items-center gap-3 rounded-sheet px-3 py-3 text-left active:bg-tint"
          >
            <span className="min-w-0 flex-1">
              <span className={cn('break-words font-bold', isOpen ? 'block' : 'line-clamp-2')}>{title}</span>
              <span className="mt-0.5 block text-small font-normal text-muted">
                <b className="font-bold text-ink">{LEVELS[level]}</b>
                {metres !== null && <> · <span className="whitespace-nowrap tabular-nums">{formatDistance(metres)}</span></>}
                {' · '}
                <span className="whitespace-nowrap tabular-nums">{ago(danger.createdAt, now)}</span>
              </span>
              <span className={cn('block break-words text-small font-normal text-muted', !isOpen && 'truncate')}>
                {!isOpen && `${danger.yes} confirmed · `}
                {locationName}
              </span>
            </span>
            <ChevronDown className={cn('h-5 w-5 shrink-0 text-muted transition-transform duration-move', isOpen && 'rotate-180')} aria-hidden="true" />
          </button>
        </h2>
        {isOpen && (
          <div id={panelId} className="animate-rise space-y-3 px-4 pb-1">
            {description?.trim() && <p className="whitespace-pre-line text-pretty break-words">{description.trim()}</p>}
            {imageUrl && !isPhotoBroken && (
              <a href={imageUrl} target="_blank" rel="noreferrer" aria-label="Open the photo" className="block">
                <img src={imageUrl} alt="" loading="lazy" onError={() => setIsPhotoBroken(true)} className="h-44 w-full rounded-control bg-tint object-cover" />
              </a>
            )}
            <ul className="space-y-1.5 text-small text-muted">
              {danger.isConfirmed && (
                <li className="flex items-center gap-1.5 font-semibold text-primary">
                  <Users className="h-[18px] w-[18px]" aria-hidden="true" />
                  Confirmed by many people
                </li>
              )}
              {expiresAt && <li>Goes away in {timeLeft(expiresAt, now)}</li>}
            </ul>
            <Votes danger={danger} onVote={onVote} />
            <div className="flex flex-wrap gap-x-6">
              {at && <Tool icon={MapIcon} onClick={onShowMap}>See it on the map</Tool>}
              {onEdit && <Tool icon={Pencil} onClick={onEdit}>Edit</Tool>}
              {onDelete && <Tool icon={Trash2} onClick={onDelete}>Delete</Tool>}
              {onPdf && <Tool icon={FileDown} onClick={onPdf}>Save as PDF</Tool>}
            </div>
            <Link to={`/incident/${id}#comments`} className="flex min-h-[52px] items-center gap-2 border-t border-line font-bold text-primary">
              <MessageCircle className="h-5 w-5" aria-hidden="true" />
              <span className="flex-1">{talk ? `${talk} ${talk === 1 ? 'comment' : 'comments'}` : 'Write the first comment'}</span>
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>
    </li>
  );
};

export default DangerRow;
