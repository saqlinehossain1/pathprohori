import React from 'react';
import { Mic, MicOff } from 'lucide-react';
import { PRESS } from '../components/setup/formParts';
import { SetupPage, SetupTiles, usePanel } from '../components/setup/SetupPage';
import { useSafetySetup } from '../hooks/useSafetySetup';
import { cn } from '../utils/cn';

export const VoiceSettings = () => {
  const setup = useSafetySetup();
  const panel = usePanel();
  const [phrase, pin, mic] = setup.checks;
  // Without a microphone nothing else here works, so that comes first.
  const next = [mic, phrase].find((check) => !check.done);
  const Icon = mic.done ? Mic : MicOff;

  return (
    <SetupPage setup={setup} panel={panel}>
      <section className="surface-deep streets flex flex-col items-center overflow-hidden rounded-sheet px-5 pb-6 pt-5 text-center shadow-float">
        <h1 className="text-title">Voice settings</h1>
        <button
          type="button"
          onClick={() => panel.open(next?.panel || 'practise')}
          className={cn('my-[30px] grid h-36 w-36 place-items-center rounded-full bg-white text-deep shadow-[0_0_0_14px_rgb(255_255_255/0.14),0_0_0_30px_rgb(255_255_255/0.08)]', PRESS)}
        >
          <span className="flex flex-col items-center gap-1 px-3 text-small font-bold">
            <Icon className="h-11 w-11" strokeWidth={2.2} aria-hidden="true" />
            {next ? next.action : 'Practise'}
          </span>
        </button>
        <p className="pt-1 text-lead">{next ? next.title : 'Tap, then say your phrase'}</p>
        <p className="text-deep-muted">{next ? next.detail : 'It is a test. Nobody is alerted.'}</p>
      </section>
      <SetupTiles checks={[phrase, pin, mic]} onOpen={panel.open} />
    </SetupPage>
  );
};

export default VoiceSettings;
