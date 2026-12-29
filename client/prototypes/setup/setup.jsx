// Preview only: Profile and Voice settings in three shapes. Sample data: nothing is saved or sent, and nothing listens.
// Query: v=a|b|c, s=<state in samples.js>, p=profile|voice, o=<panel to open>, r=<practice result>
import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { ArrowRight, Camera, Check, ChevronRight, KeyRound, MapPin, MessageSquareText, Mic, MicOff, Pencil, Plus, Quote, Timer, UserRound } from 'lucide-react';
import './preview.css';
import { Face } from '../../src/components/home/HomeParts';
import MicButton from '../../src/components/layout/MicButton';
import MobileBottomNav from '../../src/components/layout/MobileBottomNav';
import { FeedbackProvider, useConfirm, useToast } from '../../src/context/FeedbackContext';
import { VoiceContext } from '../../src/context/VoiceContext';
import { cn } from '../../src/utils/cn';
import { BLUE, CARD, Panels, PRESS } from './panels';
import { getChecks, getSetup } from './samples';

const query = new URLSearchParams(location.search);
const version = query.get('v') || 'a';
const start = query.get('s') || 'missing';
const none = () => {};
const ICON = { guardians: UserRound, phrase: Quote, pin: KeyRound, mic: Mic, location: MapPin };
const listNames = (people) => new Intl.ListFormat('en').format(people.map(({ name }) => name.split(' ')[0]));
const WHITE = cn('flex min-h-control w-full items-center justify-center gap-2 rounded-control bg-white px-5 font-bold text-deep shadow-raise', PRESS);

const Header = () => (
  <header className="z-30 flex h-14 shrink-0 items-center gap-2 px-3">
    <span className="mr-auto flex min-w-0 items-center gap-2 pl-1">
      <img src="/brand/mark.webp" alt="" width="24" height="32" className="h-8 w-auto shrink-0" />
      <span className="truncate font-extrabold tracking-[-0.02em]">PathProhori</span>
    </span>
    <MicButton className="flex min-h-touch shrink-0 cursor-pointer items-center gap-2 rounded-full bg-surface px-4 text-small font-semibold shadow-raise" />
  </header>
);
const Page = ({ children }) => <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-8 pt-1"><div className="arrive space-y-3">{children}</div></div>;
const Heading = ({ children }) => <h2 className="pt-3 text-lead font-bold">{children}</h2>;

const PhotoButton = ({ className }) => (
  <button type="button" aria-label="Change your photo" className={cn('absolute grid h-11 w-11 place-items-center rounded-full bg-logo-petal text-logo-wine shadow-raise', PRESS, className)}><Camera className="h-5 w-5" aria-hidden="true" /></button>
);

/** Who I am, in one line. */
const Me = ({ f }) => (
  <div className="flex items-center gap-4 py-1">
    <span className="relative mb-1 mr-1 shrink-0"><Face name={f.setup.me.name} photo={f.setup.me.photo} className="h-[72px] w-[72px] text-title" /><PhotoButton className="-bottom-2 -right-3" /></span>
    <div className="min-w-0 flex-1">
      <h1 className="line-clamp-2 break-words text-title leading-snug">{f.setup.me.name}</h1>
      <p className="truncate text-small text-muted">{f.setup.me.phone || 'No phone number yet'}</p>
    </div>
    <button type="button" onClick={() => f.open('details')} aria-label="Edit your details" className={cn('grid h-12 w-12 shrink-0 place-items-center rounded-full bg-surface text-primary shadow-raise', PRESS)}><Pencil className="h-5 w-5" aria-hidden="true" /></button>
  </div>
);

/** One row that opens something. A gap has an amber dot and a verb, a finished one a tick: never colour alone. */
const CheckRow = ({ check, f, title, detail }) => {
  const Icon = ICON[check.key];
  return (
    <li>
      <button type="button" onClick={() => f.open(check.panel)} className="flex min-h-[72px] w-full cursor-pointer items-center gap-3 px-4 py-2.5 text-left active:bg-tint">
        <span className="relative grid h-11 w-11 shrink-0 place-items-center rounded-control bg-tint text-primary">
          <Icon className="h-[22px] w-[22px]" aria-hidden="true" />
          <span className={cn('absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-full border-2 border-surface', check.done ? 'bg-primary text-primary-on' : 'bg-hazard text-hazard-on')}>{check.done ? <Check className="h-3 w-3" strokeWidth={4} aria-hidden="true" /> : <span className="text-[12px] font-extrabold leading-none" aria-hidden="true">!</span>}</span>
        </span>
        <span className="min-w-0 flex-1"><span className="block break-words font-semibold">{title || check.title}</span><span className="block break-words text-small text-muted">{detail || check.detail}</span></span>
        <ChevronRight className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
      </button>
    </li>
  );
};
const Checks = ({ f, keys }) => <ul className={cn(CARD, 'divide-y divide-line overflow-hidden')}>{f.checks.filter(({ key }) => keys.includes(key)).map((check) => <CheckRow key={check.key} check={check} f={f} />)}</ul>;

const Guardians = ({ f }) => (
  <section className="overflow-hidden rounded-sheet bg-logo-petal shadow-raise">
    <ul className="divide-y divide-logo-wine/15">
      {f.setup.guardians.map((person) => (
        <li key={person.id}>
          <button type="button" onClick={() => f.open(`person:${person.id}`)} className="flex min-h-[72px] w-full cursor-pointer items-center gap-3 px-4 py-2.5 text-left active:bg-logo-wine/10">
            <Face name={person.name} photo={person.photo} className="h-11 w-11" />
            <span className="min-w-0 flex-1"><span className="line-clamp-2 break-words font-semibold">{person.name}</span><span className="block break-words text-small text-muted">{person.relation} · {person.phone || 'No number, so no SMS or call'}</span></span>
            <ChevronRight className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
          </button>
        </li>
      ))}
      {f.setup.guardians.length < 3 && <li><button type="button" onClick={() => f.open('add')} className="flex min-h-[64px] w-full cursor-pointer items-center gap-3 px-4 text-left font-bold text-logo-wine active:bg-logo-wine/10"><span className="grid h-11 w-11 place-items-center rounded-full border-2 border-dashed border-logo-wine"><Plus className="h-5 w-5" aria-hidden="true" /></span>{f.setup.guardians.length ? 'Add another guardian' : 'Add a guardian'}</button></li>}
    </ul>
  </section>
);

const Operator = ({ f }) => <Page><Me f={f} /><p className={cn(CARD, 'p-5')}>As an operator you answer alarms. You do not send them, so there is no phrase, PIN or guardian to set up.</p></Page>;

/* A: what is left comes first, one thing at a time. */
const Left = ({ f }) => {
  const next = f.left[0];
  return (
    <section className={cn(BLUE, 'p-5')}>
      <div className="flex gap-1.5 pb-4" aria-hidden="true">{f.checks.map(({ key, done }) => <span key={key} className={cn('h-2 flex-1 rounded-full', done ? 'bg-white' : 'bg-white/25')} />)}</div>
      <h2 className="text-title">{next ? next.title : 'Everything is set up'}</h2>
      <p className="pt-0.5 text-deep-muted">{next ? next.detail : 'Try your phrase now and then. The test alerts nobody.'}</p>
      <button type="button" onClick={() => f.open(next ? next.panel : 'practice')} className={cn(WHITE, 'mt-4')}>{next ? next.action : 'Practise your phrase'}</button>
      <p className="pt-3 text-center text-small text-deep-muted">{f.checks.length - f.left.length} of {f.checks.length} done</p>
    </section>
  );
};
const AProfile = ({ f }) => (
  <Page>
    <Me f={f} />
    <Left f={f} />
    <Heading>Guardians</Heading>
    <Guardians f={f} />
    <Heading>Your alarm</Heading>
    <ul className={cn(CARD, 'overflow-hidden')}>
      <li><button type="button" onClick={() => f.go('voice')} className="flex min-h-[72px] w-full cursor-pointer items-center gap-3 px-4 text-left active:bg-tint"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-control bg-tint text-primary"><Mic className="h-[22px] w-[22px]" aria-hidden="true" /></span><span className="flex-1"><span className="block font-semibold">Voice settings</span><span className="block text-small text-muted">Phrase, PIN and microphone</span></span><ChevronRight className="h-5 w-5 text-muted" aria-hidden="true" /></button></li>
    </ul>
    <Checks f={f} keys={['location']} />
  </Page>
);
const STEPS = [[Mic, 'You say your phrase'], [Timer, 'You have 10 seconds to stop it'], [MessageSquareText, 'Your guardians get an SMS, a call and an email']];
const Steps = () => (
  <ol className={cn(CARD, 'relative grid grid-cols-3 gap-2 p-4 text-center')}>
    <span className="absolute left-[18%] right-[18%] top-10 h-1 rounded-full bg-tint" aria-hidden="true" />
    {STEPS.map(([Icon, text]) => <li key={text} className="relative text-small font-medium"><span className="mx-auto mb-2 grid h-12 w-12 place-items-center rounded-full border-4 border-surface bg-tint text-primary"><Icon className="h-[22px] w-[22px]" aria-hidden="true" /></span>{text}</li>)}
  </ol>
);
const micGap = (f) => f.checks.find(({ key }) => key === 'mic' && f.setup.mic !== 'allowed');
const voiceNext = (f) => micGap(f) || f.left.find(({ key }) => key === 'phrase');
const AVoice = ({ f }) => {
  const next = voiceNext(f);
  return (
    <Page>
      <h1 className="text-title">Voice settings</h1>
      <section className={cn(BLUE, 'p-5')}>
        <div className="flex items-center gap-4">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-white/15">{micGap(f) ? <MicOff className="h-7 w-7" aria-hidden="true" /> : <Mic className="h-7 w-7" aria-hidden="true" />}</span>
          <div className="min-w-0"><h2 className="text-title">{next ? next.title : 'Your phrase is ready'}</h2><p className="text-deep-muted">{next ? next.detail : 'Listens while the app is open'}</p></div>
        </div>
        <button type="button" onClick={() => f.open(next ? next.panel : 'practice')} className={cn(WHITE, 'mt-5')}>{next ? next.action : 'Practise your phrase'}</button>
      </section>
      <Checks f={f} keys={['phrase', 'pin', 'mic']} />
      <Heading>When you say it</Heading>
      <Steps />
    </Page>
  );
};

/* B: a card with my face on it, and everything else as tiles. */
const Tile = ({ check, f }) => {
  const Icon = ICON[check.key];
  return (
    <button type="button" onClick={() => f.open(check.panel)} className={cn('flex min-h-[136px] flex-col items-start rounded-sheet p-4 text-left shadow-raise', PRESS, 'bg-surface', !check.done && 'shadow-[inset_0_0_0_2px_rgb(var(--c-hazard))]')}>
      <span className="flex w-full items-center justify-between"><Icon className={cn('h-7 w-7', check.done ? 'text-primary' : 'text-ink')} aria-hidden="true" />{check.done ? <span className="grid h-6 w-6 place-items-center rounded-full bg-primary text-primary-on"><Check className="h-4 w-4" strokeWidth={3.5} aria-hidden="true" /></span> : <span className="rounded-full bg-hazard px-2.5 text-small font-bold leading-6 text-hazard-on">To do</span>}</span>
      <span className="mt-auto pt-3 font-bold">{check.title}</span><span className="text-small text-muted">{check.detail}</span>
    </button>
  );
};
const Tiles = ({ f, keys }) => <div className="grid grid-cols-2 gap-3 [&>:last-child:nth-child(odd)]:col-span-2">{f.checks.filter(({ key }) => keys.includes(key)).map((check) => <Tile key={check.key} check={check} f={f} />)}</div>;
const BProfile = ({ f }) => (
  <Page>
    <section className={cn(BLUE, 'relative flex flex-col items-center p-5 text-center')}>
      <button type="button" onClick={() => f.open('details')} aria-label="Edit your details" className={cn('absolute right-3 top-3 grid h-12 w-12 place-items-center rounded-full bg-white/15', PRESS)}><Pencil className="h-5 w-5" aria-hidden="true" /></button>
      <span className="relative"><Face name={f.setup.me.name} photo={f.setup.me.photo} className="h-28 w-28 border-4 text-alert" /><PhotoButton className="-right-2 bottom-0" /></span>
      <h1 className="line-clamp-2 break-words pt-3 text-title leading-snug">{f.setup.me.name}</h1>
      <p className="text-deep-muted">{f.setup.me.phone || 'No phone number yet'}</p>
    </section>
    <section className="rounded-sheet bg-logo-petal p-4 shadow-raise">
      <h2 className="pb-3 font-bold">{f.setup.guardians.length ? 'They get your alarm' : 'Nobody you know gets your alarm yet'}</h2>
      <ul className="grid grid-cols-3 gap-2">
        {[0, 1, 2].map((slot) => {
          const person = f.setup.guardians[slot];
          return (
            <li key={slot}>
              <button type="button" onClick={() => f.open(person ? `person:${person.id}` : 'add')} className={cn('flex w-full flex-col items-center text-center', PRESS)}>
                {person ? <Face name={person.name} photo={person.photo} className="h-[72px] w-[72px] border-4 !border-surface text-title" /> : <span className="grid h-[72px] w-[72px] place-items-center rounded-full border-2 border-dashed border-logo-wine text-logo-wine"><Plus className="h-7 w-7" aria-hidden="true" /></span>}
                <span className={cn('line-clamp-2 w-full break-words pt-1.5 text-small font-semibold', !person && 'text-logo-wine')}>{person ? person.name : 'Add'}</span>
                {person && <span className="w-full text-small text-muted">{person.phone ? person.relation : 'No number'}</span>}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
    <Tiles f={f} keys={['phrase', 'pin', 'mic', 'location']} />
  </Page>
);
const BVoice = ({ f }) => {
  const next = voiceNext(f);
  const Icon = micGap(f) ? MicOff : Mic;
  return (
    <Page>
      <section className={cn(BLUE, 'flex flex-col items-center px-5 pb-6 pt-5 text-center')}>
        <h1 className="text-title">Voice settings</h1>
        <button type="button" onClick={() => f.open(next ? next.panel : 'practice')} className={cn('my-5 grid h-36 w-36 place-items-center rounded-full bg-white text-deep shadow-[0_0_0_14px_rgb(255_255_255/0.14),0_0_0_30px_rgb(255_255_255/0.08)]', PRESS)}>
          <span className="flex flex-col items-center gap-1 px-3 text-small font-bold"><Icon className="h-11 w-11" strokeWidth={2.2} aria-hidden="true" />{next ? next.action : 'Practise'}</span>
        </button>
        <p className="pt-3 text-lead">{next ? next.title : 'Tap, then say your phrase'}</p>
        <p className="text-deep-muted">{next ? next.detail : 'It is a test. Nobody is alerted.'}</p>
      </section>
      <Tiles f={f} keys={['phrase', 'pin', 'mic']} />
    </Page>
  );
};

/* C: one page instead of two. The way an alarm goes, from this phone to the guardians. A gap breaks the road. */
const Stop = ({ icon: Icon, isDone, isLast, title, children }) => (
  <li className="relative pb-3 pl-[60px] last:pb-0">
    {!isLast && <span className={cn('absolute bottom-[-24px] left-[21px] top-6 w-1.5', isDone ? 'bg-primary' : 'bg-[repeating-linear-gradient(rgb(var(--c-edge))_0_8px,transparent_8px_16px)]')} aria-hidden="true" />}
    <span className={cn('absolute left-0 top-3 grid h-12 w-12 place-items-center rounded-full border-4 border-page', isDone ? (isLast ? 'bg-logo-wine text-logo-petal' : 'bg-primary text-primary-on') : 'bg-hazard text-hazard-on')}>
      <Icon className="h-[22px] w-[22px]" aria-hidden="true" />
    </span>
    <div className={cn('overflow-hidden rounded-sheet shadow-raise', isLast ? 'bg-logo-petal' : 'bg-surface')}><h3 className="px-4 pb-1 pt-3 font-bold">{title}</h3>{children}</div>
  </li>
);
const Line = ({ check, f, label }) => (
  <button type="button" onClick={() => f.open(check.panel)} className="flex min-h-[52px] w-full cursor-pointer items-center gap-2 px-4 py-1.5 text-left active:bg-tint">
    <span className="min-w-0 flex-1"><span className={cn('block', !check.done && 'font-semibold')}>{check.title}</span>{!check.done && <span className="block text-small text-muted">{check.detail}</span>}</span>
    <span className="shrink-0 font-bold text-primary">{label || (check.done ? 'Change' : 'Fix')}</span>
  </button>
);
const C = ({ f }) => {
  const [guardians, phrase, pin, mic, place] = f.checks;
  const people = f.setup.guardians;
  const next = f.left[0];
  return (
    <Page>
      <Me f={f} />
      <section className={cn(BLUE, 'flex items-center gap-4 p-5')}>
        <div className="min-w-0 flex-1">
          <h2 className="text-title">{people.length ? `Your alarm goes to ${listNames(people)}` : 'Your alarm goes to nobody you know'}</h2>
          <p className="pt-0.5 text-deep-muted">{next ? `${f.left.length} left. Next: ${next.action.toLowerCase()}` : 'Everything is set up. Try your phrase.'}</p>
        </div>
        <button type="button" onClick={() => f.open(next ? next.panel : 'practice')} aria-label={next ? next.action : 'Practise your phrase'} className={cn('grid h-14 w-14 shrink-0 place-items-center rounded-full bg-logo-petal text-logo-wine', PRESS)}><ArrowRight className="h-6 w-6" aria-hidden="true" /></button>
      </section>
      <Heading>How help reaches you</Heading>
      <ol>
        <Stop icon={mic.done ? Mic : MicOff} isDone={mic.done && place.done} title="Your phone listens and knows where you are"><Line check={mic} f={f} label={mic.done ? 'Allowed' : undefined} /><Line check={place} f={f} label={place.done ? 'Allowed' : 'Allow'} /></Stop>
        <Stop icon={Quote} isDone={phrase.done} title="You say your phrase"><Line check={phrase} f={f} label={phrase.done ? 'Change' : 'Choose'} />{mic.done && <button type="button" onClick={() => f.open('practice')} className="flex min-h-[52px] w-full cursor-pointer items-center justify-between px-4 text-left active:bg-tint"><span>Test it, nobody is alerted</span><span className="font-bold text-primary">Practise</span></button>}</Stop>
        <Stop icon={Timer} isDone={pin.done} title="You have 10 seconds to stop it"><Line check={pin} f={f} label={pin.done ? 'Change' : 'Set'} /></Stop>
        <Stop icon={UserRound} isDone={guardians.done} isLast title={people.length ? 'They get an SMS, a call and an email' : 'Nobody you know is told'}><div className="-mt-1"><Guardians f={f} /></div></Stop>
      </ol>
    </Page>
  );
};

function Sample() {
  const [setup, setSetup] = useState(() => getSetup(start));
  const [panel, setPanel] = useState(query.get('o'));
  const [page, setPage] = useState(query.get('p') || 'profile');
  const [mic, setMic] = useState(true);
  const [countdown, setCountdown] = useState(null);
  const confirm = useConfirm();
  const toast = useToast();
  useEffect(() => { if (countdown === null) return undefined; const t = setTimeout(() => setCountdown(countdown > 1 ? countdown - 1 : null), 1000); return () => clearTimeout(t); }, [countdown]);
  const checks = getChecks(setup);
  const f = {
    setup, checks, left: checks.filter(({ done }) => !done), panel, confirm, go: setPage, open: setPanel, close: () => setPanel(null),
    save: (part, message) => { setSetup({ ...setup, ...part }); setPanel(null); toast(message); },
  };
  const View = start === 'operator' ? Operator : version === 'c' ? C : { a: { profile: AProfile, voice: AVoice }, b: { profile: BProfile, voice: BVoice } }[version][page];
  const sos = { countdown, sending: false, isUnsafe: false, press: () => setCountdown(countdown === null ? 5 : null) };
  return (
    <VoiceContext.Provider value={{ isListening: mic && setup.mic === 'allowed', setHandsFreeActive: setMic, permissionDenied: setup.mic === 'blocked' }}>
      <div className="page-light flex h-[100dvh] flex-col overflow-hidden text-ink">
        <div className="relative flex min-h-0 flex-1 flex-col">
          <Header />
          <main className="relative flex min-h-0 flex-1 flex-col"><View key={page} f={f} /><Panels f={f} /></main>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-5 bg-gradient-to-t from-page to-transparent" aria-hidden="true" />
        </div>
        <MobileBottomNav user={{ role: start === 'operator' ? 'operator' : 'commuter' }} unreadCount={0} sos={sos} onAskAssistant={none} onCall={none} onSignOut={none} />
      </div>
    </VoiceContext.Provider>
  );
}
createRoot(document.getElementById('root')).render(<MemoryRouter initialEntries={[`/${query.get('p') === 'voice' ? 'voice-settings' : 'profile'}`]}><FeedbackProvider><Sample /></FeedbackProvider></MemoryRouter>);
