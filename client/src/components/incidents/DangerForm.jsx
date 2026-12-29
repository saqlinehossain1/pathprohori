import React, { useEffect, useId, useRef, useState } from 'react';
import { ArrowLeft, ChevronDown, MapPin } from 'lucide-react';
import { useConfirm } from '../../context/FeedbackContext';
import { describePlace } from '../../services/placeNames';
import { cn } from '../../utils/cn';
import { CONNECTION_MESSAGES, getFailureKind } from '../../utils/requestError';
import Button from '../common/Button';
import Input, { fieldClass } from '../common/Input';
import PhotoField from '../common/PhotoField';
import PlaceMap from '../common/PlaceMap';
import { DangerSign, getLevel, KINDS, LEVELS, SEVERITY } from './dangerKinds';

const PRESS = 'cursor-pointer transition-transform duration-quick ease-settle active:scale-[0.96]';
const CARD = 'rounded-sheet bg-surface shadow-raise';
// Hours, and the longest the server keeps a report.
const DURATIONS = { 1: '1 hour', 6: '6 hours', 12: '12 hours', 24: '24 hours', 48: '2 days', 72: '3 days', 168: '7 days' };
const TITLE_LIMIT = 120;

const startFrom = (incident) => ({
  title: incident?.title || '',
  level: incident ? getLevel(incident.severity) : 'medium',
  description: incident?.description?.trim() || '',
  imageUrl: incident?.imageUrl || '',
  placeName: incident?.locationName || '',
  hours: 24,
  place: null, // null means "where I was when I opened this"
});

const KindPicker = ({ onPick }) => (
  <div className="grid min-h-0 flex-1 auto-rows-fr grid-cols-2 gap-3 overflow-y-auto px-4 pb-4 pt-2">
    {KINDS.map(({ name, icon: Icon, level }) => (
      <button key={name} type="button" onClick={() => onPick(name, level)} className={cn(CARD, 'flex min-h-[92px] flex-col items-start justify-between gap-2 p-4 text-left', PRESS)}>
        <Icon className="h-8 w-8 text-primary" aria-hidden="true" />
        <span className="font-bold leading-snug">{name}</span>
      </button>
    ))}
  </div>
);

const LevelPicker = ({ level, title, onChange }) => (
  <fieldset>
    <legend className="mb-2 text-small font-semibold">How bad is it?</legend>
    <div className="grid grid-cols-3 gap-2.5">
      {Object.entries(LEVELS).map(([key, label]) => (
        <button
          key={key}
          type="button"
          aria-pressed={level === key}
          onClick={() => onChange(key)}
          className={cn(
            'flex min-h-[88px] flex-col items-center justify-center gap-1.5 rounded-control px-1 text-small',
            PRESS,
            level === key ? 'bg-tint font-bold shadow-[inset_0_0_0_2.5px_rgb(var(--c-primary))]' : 'font-semibold shadow-[inset_0_0_0_1.5px_rgb(var(--c-line))]'
          )}
        >
          <DangerSign level={key} title={title} className="h-10 w-10" />
          {label}
        </button>
      ))}
    </div>
  </fieldset>
);

/**
 * Report a danger in two taps, or change a report (incident). Covers the page area only, so SOS stays in reach.
 * here: { lat, lng } or null. onSave gets what the server needs and throws when it fails.
 */
export const DangerForm = ({ incident, here, area, onSave, onClose }) => {
  const confirm = useConfirm();
  const [step, setStep] = useState(incident ? 'details' : 'kind'); // 'kind' | 'details' | 'place'
  const [form, setForm] = useState(() => startFrom(incident));
  const [spot, setSpot] = useState(here);
  const [isMoreOpen, setIsMoreOpen] = useState(Boolean(incident));
  const [isPhotoBusy, setIsPhotoBusy] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [titleError, setTitleError] = useState('');
  const [error, setError] = useState('');
  const isBusy = useRef(false); // stops a second tap before the button is off
  const heading = useRef(null);
  const titleField = useRef(null);
  const noteId = useId();
  const change = (part) => setForm((old) => ({ ...old, ...part }));

  // The place stays where the danger was seen, even when the person walks on while writing.
  useEffect(() => {
    if (!spot && here) setSpot(here);
  }, [spot, here]);

  useEffect(() => {
    if (step === 'details' && !incident && !form.title) titleField.current?.focus();
    else heading.current?.focus();
  }, [step]);

  const pickKind = (name, level) => {
    change({ title: name === 'Something else' ? '' : name, level });
    setTitleError('');
    setStep('details');
  };

  const back = async () => {
    if (isSending) return;
    if (step === 'place') return setStep('details');
    if (step === 'details' && !incident) return setStep('kind');
    const isChanged = incident && JSON.stringify(form) !== JSON.stringify(startFrom(incident));
    if (isChanged && !(await confirm({ title: 'Leave without saving?', message: 'Your changes to this report will be lost.', confirmLabel: 'Leave', cancelLabel: 'Keep editing' }))) return;
    onClose();
  };

  const place = form.place || spot;
  const placeLabel = form.place?.name || (spot ? `Here${area ? `, ${area}` : ''}` : 'Choose the place');

  const send = async (event) => {
    event.preventDefault();
    const title = form.title.trim();
    if (!title) {
      setTitleError('Write what it is, such as "Broken manhole cover".');
      titleField.current?.focus();
      return;
    }
    if (!incident && !place) {
      setStep('place');
      return;
    }
    if (isBusy.current) return;
    isBusy.current = true;
    setIsSending(true);
    setError('');
    const note = form.description.trim();
    const fields = { title, description: note, imageUrl: form.imageUrl };
    try {
      if (incident) {
        await onSave({
          ...fields,
          // The server skips an empty text, so a space is what clears it.
          description: note || ' ',
          locationName: form.placeName.trim() || incident.locationName,
          severity: form.level === getLevel(incident.severity) ? incident.severity : SEVERITY[form.level],
        });
      } else {
        await onSave({
          ...fields,
          severity: SEVERITY[form.level],
          locationName: form.place?.name || area || (await describePlace(place.lat, place.lng)),
          latitude: place.lat,
          longitude: place.lng,
          durationHours: form.hours,
          durationSelected: DURATIONS[form.hours],
        });
      }
    } catch (problem) {
      console.error('Danger report was not saved:', problem);
      const reason = CONNECTION_MESSAGES[getFailureKind(problem)] || problem.response?.data?.message || 'Try again.';
      setError(`Your report was not ${incident ? 'saved' : 'sent'}. ${reason}`);
      setIsSending(false);
      isBusy.current = false;
    }
  };

  const headings = { kind: 'What did you see?', details: incident ? 'Edit report' : 'Check and send', place: 'Where is it?' };
  const isReady = incident || place;

  return (
    <div
      role="dialog"
      aria-label={incident ? 'Edit report' : 'Report a danger'}
      onKeyDown={(event) => event.key === 'Escape' && back()}
      className="page-light animate-rise absolute inset-0 z-40 flex flex-col"
    >
      <div className="mx-auto flex min-h-0 w-full max-w-xl flex-1 flex-col">
        <div className="flex shrink-0 items-center gap-1 px-4">
          <button type="button" aria-label="Back" onClick={back} className={cn('-ml-2 grid h-12 w-12 shrink-0 place-items-center rounded-full', PRESS)}>
            <ArrowLeft className="h-6 w-6" aria-hidden="true" />
          </button>
          <h2 ref={heading} tabIndex={-1} className="text-title outline-none">{headings[step]}</h2>
        </div>

        {step === 'kind' && <KindPicker onPick={pickKind} />}

        {step === 'place' && (
          <PlaceMap
            className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-2"
            start={place}
            onConfirm={({ address, lat, lng }) => {
              change({ place: { name: address, lat, lng } });
              setStep('details');
            }}
          />
        )}

        {/* Stays in place behind the map, so a photo on its way is not lost. */}
        {step !== 'kind' && (
          <form onSubmit={send} noValidate className={cn('min-h-0 flex-1 flex-col', step === 'details' ? 'flex' : 'hidden')}>
            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 pb-4 pt-2">
              <div className={cn(CARD, 'space-y-4 p-4')}>
                <Input
                  ref={titleField}
                  label="What is it?"
                  value={form.title}
                  onChange={(event) => {
                    change({ title: event.target.value });
                    setTitleError('');
                  }}
                  error={titleError}
                  placeholder="Broken manhole cover"
                  maxLength={TITLE_LIMIT}
                  autoComplete="off"
                />
                <LevelPicker level={form.level} title={form.title} onChange={(level) => change({ level })} />
              </div>

              {incident ? (
                <div className={cn(CARD, 'p-4')}>
                  <Input label="Name of the place" value={form.placeName} onChange={(event) => change({ placeName: event.target.value })} autoComplete="off" />
                </div>
              ) : (
                <button type="button" onClick={() => setStep('place')} className={cn(CARD, 'flex min-h-[72px] w-full items-center gap-3 px-4 py-2 text-left', PRESS)}>
                  <MapPin className="h-6 w-6 shrink-0 text-primary" aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-small text-muted">Where</span>
                    <span className="line-clamp-2 break-words font-bold">{placeLabel}</span>
                  </span>
                  <span className="font-bold text-primary">{place ? 'Change' : 'Open map'}</span>
                </button>
              )}

              <div className={cn(CARD, 'px-4')}>
                {!incident && (
                  <button type="button" aria-expanded={isMoreOpen} onClick={() => setIsMoreOpen(!isMoreOpen)} className="flex min-h-[68px] w-full cursor-pointer items-center gap-3 text-left">
                    <span className="min-w-0 flex-1">
                      <span className="block font-bold">Photo and more</span>
                      <span className="block text-small text-muted">Optional. Shown for {DURATIONS[form.hours]}.</span>
                    </span>
                    <ChevronDown className={cn('h-5 w-5 shrink-0 text-muted transition-transform duration-move', isMoreOpen && 'rotate-180')} aria-hidden="true" />
                  </button>
                )}
                <div className={cn('space-y-4 pb-4', incident && 'pt-4', !isMoreOpen && 'hidden')}>
                  <PhotoField url={form.imageUrl} onChange={(imageUrl) => change({ imageUrl })} onBusy={setIsPhotoBusy} label="Add a photo" alt="Your photo of the danger" withoutIt="send without it" />
                  <div>
                    <label htmlFor={noteId} className="mb-1.5 block text-small font-semibold">What should others know?</label>
                    <textarea id={noteId} rows={3} value={form.description} onChange={(event) => change({ description: event.target.value })} placeholder="Use the other side of the road" className={cn(fieldClass, 'resize-none')} />
                  </div>
                  {!incident && (
                    <label className="block text-small font-semibold">
                      Show it for
                      <select value={form.hours} onChange={(event) => change({ hours: Number(event.target.value) })} className={cn(fieldClass, 'mt-1.5 cursor-pointer font-normal')}>
                        {Object.entries(DURATIONS).map(([hours, label]) => (
                          <option key={hours} value={hours}>{label}</option>
                        ))}
                      </select>
                    </label>
                  )}
                </div>
              </div>
            </div>
            <div className="relative z-20 shrink-0 px-4 pb-2 pt-1">
              {error && <p role="alert" className="mb-2 rounded-control bg-surface px-4 py-3 text-small font-medium text-danger shadow-float">{error}</p>}
              <Button type="submit" size="lg" className="w-full !shadow-float" loading={isSending} loadingText={incident ? 'Saving' : 'Sending'} disabled={isPhotoBusy}>
                {isPhotoBusy ? 'Adding the photo' : !isReady ? 'Choose the place' : incident ? 'Save changes' : 'Send report'}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default DangerForm;
