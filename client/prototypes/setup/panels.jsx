// Preview only: the forms behind every sample. Each covers the page area only, so SOS stays in reach.
import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, ChevronDown, Eye, EyeOff, Lock, MapPin, Mic, MicOff, Phone, Search, Trash2, UserPlus } from 'lucide-react';
import Button from '../../src/components/common/Button';
import Input from '../../src/components/common/Input';
import { Face } from '../../src/components/home/HomeParts';
import { cn } from '../../src/utils/cn';
import { FOUND } from './samples';

export const PRESS = 'cursor-pointer transition-transform duration-quick ease-settle active:scale-[0.96]';
export const CARD = 'rounded-sheet bg-surface shadow-raise';
export const BLUE = 'surface-deep streets overflow-hidden rounded-sheet shadow-float';

const Panel = ({ title, onBack, children }) => {
  const back = useRef(null);
  useEffect(() => back.current.focus(), []);
  return (
    <section role="dialog" aria-label={title} onKeyDown={(event) => event.key === 'Escape' && onBack()} className="page-light absolute inset-0 z-20 flex animate-rise flex-col">
      <div className="flex shrink-0 items-center gap-2 px-3 pt-1">
        <button ref={back} type="button" onClick={onBack} aria-label="Back" className={cn('grid h-12 w-12 shrink-0 place-items-center rounded-full', PRESS)}><ArrowLeft className="h-6 w-6" aria-hidden="true" /></button>
        <h1 className="text-title">{title}</h1>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-8 pt-3">{children}</div>
    </section>
  );
};

const EyeButton = ({ shown, onClick, what }) => (
  <button type="button" onClick={onClick} aria-label={`${shown ? 'Hide' : 'Show'} ${what}`} className="grid h-11 w-11 cursor-pointer place-items-center rounded-control text-muted">
    {shown ? <EyeOff className="h-[22px] w-[22px]" aria-hidden="true" /> : <Eye className="h-[22px] w-[22px]" aria-hidden="true" />}
  </button>
);

const PhrasePanel = ({ f }) => {
  const [text, setText] = useState('');
  const [shown, setShown] = useState(false);
  const [error, setError] = useState('');
  const save = (event) => {
    event.preventDefault();
    if (text.trim().split(/\s+/).length < 2) setError('Use two words or more, so it does not start by accident.');
    else f.save({ hasPhrase: true }, 'Phrase saved');
  };
  return (
    <Panel title="Your phrase" onBack={f.close}>
      <form onSubmit={save} noValidate className={cn(CARD, 'space-y-5 p-5')}>
        <Input label="New phrase" type={shown ? 'text' : 'password'} value={text} error={error} hint="Two or three words you can say in a normal voice, but never say by chance." autoComplete="off" autoCapitalize="none" className="pr-14" onChange={(event) => { setText(event.target.value); setError(''); }} action={<EyeButton shown={shown} onClick={() => setShown(!shown)} what="phrase" />} />
        <Button type="submit" className="w-full">Save phrase</Button>
      </form>
      <p className="px-1 pt-4 text-small text-muted">Practise it once after saving. The test alerts nobody.</p>
    </Panel>
  );
};

const PinField = ({ label, value, onChange, error }) => (
  <Input label={label} type="password" inputMode="numeric" autoComplete="off" maxLength={4} value={value} error={error} onChange={(event) => onChange(event.target.value.replace(/\D/g, ''))} className="text-center text-title tracking-[0.5em]" />
);

const PinPanel = ({ f }) => {
  const [pin, setPin] = useState('');
  const [second, setSecond] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState({});
  const save = (event) => {
    event.preventDefault();
    const next = {};
    if (pin.length !== 4 && !(pin === '' && second && f.setup.hasPin)) next.pin = 'Type 4 numbers.';
    if (second && second.length !== 4) next.second = 'Type 4 numbers.';
    if (second && second === pin) next.second = 'Use a different PIN here.';
    setError(next);
    if (!Object.keys(next).length) f.save({ hasPin: true }, 'PIN saved');
  };
  return (
    <Panel title="Alarm PIN" onBack={f.close}>
      <form onSubmit={save} noValidate className="space-y-3">
        <div className={cn(CARD, 'space-y-3 p-5')}>
          <PinField label={f.setup.hasPin ? 'New PIN' : 'PIN, 4 numbers'} value={pin} error={error.pin} onChange={setPin} />
          <p className="text-small text-muted">You type it to turn your alarm off. Choose one that people near you cannot guess.</p>
        </div>
        <div className={cn(CARD, 'overflow-hidden')}>
          <button type="button" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)} className="flex min-h-[64px] w-full cursor-pointer items-center gap-3 px-5 text-left font-semibold active:bg-tint">
            <span className="flex-1">If someone makes you type it</span>
            <ChevronDown className={cn('h-5 w-5 text-muted transition-transform duration-move', isOpen && 'rotate-180')} aria-hidden="true" />
          </button>
          {isOpen && (
            <div className="animate-rise space-y-3 px-5 pb-5">
              <p>Set a second PIN. The screen looks the same as with your real one, but the alarm stays on, and your guardians are told not to call you.</p>
              <PinField label="Second PIN" value={second} error={error.second} onChange={setSecond} />
            </div>
          )}
        </div>
        <Button type="submit" className="w-full">Save PIN</Button>
      </form>
    </Panel>
  );
};

const AddPanel = ({ f }) => {
  const [text, setText] = useState('');
  const isTyped = text.trim().length > 1;
  const found = isTyped ? FOUND.filter(({ name, email, phone }) => `${name} ${email} ${phone}`.toLowerCase().includes(text.trim().toLowerCase())) : [];
  return (
    <Panel title="Add a guardian" onBack={f.close}>
      <Input label="Name, phone or email" type="search" value={text} onChange={(event) => setText(event.target.value)} placeholder="Sadia" autoComplete="off" action={<Search className="mr-3 h-[22px] w-[22px] text-muted" aria-hidden="true" />} className="pr-12" />
      {found.length > 0 && (
        <ul className={cn(CARD, 'mt-3 divide-y divide-line')}>
          {found.map((person) => {
            const isIn = f.setup.guardians.some(({ id }) => id === person.id);
            return (
              <li key={person.id} className="flex min-h-[76px] items-center gap-3 px-4 py-2">
                <Face name={person.name} className="h-11 w-11" />
                <span className="min-w-0 flex-1"><span className="line-clamp-2 break-words font-semibold">{person.name}</span><span className="block break-words text-small text-muted">{person.phone || 'No phone number, so no SMS or call'}</span></span>
                <Button size="sm" disabled={isIn} aria-label={`Add ${person.name}`} onClick={() => f.save({ guardians: [...f.setup.guardians, { ...person, relation: 'Family' }] }, `${person.name} gets your alarm now`)}>{isIn ? 'Added' : 'Add'}</Button>
              </li>
            );
          })}
        </ul>
      )}
      {isTyped && !found.length && <p role="status" className={cn(CARD, 'mt-3 p-5')}>Nobody found for "{text.trim()}". They need a PathProhori account first.</p>}
      {!isTyped && <p className="px-1 pt-3 text-small text-muted">Choose someone who picks up the phone at night. They need a PathProhori account.</p>}
    </Panel>
  );
};

const RELATIONS = ['Family', 'Spouse', 'Friend', 'Guardian', 'Emergency Contact'];
const PersonPanel = ({ f, id }) => {
  const person = f.setup.guardians.find((item) => item.id === id) || f.setup.guardians[0];
  const [relation, setRelation] = useState(person.relation);
  const others = f.setup.guardians.filter((item) => item !== person);
  return (
    <Panel title="Guardian" onBack={f.close}>
      <div className={cn(CARD, 'p-5')}>
        <div className="flex items-center gap-4"><Face name={person.name} photo={person.photo} className="h-16 w-16 text-title" /><div className="min-w-0"><h2 className="line-clamp-2 break-words text-lead font-bold">{person.name}</h2><p className="text-small text-muted">{person.phone || 'No phone number, so no SMS or call'}</p></div></div>
        <fieldset className="mt-5"><legend className="pb-2 text-small font-semibold">Who they are to you</legend>
          <div className="flex flex-wrap gap-2">{RELATIONS.map((name) => <button key={name} type="button" aria-pressed={relation === name} onClick={() => setRelation(name)} className={cn('min-h-touch rounded-full px-4 font-semibold', PRESS, relation === name ? 'bg-tint text-primary shadow-[inset_0_0_0_2px_rgb(var(--c-primary))]' : 'bg-tint/60')}>{name}</button>)}</div>
        </fieldset>
        <Button className="mt-5 w-full" onClick={() => f.save({ guardians: f.setup.guardians.map((item) => (item === person ? { ...person, relation } : item)) }, 'Saved')}>Save</Button>
      </div>
      <button type="button" onClick={async () => { if (await f.confirm({ title: `Remove ${person.name}?`, message: others.length ? 'They will not get your alarm any more.' : 'Then nobody you know gets your alarm.', confirmLabel: 'Remove', danger: true })) f.save({ guardians: others }, `${person.name} removed`); }} className={cn('mx-auto mt-4 flex min-h-touch items-center gap-2 px-4 font-bold text-danger', PRESS)}><Trash2 className="h-5 w-5" aria-hidden="true" />Remove as guardian</button>
    </Panel>
  );
};

const DetailsPanel = ({ f }) => {
  const [me, setMe] = useState(f.setup.me);
  const [error, setError] = useState('');
  return (
    <Panel title="Your details" onBack={f.close}>
      <form noValidate onSubmit={(event) => { event.preventDefault(); if (me.name.trim()) f.save({ me }, 'Details saved'); else setError('Type your name. Your guardians see it.'); }} className={cn(CARD, 'space-y-5 p-5')}>
        <Input label="Name" value={me.name} error={error} autoComplete="name" onChange={(event) => { setMe({ ...me, name: event.target.value }); setError(''); }} />
        <Input label="Phone" type="tel" value={me.phone} placeholder="01711 000000" autoComplete="tel" hint="Your guardians call this number when your alarm goes off." onChange={(event) => setMe({ ...me, phone: event.target.value })} />
        <div><p className="text-small font-semibold">Email</p><p className="break-words pt-1">{me.email}</p><p className="text-small text-muted">You sign in with it. It cannot be changed here.</p></div>
        <Button type="submit" className="w-full">Save details</Button>
      </form>
    </Panel>
  );
};

/** A test, and it must look like one: it has its own page, says so first, and has nothing red. */
const PracticePanel = ({ f }) => {
  const start = new URLSearchParams(location.search).get('r');
  const [step, setStep] = useState(start || 'listening');
  useEffect(() => {
    if (step !== 'listening' || start === 'listening') return undefined;
    const timer = setTimeout(() => setStep('heard'), 3500);
    return () => clearTimeout(timer);
  }, [step]);
  const isListening = step === 'listening';
  const Icon = step === 'heard' ? Check : step === 'failed' ? MicOff : Mic;
  return (
    <Panel title="Practise" onBack={f.close}>
      <div className={cn(BLUE, 'flex flex-col items-center px-5 pb-6 pt-5 text-center')}>
        <p className="rounded-full bg-white/15 px-4 py-1.5 font-bold">Only a test. Nobody is alerted.</p>
        <span className="relative my-7 grid h-28 w-28 place-items-center rounded-full bg-white text-deep">
          {isListening && <span className="absolute inset-0 -z-10 rounded-full bg-white/40 motion-safe:animate-ping" aria-hidden="true" />}
          <Icon className="h-12 w-12" strokeWidth={2.2} aria-hidden="true" />
        </span>
        <div role="status">
          <h2 className="text-title">{{ listening: 'Say your phrase now', heard: 'Heard it. Your phrase works.', failed: 'Did not hear your phrase' }[step]}</h2>
          <p className="pt-1 text-deep-muted">{{ listening: 'In your normal voice, with the phone where you usually keep it.', heard: 'Outside this test, the same words start a real alarm.', failed: 'Come closer to the phone, or choose words that are easier to hear.' }[step]}</p>
        </div>
        <button type="button" onClick={isListening ? f.close : () => setStep('listening')} className={cn('mt-6 min-h-control w-full rounded-control bg-white px-5 font-bold text-deep', PRESS)}>{isListening ? 'Stop the test' : 'Try again'}</button>
      </div>
      {isListening && <p className="px-1 pt-4 text-small text-muted">Your real voice SOS is paused during the test, for one minute at most. The SOS button still works.</p>}
      {step === 'failed' && <Button variant="secondary" className="mt-3 w-full" onClick={() => f.open('phrase')}>Change your phrase</Button>}
      {step === 'heard' && <Button variant="secondary" className="mt-3 w-full" onClick={f.close}>Done</Button>}
    </Panel>
  );
};

const HELP = {
  mic: { icon: Mic, title: 'Microphone', ask: ['Allow the microphone', 'Your phone asks you once. PathProhori listens for your phrase while the app is open.'], steps: ['Tap the lock beside the web address.', 'Open Permissions.', 'Turn Microphone on, then load the page again.'] },
  location: { icon: MapPin, title: 'Location', ask: ['Allow location', 'Your guardians then see where you are on your rides and in an alarm.'] },
};
const PermissionPanel = ({ f, kind }) => {
  const { icon: Icon, title, ask, steps } = HELP[kind];
  const state = f.setup[kind];
  return (
    <Panel title={title} onBack={f.close}>
      <div className={cn(CARD, 'space-y-4 p-5')}>
        <span className="grid h-14 w-14 place-items-center rounded-control bg-tint text-primary"><Icon className="h-7 w-7" aria-hidden="true" /></span>
        {state === 'ask' && <><p>{ask[1]}</p><Button className="w-full" onClick={() => f.save({ [kind]: 'allowed' }, `${title} allowed`)}>{ask[0]}</Button></>}
        {state === 'allowed' && <p>Allowed. You can take it back in your browser settings.</p>}
        {state === 'none' && <p>Voice SOS needs a browser that can listen, such as Chrome. The SOS button works in every browser.</p>}
        {state === 'blocked' && <><p className="font-semibold">It is blocked, so your phrase does not work now. Only you can turn it on:</p><ol className="space-y-3">{steps.map((text, index) => <li key={text} className="flex gap-3"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-tint font-bold text-primary">{index + 1}</span>{text}</li>)}</ol></>}
      </div>
    </Panel>
  );
};

export const Panels = ({ f }) => {
  const [name, id] = (f.panel || '').split(':');
  const props = { f, id, key: f.panel };
  if (name === 'phrase') return <PhrasePanel {...props} />;
  if (name === 'pin') return <PinPanel {...props} />;
  if (name === 'add') return <AddPanel {...props} />;
  if (name === 'person') return <PersonPanel {...props} />;
  if (name === 'details') return <DetailsPanel {...props} />;
  if (name === 'practice') return <PracticePanel {...props} />;
  if (HELP[name]) return <PermissionPanel {...props} kind={name} />;
  return null;
};
export const ICONS = { guardians: UserPlus, phrase: Lock, pin: Lock, mic: Mic, location: MapPin, call: Phone };
