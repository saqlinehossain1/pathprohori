import React, { useEffect, useState } from 'react';
import { CarFront, Check, ChevronDown, Clock, Image, LocateOff, MapPin, Navigation, Phone, Radio } from 'lucide-react';
import { usePlaceName } from '../../hooks/usePlaceName';
import { isAlarm } from '../../hooks/useAlerts';
import { ago } from '../../utils/ago';
import { cn } from '../../utils/cn';
import Modal from '../common/Modal';
import EvidenceLockerViewer from '../emergency/EvidenceLockerViewer';
import { Face } from '../home/HomeParts';
import { AlertSign, KINDS } from './alertKinds';

// Older than this, a position is shown as "last seen", not as live.
const LIVE_FOR_MS = 3 * 60 * 1000;
const PRESS = 'cursor-pointer transition-transform duration-quick ease-settle active:scale-[0.96]';
const ACTION = cn('flex min-h-control w-full min-w-0 items-center justify-center gap-2 rounded-control px-3 text-center font-bold', PRESS);
const mapLink = (at) => `https://www.google.com/maps/search/?api=1&query=${at.join(',')}`;
const outside = { target: '_blank', rel: 'noopener noreferrer' };

export const New = () => (
  <span className="ml-1.5 inline-block rounded-full bg-primary px-2 align-middle text-small font-bold leading-5 text-primary-on">New</span>
);

const getSeen = ({ isActive, seenAt }, now) => {
  if (!isActive) return '';
  if (!seenAt) return 'The last place their phone sent';
  return now - seenAt < LIVE_FOR_MS ? `Updated ${ago(seenAt, now)}` : `Last seen here ${ago(seenAt, now)}`;
};

/** Where and in what. */
export const Facts = ({ alert, now }) => {
  const place = usePlaceName(alert.at);
  const seen = alert.at && getSeen(alert, now);
  const isOld = alert.isActive && alert.at && !(now - alert.seenAt < LIVE_FOR_MS);
  const PlaceIcon = !alert.at ? LocateOff : isOld ? Clock : MapPin;
  return (
    <div className="space-y-2">
      {alert.subject && <p className="break-words font-semibold">{alert.subject}</p>}
      <p className="flex gap-2">
        <PlaceIcon className="mt-0.5 h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
        <span className="min-w-0">
          <span className="line-clamp-2 break-words">{alert.at ? place || 'Place on the map' : 'Their phone sent no location'}</span>
          {seen && <span className="block text-small text-muted">{seen}</span>}
        </span>
      </p>
      {(alert.ride || alert.plate) && (
        <p className="flex gap-2">
          <CarFront className="mt-0.5 h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
          <span className="min-w-0 break-words">
            {alert.ride}{' '}
            {alert.plate && (
              <b className="inline-block max-w-full break-words rounded-md border-2 border-[rgb(16_24_44)] bg-white px-1.5 text-small tracking-wide text-[rgb(16_24_44)]">{alert.plate}</b>
            )}
          </span>
        </p>
      )}
    </div>
  );
};

/** What the one large button does. Someone who may be forced is not called: their phone may be in the wrong hands. */
const getMain = ({ kind, isActive, person, at }) => {
  if (kind === 'forced' && isActive) return '999';
  if (person.phone) return 'call';
  if (at) return 'map';
  return isActive && KINDS[kind].level === 'alarm' ? '999' : null;
};

/** The one large button. In the card of an active alert it comes before the facts, so no phone is too small to show it. */
export const MainAction = ({ alert }) => {
  const main = getMain(alert);
  if (!main) return null;
  if (main === '999') return <a href="tel:999" className={cn(ACTION, 'bg-sos text-sos-on')}><Phone className="h-5 w-5 shrink-0" aria-hidden="true" />Call 999</a>;
  if (main === 'call') {
    return (
      <a href={`tel:${alert.person.phone}`} aria-label={`Call ${alert.person.name}`} className={cn(ACTION, 'bg-primary text-primary-on')}>
        <Phone className="h-5 w-5 shrink-0" aria-hidden="true" />
        <span className="truncate">Call {alert.person.name}</span>
      </a>
    );
  }
  return <a href={mapLink(alert.at)} {...outside} className={cn(ACTION, 'bg-primary text-primary-on')}><Navigation className="h-5 w-5 shrink-0" aria-hidden="true" />See where they are</a>;
};

const Small = ({ icon: Icon, as: Tag = 'a', className, children, ...props }) => (
  <Tag className={cn('flex min-h-touch items-center gap-2 font-bold text-primary', PRESS, className)} {...props}>
    <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
    {children}
  </Tag>
);

/** The quieter actions. onFinish only while the alert is active. */
export const MoreActions = ({ alert, onFinish, isFinishing }) => {
  const [showEvidence, setShowEvidence] = useState(false);
  const main = getMain(alert);
  const alarm = isAlarm(alert);
  return (
    <>
      <div className="flex flex-wrap gap-x-6 empty:hidden">
        {alarm && alert.isActive && main !== '999' && <Small icon={Phone} href="tel:999" className="text-danger">Call 999</Small>}
        {alert.at && main !== 'map' && <Small icon={Navigation} href={mapLink(alert.at)} {...outside}>Open map</Small>}
        {alarm && <Small as="button" type="button" icon={Image} onClick={() => setShowEvidence(true)}>Photos and sound</Small>}
        {alert.isActive && alert.trackingToken && <Small icon={Radio} href={`/track/${alert.trackingToken}`} {...outside}>Live page</Small>}
        {onFinish && (
          <Small as="button" type="button" icon={Check} disabled={isFinishing} onClick={onFinish}>
            {isFinishing ? 'Saving' : 'It is over'}
          </Small>
        )}
      </div>
      <Modal isOpen={showEvidence} onClose={() => setShowEvidence(false)} title="Photos and sound">
        <EvidenceLockerViewer emergencyId={alert.raw.emergencyId || alert.id} isLive={alert.isActive} />
      </Modal>
    </>
  );
};

/** An alert that asks for nothing any more: a quiet row that opens. */
export const AlertRow = ({ alert, now, isOpen, onToggle }) => {
  const { said } = KINDS[alert.kind];
  // Keeps "New" on the row while it is being read.
  const [wasNew, setWasNew] = useState(alert.isNew);
  useEffect(() => {
    if (!isOpen) setWasNew(alert.isNew);
  }, [isOpen, alert.isNew]);
  return (
    <li>
      <button type="button" aria-expanded={isOpen} onClick={onToggle} className="flex min-h-[72px] w-full cursor-pointer items-center gap-3 px-4 py-2.5 text-left active:bg-tint">
        <span className="relative shrink-0">
          <Face name={alert.person.name} photo={alert.person.photo} className="h-11 w-11" />
          <AlertSign alert={{ ...alert, isActive: false }} className="!absolute -bottom-1.5 -right-2 h-7 w-7 rounded-full bg-surface" />
        </span>
        <span className="min-w-0 flex-1">
          <span className={cn('line-clamp-3 break-words pt-0.5', wasNew ? 'font-bold' : 'font-medium')}>
            {alert.person.name} {said}
            {wasNew && <New />}
          </span>
          <span className="block truncate text-small text-muted">{[ago(alert.time, now), alert.subject || alert.ride].filter(Boolean).join(' · ')}</span>
        </span>
        <ChevronDown className={cn('h-5 w-5 shrink-0 text-muted transition-transform duration-move', isOpen && 'rotate-180')} aria-hidden="true" />
      </button>
      {isOpen && (
        <div className="animate-rise space-y-3 px-4 pb-3">
          <Facts alert={{ ...alert, isActive: false }} now={now} />
          <MainAction alert={{ ...alert, isActive: false }} />
          <MoreActions alert={{ ...alert, isActive: false }} />
        </div>
      )}
    </li>
  );
};
