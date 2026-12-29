import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useToast } from '../../context/FeedbackContext';
import { CONNECTION_MESSAGES, getFailureKind } from '../../utils/requestError';
import VoiceTriggerCard from '../voice/VoiceTriggerCard';
import { AddGuardian, GuardianForm } from './GuardianForms';
import { GuardianRequest } from './GuardianRequest';
import { DetailsForm } from './DetailsForm';
import { PasswordForm } from './PasswordForm';
import { PermissionHelp } from './PermissionHelp';
import { PhraseForm, PinForm } from './SecretForms';

/** Saves, says so and closes the form. refused: words for a refusal, or a function that finds them. A failure stays beside the button, with everything typed still there. */
const useSaving = (panel) => {
  const toast = useToast();
  const [isSaving, setIsSaving] = useState(false);
  const [problem, setProblem] = useState('');

  const save = async (send, message, refused = 'This was not saved. Check it and try again.') => {
    setIsSaving(true);
    setProblem('');
    try {
      await send();
      toast(message);
      panel.close();
    } catch (error) {
      console.error('Saving failed:', error);
      setProblem(typeof refused === 'function' ? refused(error) : CONNECTION_MESSAGES[getFailureKind(error)] || refused);
      setIsSaving(false);
    }
  };
  return { save, isSaving, problem };
};

const PANELS = {
  phrase: ['Your phrase', PhraseForm],
  pin: ['Alarm PIN', PinForm],
  add: ['Add a guardian', AddGuardian],
  guardian: ['Guardian', GuardianForm],
  request: ['Guardian request', GuardianRequest],
  details: ['Your details', DetailsForm],
  password: ['Password and sign-ins', PasswordForm],
  practise: ['Practise', VoiceTriggerCard],
  mic: ['Microphone', PermissionHelp],
  location: ['Location', PermissionHelp],
};

export const SetupPanel = ({ setup, panel }) => {
  const [name, id] = panel.name.split(':');
  const saving = useSaving(panel);
  const back = useRef(null);
  const [title, Form] = PANELS[name] || [];

  useEffect(() => {
    if (!Form) {
      panel.close();
      return undefined;
    }
    const opener = document.activeElement;
    back.current.focus();
    // The page behind is usable again only after this has closed.
    return () => requestAnimationFrame(() => opener?.isConnected && opener.focus());
  }, []);

  if (!Form) return null;
  return (
    <section
      role="dialog"
      aria-label={title}
      onKeyDown={(event) => event.key === 'Escape' && panel.close()}
      className="page-light absolute inset-0 z-20 flex animate-rise flex-col"
    >
      <div className="mx-auto flex w-full max-w-xl shrink-0 items-center gap-2 px-3 pt-1">
        <button ref={back} type="button" onClick={panel.close} aria-label="Back" className="grid h-12 w-12 shrink-0 cursor-pointer place-items-center rounded-full transition-transform duration-quick ease-settle active:scale-[0.96]">
          <ArrowLeft className="h-6 w-6" aria-hidden="true" />
        </button>
        <h2 className="text-title">{title}</h2>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-8 pt-3">
        <div className="mx-auto max-w-xl">
          <Form setup={setup} panel={panel} name={name} id={id} {...saving} />
        </div>
      </div>
    </section>
  );
};

export default SetupPanel;
