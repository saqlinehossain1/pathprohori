import React, { useEffect, useRef, useState } from 'react';
import { Check, Mic, MicOff } from 'lucide-react';
import { useVoice } from '../../hooks/useVoice';
import Button from '../common/Button';

const SAYS = {
  listening: [Mic, 'Say your phrase now', 'In your normal voice, with the phone where you usually keep it.'],
  heard: [Check, 'Heard it. Your phrase works.', 'Outside this test, the same words start a silent alarm. A small bar says "Updating map". Tap Undo within 10 seconds to stop it.'],
  missed: [MicOff, 'Did not hear your phrase', 'Come closer to the phone, or choose words that are easier to hear.'],
  failed: [MicOff, 'The test could not start', 'Check that the microphone is on, and that no alarm is on.'],
};

/** The voice test. It must never look like an alarm: its own page, "only a test" first, and nothing red. */
export const VoiceTriggerCard = ({ panel }) => {
  const { practiceActive, practiceMatched, startPractice, stopPractice, permissionDenied } = useVoice();
  const [hasStarted, setHasStarted] = useState(null);
  const stop = useRef(stopPractice);
  stop.current = stopPractice;

  const start = () => setHasStarted(startPractice());
  useEffect(() => {
    start();
    // The test pauses real voice SOS, so it never keeps running after this page.
    return () => stop.current();
  }, []);

  let step = 'listening';
  if (hasStarted === false || permissionDenied) step = 'failed';
  else if (hasStarted && practiceMatched) step = 'heard';
  else if (hasStarted && !practiceActive) step = 'missed';
  const [Icon, title, detail] = SAYS[step];
  const isListening = step === 'listening';

  return (
    <>
      <div className="surface-deep streets flex flex-col items-center overflow-hidden rounded-sheet px-5 pb-6 pt-5 text-center shadow-float">
        <p className="rounded-full bg-white/15 px-4 py-1.5 font-bold">Only a test. Nobody is alerted.</p>
        <span className="relative my-7 grid h-28 w-28 place-items-center rounded-full bg-white text-deep">
          {isListening && <span className="absolute inset-0 -z-10 rounded-full bg-white/40 motion-safe:animate-ping" aria-hidden="true" />}
          <Icon className="h-12 w-12" strokeWidth={2.2} aria-hidden="true" />
        </span>
        <div role="status">
          <h2 className="text-title">{title}</h2>
          <p className="pt-1 text-deep-muted">{detail}</p>
        </div>
        <button
          type="button"
          onClick={isListening ? panel.close : start}
          className="mt-6 min-h-control w-full cursor-pointer rounded-control bg-white px-5 font-bold text-deep transition-transform duration-quick ease-settle active:scale-[0.96]"
        >
          {isListening ? 'Stop the test' : 'Try again'}
        </button>
      </div>
      {step === 'missed' && <Button variant="secondary" className="mt-3 w-full" onClick={() => panel.swap('phrase')}>Change your phrase</Button>}
      {step === 'failed' && <Button variant="secondary" className="mt-3 w-full" onClick={() => panel.swap('mic')}>Check the microphone</Button>}
      {step === 'heard' && <Button variant="secondary" className="mt-3 w-full" onClick={panel.close}>Done</Button>}
      {practiceActive && <p className="px-1 pt-4 text-small text-muted">Your real voice SOS is paused until you leave this page, for one minute at most. The SOS button still works.</p>}
    </>
  );
};

export default VoiceTriggerCard;
