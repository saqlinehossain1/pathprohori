import React from 'react';
import { MapPin, Mic } from 'lucide-react';
import { cn } from '../../utils/cn';
import Button from '../common/Button';
import { CARD } from './formParts';

const PARTS = {
  mic: { icon: Mic, name: 'Microphone', why: 'Your phone asks you once. Path Prohori listens for your phrase while the app is open.', ask: 'Allow the microphone', blocked: 'It is blocked, so your phrase does not work now.' },
  location: { icon: MapPin, name: 'Location', why: 'Your guardians then see where you are on your rides and in an alarm.', ask: 'Allow location', blocked: 'It is blocked, so your alarm cannot say where you are.' },
};

const Steps = ({ name }) => (
  <ol className="space-y-3">
    {['Tap the sign beside the web address.', 'Open Permissions, or the settings for this site.', `Turn ${name} on, then load the page again.`].map((text, index) => (
      <li key={text} className="flex gap-3">
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-tint font-bold text-primary">{index + 1}</span>
        {text}
      </li>
    ))}
  </ol>
);

/** The browser asks only once. After a no, only the person can turn it on, so say how. */
export const PermissionHelp = ({ setup, name }) => {
  const { icon: Icon, why, ask, blocked, name: title } = PARTS[name];
  const state = name === 'mic' ? setup.mic : setup.place;
  const allow = name === 'mic' ? setup.askMic : setup.askLocation;
  return (
    <div className={cn(CARD, 'space-y-4 p-5')} aria-live="polite">
      <span className="grid h-14 w-14 place-items-center rounded-control bg-tint text-primary"><Icon className="h-7 w-7" aria-hidden="true" /></span>
      {state === 'ask' && <><p>{why}</p><Button className="w-full" onClick={allow}>{ask}</Button></>}
      {state === 'off' && <><p>You turned listening off, so your phrase does not work now.</p><Button className="w-full" onClick={allow}>Turn listening on</Button></>}
      {state === 'allowed' && <p><span className="font-semibold">It is on.</span> You can turn it off in your browser settings.</p>}
      {state === 'none' && <p>Voice SOS needs a browser that can listen, such as Chrome. The SOS button works in every browser.</p>}
      {state === 'blocked' && <><p className="font-semibold">{blocked} Only you can turn it on:</p><Steps name={title} /><Button variant="secondary" className="w-full" onClick={() => window.location.reload()}>Load the page again</Button></>}
    </div>
  );
};
