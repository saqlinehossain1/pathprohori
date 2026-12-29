import React, { useId, useState } from 'react';
import { ArrowDownUp, Check, ChevronDown, Clock, History, Minus, Plus } from 'lucide-react';
import { cn } from '../../utils/cn';
import { formatClock, formatDay, formatMinutes, joinNames } from '../../utils/format';
import Input from '../common/Input';
import PhotoField from '../common/PhotoField';
import { InfoTile, Row, RowList, TileGrid, Faces } from '../home/HomeParts';
import { VEHICLES, VehicleArt } from './vehicles';

const PRESS = 'cursor-pointer transition-transform duration-quick ease-settle active:scale-[0.96]';
const CARD = 'rounded-sheet bg-surface shadow-raise';
const MINUTES = { step: 5, min: 5, max: 300 };

/** From and to on the blue card, joined by the road between them. */
const Places = ({ from, to, fromHint, onChoose, onSwap }) => {
  const line = (side, label, name, empty) => (
    <button type="button" onClick={() => onChoose(side)} className="flex min-h-[56px] w-full min-w-0 cursor-pointer flex-col justify-center text-left">
      <span className="block text-small text-deep-muted">{label}</span>
      <span className="block w-full truncate font-bold">{name || empty}</span>
    </button>
  );
  return (
    <div className="surface-deep streets flex items-stretch gap-3 overflow-hidden rounded-sheet px-4 py-2 shadow-float">
      <span className="flex w-6 shrink-0 flex-col items-center py-5" aria-hidden="true">
        <span className="h-4 w-4 shrink-0 rounded-full border-4 border-deep-on" />
        <span className="my-1.5 flex-1 border-l-2 border-dashed border-deep-on/60" />
        <svg viewBox="0 0 36 46" className="h-7 shrink-0">
          <path d="M18 44C15 38 3 28 3 17a15 15 0 0 1 30 0c0 11-12 21-15 27Z" fill="rgb(var(--c-petal))" />
          <circle cx="18" cy="17" r="5.5" fill="rgb(var(--c-wine))" />
        </svg>
      </span>
      <div className="min-w-0 flex-1 divide-y divide-deep-on/20">
        {line('from', 'From', from?.name, fromHint)}
        {line('to', 'To', to?.name, 'Where are you going?')}
      </div>
      {from && to && (
        <button type="button" aria-label="Swap start and destination" onClick={onSwap} className={cn('grid h-12 w-12 shrink-0 place-items-center self-center rounded-full bg-deep-on/15', PRESS)}>
          <ArrowDownUp className="h-5 w-5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
};

const VehicleStrip = ({ value, onChange }) => (
  <div role="group" aria-label="What are you riding in?" className="-mx-4 flex snap-x gap-2.5 overflow-x-auto px-4 py-1.5 [scrollbar-width:none]">
    {VEHICLES.map((vehicle) => {
      const on = vehicle.value === value;
      return (
        <button
          key={vehicle.value}
          type="button"
          aria-pressed={on}
          onClick={() => onChange(vehicle.value)}
          style={on ? { '--pane': 'rgb(var(--c-tint))' } : undefined}
          className={cn(
            'relative flex w-[92px] shrink-0 snap-center flex-col items-center justify-center gap-1.5 rounded-control bg-surface px-2 py-2.5 text-small',
            PRESS,
            on ? 'font-bold shadow-[inset_0_0_0_2.5px_rgb(var(--c-primary))]' : 'font-semibold shadow-raise'
          )}
        >
          <VehicleArt value={vehicle.value} className="h-9 w-auto text-primary" />
          {vehicle.label}
          {on && (
            <span className="absolute right-1.5 top-1.5 grid h-5 w-5 place-items-center rounded-full bg-primary text-primary-on">
              <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
            </span>
          )}
        </button>
      );
    })}
  </div>
);

const Minutes = ({ value, now, onChange }) => {
  const button = (label, Icon, next, disabled) => (
    <button type="button" aria-label={label} disabled={disabled} onClick={() => onChange(next)} className={cn('grid h-12 w-12 shrink-0 place-items-center rounded-full bg-tint text-primary disabled:opacity-40', PRESS)}>
      <Icon className="h-5 w-5" aria-hidden="true" />
    </button>
  );
  return (
    <div className={cn(CARD, 'flex items-center gap-3 p-4')}>
      <p className="min-w-0 flex-1 tabular-nums" aria-live="polite">
        <span className="block text-lead font-bold">{formatMinutes(value)}</span>
        <span className="block text-small text-muted">There by {formatClock(now + value * 60000)}</span>
      </p>
      {button('5 minutes less', Minus, value - MINUTES.step, value <= MINUTES.min)}
      {button('5 minutes more', Plus, value + MINUTES.step, value >= MINUTES.max)}
    </div>
  );
};

const Details = ({ form, change, names }) => {
  const [isOpen, setIsOpen] = useState(false);
  const id = useId();
  const field = (key) => ({ value: form[key], onChange: (event) => change({ [key]: event.target.value }) });
  const added = [form.numberPlate.trim(), form.photoUrl && 'photo added'].filter(Boolean).join(', ');
  return (
    <div className={CARD}>
      <button type="button" aria-expanded={isOpen} aria-controls={id} onClick={() => setIsOpen(!isOpen)} className="flex min-h-[68px] w-full cursor-pointer items-center gap-3 rounded-sheet px-4 text-left">
        <span className="min-w-0 flex-1">
          <span className="block font-bold">Plate and photo</span>
          <span className="block truncate text-small text-muted">{added || (names ? `Optional. Helps ${names} find you.` : 'Optional. Helps people find you.')}</span>
        </span>
        <ChevronDown className={cn('h-5 w-5 shrink-0 text-muted transition-transform duration-move', isOpen && 'rotate-180')} aria-hidden="true" />
      </button>
      {/* Stays in place while closed, so a photo on its way is not lost. */}
      <div id={id} hidden={!isOpen} className="space-y-4 px-4 pb-4">
        <Input label="Number plate" placeholder="ঢাকা মেট্রো-থ ১৪-২৭৩৬" autoComplete="off" {...field('numberPlate')} />
        <PhotoField url={form.photoUrl} onChange={(photoUrl) => change({ photoUrl })} label="Add a photo of the vehicle" alt="The vehicle" withoutIt="start without it" />
        <Input label="Vehicle colour" placeholder="Green" {...field('vehicleColor')} />
        <Input label="About the driver" placeholder="Blue shirt, beard" {...field('driverDescription')} />
      </div>
    </div>
  );
};

/** What to fill in before a ride: where, in what, how long. Everything else is optional and says so. */
export const RideForm = ({ form, change, from, fromHint, recent, guardians, now, onChoose, onSwap, onOpenHistory, onAddGuardian }) => {
  const names = guardians.map((guardian) => guardian.name || guardian.email || 'Guardian');
  const nameList = names.length ? joinNames(names) : '';
  return (
    <>
      <h1 className="sr-only">Start a ride</h1>
      <Places from={from} to={form.to} fromHint={fromHint} onChoose={onChoose} onSwap={onSwap} />
      {form.to ? (
        <>
          <VehicleStrip value={form.vehicleType} onChange={(vehicleType) => change({ vehicleType })} />
          <Minutes value={form.minutes} now={now} onChange={(minutes) => change({ minutes })} />
          <Details form={form} change={change} names={nameList} />
          {names.length > 0 ? (
            <div className="flex items-center gap-3 px-1 py-1">
              <Faces people={guardians.map((guardian, index) => ({ name: names[index], photo: guardian.avatarUrl }))} />
              <p className="min-w-0 break-words text-small text-muted">{nameList} can follow this ride</p>
            </div>
          ) : (
            <button type="button" onClick={onAddGuardian} className="min-h-touch cursor-pointer px-1 text-left text-small font-bold text-primary underline underline-offset-4">
              Nobody can follow this ride yet. Add a guardian
            </button>
          )}
        </>
      ) : (
        <>
          {recent.length > 0 && <h2 className="px-1 pt-1 text-small font-semibold text-muted">Go again</h2>}
          <TileGrid>
            {recent.map(({ destination, destinationCoords, minutes, completedAt }) => (
              <InfoTile
                key={destination}
                icon={Clock}
                title={destination}
                detail={`About ${formatMinutes(minutes)} ${formatDay(completedAt, now)}`}
                onOpen={() => onChoose('to', { name: destination, coords: destinationCoords, minutes })}
              />
            ))}
          </TileGrid>
          <RowList>
            <Row icon={History} title="Past rides" detail="Each one is deleted after 48 hours" onOpen={onOpenHistory} />
          </RowList>
        </>
      )}
    </>
  );
};

export default RideForm;
