import React, { useRef, useState } from 'react';
import { Camera, Loader2, Pencil, Plus } from 'lucide-react';
import Logo from '../components/common/Logo';
import uploadApi from '../api/uploadApi';
import { Face } from '../components/home/HomeParts';
import { guardianId, MAX_GUARDIANS } from '../components/setup/GuardianForms';
import { PRESS } from '../components/setup/formParts';
import { SetupPage, SetupTiles, usePanel } from '../components/setup/SetupPage';
import { REQUEST_WORDS } from '../components/setup/GuardianRequest';
import { useToast } from '../context/FeedbackContext';
import { useGuardians } from '../context/GuardianContext';
import { useSafetySetup } from '../hooks/useSafetySetup';
import { cn } from '../utils/cn';

const PhotoButton = ({ hasPhoto, onSave }) => {
  const [isSending, setIsSending] = useState(false);
  const input = useRef(null);
  const toast = useToast();

  const change = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setIsSending(true);
    try {
      await onSave({ avatarUrl: await uploadApi.uploadImage(file) });
      toast('Photo saved');
    } catch (error) {
      console.error('Photo failed:', error);
      toast('The photo was not saved. Check your connection and try again.', 'error');
    } finally {
      setIsSending(false);
    }
  };

  const Icon = isSending ? Loader2 : Camera;
  return (
    <>
      <input ref={input} type="file" accept="image/*" onChange={change} className="hidden" />
      <button
        type="button"
        disabled={isSending}
        onClick={() => input.current.click()}
        aria-label={isSending ? 'Saving your photo' : hasPhoto ? 'Change your photo' : 'Add your photo'}
        className={cn('absolute -right-2 bottom-0 grid h-11 w-11 place-items-center rounded-full bg-logo-petal text-logo-wine shadow-raise', PRESS)}
      >
        <Icon className={cn('h-5 w-5', isSending && 'animate-spin')} aria-hidden="true" />
      </button>
    </>
  );
};

/** Those who said yes first, then those who were asked. A place stays free while more can be asked. */
const Guardians = ({ people, asked, onOpen }) => {
  const taken = people.length + asked.filter(({ status }) => status === 'waiting').length;
  const free = Math.max(taken < MAX_GUARDIANS ? 1 : 0, MAX_GUARDIANS - people.length - asked.length);
  const slots = [...people.map((person) => ({ person, open: `guardian:${guardianId(person)}` })), ...asked.map((person) => ({ person, open: `request:${person._id}` })), ...Array.from({ length: free }, () => ({ open: 'add' }))];
  return (
  <section className="rounded-sheet bg-logo-petal p-4 shadow-raise">
    <h2 className="pb-3 font-bold">{people.length ? 'They get your alarm' : 'Nobody you know gets your alarm yet'}</h2>
    <ul className="grid grid-cols-3 gap-x-2 gap-y-4">
      {slots.map(({ person, open }, index) => {
        const name = person?.name || 'Guardian';
        const note = person?.status ? REQUEST_WORDS[person.status] : person && !person.phone && 'No number';
        return (
          <li key={person ? open : `free-${index}`}>
            <button type="button" aria-label={person ? undefined : 'Add a guardian'} onClick={() => onOpen(open)} className={cn('flex w-full flex-col items-center text-center', PRESS)}>
              {person ? (
                <Face name={name} photo={person.avatarUrl} className={cn('h-[72px] w-[72px] border-4 !border-surface text-title', person.status && 'opacity-50')} />
              ) : (
                <span className="grid h-[72px] w-[72px] place-items-center rounded-full border-2 border-dashed border-logo-wine text-logo-wine">
                  <Plus className="h-7 w-7" aria-hidden="true" />
                </span>
              )}
              <span className={cn('line-clamp-2 w-full break-words pt-1.5 text-small font-semibold', !person && 'text-logo-wine')}>{person ? name : 'Add'}</span>
              {note && <span className="text-small font-medium text-logo-wine">{note}</span>}
            </button>
          </li>
        );
      })}
    </ul>
  </section>
  );
};

export const ProfileSettings = () => {
  const setup = useSafetySetup();
  const panel = usePanel();
  const { user, guardians, checks, saveProfile } = setup;
  const { sent } = useGuardians();

  return (
    <SetupPage setup={setup} panel={panel}>
      <section className="surface-deep streets relative flex flex-col items-center overflow-hidden rounded-sheet p-5 text-center shadow-float">
        <button type="button" onClick={() => panel.open('details')} aria-label="Edit your details" className={cn('absolute right-3 top-3 grid h-12 w-12 place-items-center rounded-full bg-white/15', PRESS)}>
          <Pencil className="h-5 w-5" aria-hidden="true" />
        </button>
        <span className="relative">
          <Face name={user.name || 'You'} photo={user.avatarUrl} className="h-28 w-28 border-4 text-alert" />
          <PhotoButton hasPhoto={Boolean(user.avatarUrl)} onSave={saveProfile} />
        </span>
        <h1 className="line-clamp-2 w-full break-words pt-3 text-title leading-snug">{user.name}</h1>
        <p className="text-deep-muted">{user.phone || 'No phone number yet'}</p>
      </section>
      <Guardians people={guardians} asked={sent} onOpen={panel.open} />
      <SetupTiles checks={checks} onOpen={panel.open} />
      <footer className="flex justify-center pb-2 pt-5">
        <Logo large />
      </footer>
    </SetupPage>
  );
};

export default ProfileSettings;
