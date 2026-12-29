import React, { useEffect, useState } from 'react';
import { Clock, Link2, Loader2, Search, Trash2 } from 'lucide-react';
import authApi from '../../api/authApi';
import { useConfirm, useToast } from '../../context/FeedbackContext';
import { useGuardians } from '../../context/GuardianContext';
import { cn } from '../../utils/cn';
import { CONNECTION_MESSAGES, getFailureKind } from '../../utils/requestError';
import Button from '../common/Button';
import Input from '../common/Input';
import { Face } from '../home/HomeParts';
import { CARD, PRESS, Problem } from './formParts';

export const MAX_GUARDIANS = 3;
const NO_PHONE = 'No phone number, so no SMS or call';
export const guardianId = (guardian) => String(guardian.user || guardian._id);

const isNumber = (text) => /^[+\d\s()-]+$/.test(text);
/** The server only finds a full email or a full phone number, so it is asked only then. */
const isComplete = (text) => (isNumber(text) ? text.replace(/\D/g, '').length >= 10 : /^\S+@\S+\.\S{2,}$/.test(text));

/** The server's own words for a refusal ("said no", "3 guardians"), and ours when it never answered. */
const whyNot = (error) => CONNECTION_MESSAGES[getFailureKind(error)] || error.response?.data?.message || 'The request was not sent. Try again.';

/** Their profile, as far as a stranger may see it, and the way to ask them. */
const PersonCard = ({ person, state, isSending, isOff, onAsk }) => {
  const first = person.name.split(' ')[0];
  return (
    <li>
      <div className="surface-deep streets overflow-hidden rounded-sheet p-5 text-center shadow-float">
        <Face name={person.name} photo={person.avatarUrl} className="mx-auto h-24 w-24 border-4 text-alert" />
        <h3 className="line-clamp-2 break-words pt-3 text-title">{person.name}</h3>
        <p className="text-deep-muted">{person.hasPhone ? 'Has a phone number' : NO_PHONE}</p>
        {state ? (
          <p className="mt-4 flex min-h-control items-center justify-center gap-2 rounded-control bg-white/15 font-bold">
            {state === 'waiting' && <Clock className="h-5 w-5" aria-hidden="true" />}
            {state === 'waiting' ? 'Waiting for an answer' : 'Already your guardian'}
          </p>
        ) : (
          <button type="button" disabled={isOff} onClick={onAsk} aria-label={`Send request to ${person.name}`} className={cn('mt-4 flex min-h-control w-full items-center justify-center gap-2 rounded-control bg-white font-bold text-deep disabled:opacity-60', PRESS)}>
            {isSending && <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />}
            {isSending ? 'Sending' : 'Send request'}
          </button>
        )}
      </div>
      {!state && <p className="text-pretty px-1 pt-3 text-small text-muted">{first} gets your alarm only after saying yes.</p>}
    </li>
  );
};

/** For someone without an account, such as a parent: a link they open to say yes. */
const LinkForm = ({ phone, isSaving, onMake }) => {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const make = (event) => {
    event.preventDefault();
    if (name.trim()) onMake({ name: name.trim(), phone });
    else setError('Type their name.');
  };
  return (
    <form noValidate onSubmit={make} className={cn(CARD, 'space-y-4 p-5')}>
      <div>
        <h3 className="text-lead font-bold">This number has no account</h3>
        <p className="text-pretty pt-1 text-muted">They can still be your guardian. Make a link and send it to them. After they say yes, they get your alarm by SMS and call.</p>
      </div>
      <Input label="Their name" value={name} maxLength={80} autoComplete="off" enterKeyHint="done" error={error} onChange={(event) => { setName(event.target.value); setError(''); }} />
      <Button type="submit" className="w-full" loading={isSaving} loadingText="Making the link">
        <Link2 className="h-5 w-5" aria-hidden="true" />
        Make a link
      </Button>
    </form>
  );
};

export const AddGuardian = ({ setup: { guardians }, panel }) => {
  const { sent, ask } = useGuardians();
  const toast = useToast();
  const [text, setText] = useState('');
  const [found, setFound] = useState(null);
  const [error, setError] = useState('');
  const [sendingTo, setSendingTo] = useState(null);
  const query = text.trim();
  const isReady = isComplete(query);

  useEffect(() => {
    setFound(null);
    setError('');
    if (!isReady) return undefined;
    let isOld = false;
    const timer = setTimeout(async () => {
      try {
        const people = await authApi.searchUsers(query);
        if (!isOld) setFound(Array.isArray(people) ? people : []);
      } catch (failure) {
        console.error('Search failed:', failure);
        if (!isOld) setError(CONNECTION_MESSAGES[getFailureKind(failure)] || 'The search did not work. Try again.');
      }
    }, 350);
    return () => {
      isOld = true;
      clearTimeout(timer);
    };
  }, [query, isReady]);

  const waiting = sent.filter(({ status }) => status === 'waiting');
  if (!sendingTo && guardians.length + waiting.length >= MAX_GUARDIANS) {
    return (
      <p className={cn(CARD, 'text-pretty p-5')}>
        {waiting.length ? `You can have ${MAX_GUARDIANS} guardians, with those who have not answered yet. Take back a request or remove a guardian to ask someone else.` : `You have ${MAX_GUARDIANS} guardians, and that is the most you can have. Remove one to add another.`}
      </p>
    );
  }

  const send = async (id, person, then) => {
    setSendingTo(id);
    setError('');
    try {
      then(await ask({ relationship: 'Guardian', ...person }));
    } catch (failure) {
      console.error('The request was not sent:', failure);
      setError(whyNot(failure));
      setSendingTo(null);
    }
  };
  const askPerson = ({ _id, name }) =>
    send(_id, { userId: _id }, () => {
      toast(`Request sent to ${name}`);
      panel.close();
    });
  const makeLink = (person) => send('link', person, ({ linkId }) => panel.swap(`request:${linkId}`));

  // For one pair of people there is one request, and its id ends in the id of the one who was asked.
  const stateOf = ({ _id }) => {
    if (guardians.some((guardian) => guardianId(guardian) === _id)) return 'guardian';
    return waiting.some((request) => request._id.endsWith(`_${_id}`)) ? 'waiting' : null;
  };
  const isSearching = isReady && !found && !error;
  return (
    <div className="space-y-3">
      <Input
        label="Their full phone number or email"
        type="search"
        enterKeyHint="search"
        value={text}
        placeholder="01711 000000"
        autoComplete="off"
        onChange={(event) => setText(event.target.value)}
        className="pr-12"
        action={<span className="pointer-events-none mr-3 text-muted">{isSearching ? <Loader2 className="h-[22px] w-[22px] animate-spin" aria-hidden="true" /> : <Search className="h-[22px] w-[22px]" aria-hidden="true" />}</span>}
      />
      <Problem>{error}</Problem>
      {found?.length > 0 && (
        <ul className="space-y-4">
          {found.map((person) => (
            <PersonCard key={person._id} person={person} state={sendingTo === person._id ? null : stateOf(person)} isSending={sendingTo === person._id} isOff={Boolean(sendingTo)} onAsk={() => askPerson(person)} />
          ))}
        </ul>
      )}
      {found?.length === 0 && isNumber(query) && <LinkForm phone={query} isSaving={sendingTo === 'link'} onMake={makeLink} />}
      <p role="status" className="text-pretty px-1 text-small text-muted">
        {isSearching && 'Searching'}
        {found?.length === 0 && (isNumber(query) ? 'Check every digit first.' : `Nobody found for "${query}". Check every letter, or search for their phone number.`)}
        {!isReady && 'Choose someone who picks up the phone at night. They have to say yes first.'}
      </p>
    </div>
  );
};

const RELATIONS = ['Family', 'Spouse', 'Friend', 'Guardian', 'Emergency Contact'];

export const GuardianForm = ({ setup: { guardians, saveProfile }, panel, id, save, isSaving, problem }) => {
  const person = guardians.find((guardian) => guardianId(guardian) === id);
  const [relation, setRelation] = useState(person?.relationship || 'Guardian');
  const confirm = useConfirm();
  useEffect(() => {
    if (!person) panel.close();
  }, []);
  if (!person) return null;

  const others = guardians.filter((guardian) => guardian !== person);
  const remove = async () => {
    const isSure = await confirm({
      title: `Remove ${person.name}?`,
      message: others.length ? 'They will not get your alarm any more.' : 'Then nobody you know gets your alarm.',
      confirmLabel: 'Remove',
      danger: true,
    });
    if (isSure) save(() => saveProfile({ guardians: others }), `${person.name} removed`);
  };

  return (
    <>
      <div className={cn(CARD, 'p-5')}>
        <div className="flex items-center gap-4">
          <Face name={person.name || 'Guardian'} photo={person.avatarUrl} className="h-16 w-16 text-title" />
          <div className="min-w-0">
            <h2 className="line-clamp-2 break-words text-lead font-bold">{person.name || 'Guardian'}</h2>
            <p className="text-small text-muted">{person.phone || NO_PHONE}</p>
          </div>
        </div>
        <fieldset className="mt-5">
          <legend className="pb-2 text-small font-semibold">Who they are to you</legend>
          <div className="flex flex-wrap gap-2">
            {RELATIONS.map((name) => (
              <button key={name} type="button" aria-pressed={relation === name} onClick={() => setRelation(name)} className={cn('min-h-touch rounded-full px-4 font-semibold', PRESS, relation === name ? 'bg-tint text-primary shadow-[inset_0_0_0_2px_rgb(var(--c-primary))]' : 'bg-tint/60')}>
                {name === 'Emergency Contact' ? 'Someone else' : name}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="mt-5 space-y-3">
          <Problem>{problem}</Problem>
          <Button className="w-full" loading={isSaving} loadingText="Saving" onClick={() => save(() => saveProfile({ guardians: guardians.map((guardian) => (guardian === person ? { ...person, relationship: relation } : guardian)) }), 'Saved')}>
            Save
          </Button>
        </div>
      </div>
      <button type="button" disabled={isSaving} onClick={remove} className={cn('mx-auto mt-4 flex min-h-touch items-center gap-2 px-4 font-bold text-danger', PRESS)}>
        <Trash2 className="h-5 w-5" aria-hidden="true" />
        Remove as guardian
      </button>
    </>
  );
};
