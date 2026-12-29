// Preview only. Samples for guardian requests; made-up people, nothing is sent.
import React from 'react';
import { createRoot } from 'react-dom/client';
import { Bell, Car, Check, ChevronLeft, Clock, Home, Menu, MessageSquare, Phone, TriangleAlert, X } from 'lucide-react';
import './preview.css';
import Button from '../../src/components/common/Button';
import { Face } from '../../src/components/home/HomeParts';

const ME = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48'%3E%3Cpath fill='%23f3c9a5' d='M0 0h48v48H0z'/%3E%3Ccircle cx='24' cy='19' r='9' fill='%236b3f2a'/%3E%3Cpath d='M6 48c2-18 34-18 36 0z' fill='%23314a8c'/%3E%3C/svg%3E";
const CARD = 'rounded-sheet bg-surface shadow-raise';
const app = (query) => `../app/app.html?offline&theme=light&${query}`;

const Phone390 = ({ name, note, children }) => (
  <figure className="w-[390px] shrink-0">
    <figcaption className="h-[72px]"><b className="block text-title">{name}</b><span className="text-muted">{note}</span></figcaption>
    <div className="relative h-[780px] overflow-hidden rounded-[32px] bg-page shadow-float">{children}</div>
  </figure>
);
const Page = ({ title, children }) => (
  <div className="page-light h-full p-5"><p className="mb-4 flex items-center gap-2 text-title"><ChevronLeft className="h-6 w-6" />{title}</p>{children}</div>
);
const Bar = () => (
  <div className="absolute inset-x-3 bottom-3 flex items-center gap-2.5">
    <div className="flex h-16 flex-1 items-center justify-around rounded-full bg-surface shadow-float"><Home className="h-7 w-7 fill-primary text-primary" /><Car className="h-7 w-7" /><TriangleAlert className="h-7 w-7" /><Menu className="h-7 w-7" /></div>
    <span className="grid h-16 w-16 place-items-center rounded-full bg-sos font-extrabold text-sos-on">SOS</span>
  </div>
);
const Tells = () => (
  <div className="grid grid-cols-3 gap-2 py-4">
    {[[MessageSquare, 'SMS'], [Phone, 'Call'], [Bell, 'Alert']].map(([Icon, name]) => <span key={name} className="rounded-control bg-tint py-3 text-center text-small font-semibold"><Icon className="mx-auto mb-1 h-5 w-5 text-primary" />{name}</span>)}
  </div>
);
const Answer = ({ yes = 'Accept' }) => <div className="flex gap-3"><Button variant="secondary" className="flex-1">Refuse</Button><Button className="flex-1">{yes}</Button></div>;

const Send = () => (
  <Page title="Add a guardian">
    <div className="surface-deep streets overflow-hidden rounded-sheet p-6 text-center shadow-float">
      <Face name="Tanvir" className="mx-auto h-24 w-24 text-alert" />
      <p className="pt-3 text-title">Tanvir Ahmed</p>
      <p className="text-deep-muted">Has a phone number</p>
      <button type="button" className="mt-5 min-h-control w-full rounded-control bg-white font-bold text-deep">Send request</button>
    </div>
    <p className="px-1 py-4 text-muted">Tanvir gets your alarm only after saying yes.</p>
    <p className="pb-2 text-small font-semibold text-muted">Your guardians</p>
    <div className="rounded-sheet bg-logo-petal px-4 text-[rgb(16_24_44)] shadow-raise">
      <div className="flex min-h-[72px] items-center gap-3 border-b border-black/10"><Face name="Ma" /><b className="flex-1">Ma</b><Check className="h-5 w-5" />Said yes</div>
      <div className="flex min-h-[72px] items-center gap-3"><Face name="Sadia" className="opacity-50" /><b className="flex-1">Sadia</b><Clock className="h-5 w-5" />Waiting</div>
    </div>
  </Page>
);

const HomeCard = () => (
  <>
    <iframe title="Home" src={app('s=idle&p=/')} className="h-full w-full border-0" />
    <div className={`${CARD} absolute inset-x-4 top-[76px] p-5 !shadow-float`}>
      <div className="flex items-center gap-4"><Face name="Nadia" photo={ME} className="h-16 w-16" /><p className="text-lead">Nadia asks you to be her guardian</p></div>
      <p className="py-4 text-muted">If she is in danger, you get an SMS, a call and her live map.</p>
      <Answer />
    </div>
  </>
);
const InAlerts = () => (
  <Page title="Alerts">
    <p className="pb-2 text-small font-semibold text-muted">Guardian requests</p>
    <div className={`${CARD} divide-y divide-line px-4`}>
      {[['Nadia Islam', ME], ['Rafi Hasan']].map(([name, photo]) => (
        <div key={name} className="flex min-h-[84px] items-center gap-3"><Face name={name} photo={photo} className="h-12 w-12" /><b className="min-w-0 flex-1">{name}</b><button type="button" aria-label="Refuse" className="grid h-12 w-12 place-items-center rounded-full bg-tint"><X className="h-5 w-5" /></button><button type="button" aria-label="Accept" className="grid h-12 w-12 place-items-center rounded-full bg-primary text-primary-on"><Check className="h-6 w-6" /></button></div>
      ))}
    </div>
    <p className="pb-2 pt-7 text-small font-semibold text-muted">Earlier</p>
    <div className={`${CARD} flex min-h-[76px] items-center gap-3 px-4`}><Face name="Tanvir" /><span><b className="block">Tanvir Ahmed</b><span className="text-small text-muted">Alarm ended, yesterday</span></span></div>
    <Bar />
  </Page>
);
const Sheet = () => (
  <>
    <iframe title="Home" src={app('s=idle&p=/')} className="h-full w-full border-0" />
    <div className="absolute inset-0 flex items-end bg-scrim/60">
      <div className="w-full rounded-t-sheet bg-surface p-6 text-center">
        <Face name="Nadia" photo={ME} className="mx-auto -mt-[72px] h-24 w-24 border-4 !border-surface" />
        <p className="pt-3 text-title">Will you be Nadia's guardian?</p>
        <p className="pt-1 text-muted">When she is in danger, you get</p>
        <Tells />
        <Answer yes="Yes, I will" />
        <button type="button" className="mt-2 min-h-touch w-full font-bold text-primary">Decide later</button>
      </div>
    </div>
  </>
);

createRoot(document.getElementById('root')).render(
  <main className="flex w-max gap-7 bg-[#dfe5f1] p-7">
    <Phone390 name="Sending, the same in all" note="Their profile, then Send request"><Send /></Phone390>
    <Phone390 name="A: card on Home" note="On top of Home until answered"><HomeCard /></Phone390>
    <Phone390 name="B: in Alerts" note="A short list, a number on the menu"><InAlerts /></Phone390>
    <Phone390 name="C: question sheet" note="Rises once, then waits in Alerts"><Sheet /></Phone390>
  </main>
);
