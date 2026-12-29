import React, { useState } from 'react';
import { ChevronDown, Eye, EyeOff } from 'lucide-react';
import { useVoice } from '../../hooks/useVoice';
import { cn } from '../../utils/cn';
import { getPhraseProblem, ownPhrase } from '../../utils/safetySetup';
import { explainSecret } from '../../utils/secretErrors';
import Button from '../common/Button';
import Input from '../common/Input';
import { CARD, Problem } from './formParts';
import { AccountPasswordField, PASSWORD_MISSING, PinField, secret } from './SecretFields';

export const PhraseForm = ({ setup, save, isSaving, problem }) => {
  const { saveSettings } = useVoice();
  const [phrase, setPhrase] = useState('');
  const [isShown, setIsShown] = useState(false);
  const [isOldShown, setIsOldShown] = useState(false);
  const [error, setError] = useState('');
  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const Icon = isShown ? EyeOff : Eye;

  const submit = (event) => {
    event.preventDefault();
    const wrong = getPhraseProblem(phrase);
    setError(wrong);
    setPasswordError(password ? '' : PASSWORD_MISSING);
    if (wrong || !password) return;
    save(() => saveSettings({ emergencyPhrase: phrase.trim().replace(/\s+/g, ' '), currentPassword: password }), 'Phrase saved. Practise it once.', explainSecret);
  };

  return (
    <>
      <form onSubmit={submit} noValidate className={cn(CARD, 'space-y-5 p-5')}>
        <Input
          label="New phrase"
          {...secret(isShown)}
          value={phrase}
          error={error}
          hint="Two or three English words you can say in a normal voice, but never say by chance."
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          maxLength={60}
          className="pr-14"
          onChange={(event) => {
            setPhrase(event.target.value);
            setError('');
          }}
          action={
            <button type="button" onClick={() => setIsShown(!isShown)} aria-label={isShown ? 'Hide phrase' : 'Show phrase'} className="grid h-11 w-11 cursor-pointer place-items-center rounded-control text-muted">
              <Icon className="h-[22px] w-[22px]" aria-hidden="true" />
            </button>
          }
        />
        <AccountPasswordField value={password} error={passwordError} onChange={setPassword} />
        <Problem>{problem}</Problem>
        <Button type="submit" className="w-full" loading={isSaving} loadingText="Saving">Save phrase</Button>
      </form>
      {ownPhrase(setup.user) && <div className="flex min-h-touch flex-wrap items-center gap-x-3 px-1 pt-3">
        <button type="button" aria-expanded={isOldShown} onClick={() => setIsOldShown(!isOldShown)} className="min-h-touch cursor-pointer font-bold text-primary">
          {isOldShown ? 'Hide it again' : 'Forgot the one you have now?'}
        </button>
        {isOldShown && <p className="min-w-0 break-words font-semibold">{setup.user.emergencyPhrase}</p>}
      </div>}
    </>
  );
};

/** The only place that speaks of a second PIN, and only after a tap. */
export const PinForm = ({ setup: { user }, save, isSaving, problem }) => {
  const { saveSettings } = useVoice();
  const [pin, setPin] = useState('');
  const [second, setSecond] = useState('');
  const [password, setPassword] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [errors, setErrors] = useState({});

  const submit = (event) => {
    event.preventDefault();
    const next = {};
    const isSecondOnly = !pin && second && user.hasNormalPin;
    if (pin.length !== 4 && !isSecondOnly) next.pin = 'Type 4 numbers.';
    if (second && second.length !== 4) next.second = 'Type 4 numbers.';
    else if (second && second === pin) next.second = 'Use a different PIN here.';
    if (!password) next.password = PASSWORD_MISSING;
    setErrors(next);
    if (Object.keys(next).length) return;
    save(() => saveSettings({ ...(pin && { normalPin: pin }), ...(second && { fakePin: second }), currentPassword: password }), 'PIN saved', explainSecret);
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-3">
      <div className={cn(CARD, 'p-5')}>
        <PinField label={user.hasNormalPin ? 'New PIN' : 'PIN, 4 numbers'} hint="You type it to turn your alarm off. Choose one that people near you cannot guess." value={pin} error={errors.pin} onChange={setPin} />
      </div>
      <div className={cn(CARD, 'overflow-hidden')}>
        <button type="button" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)} className="flex min-h-[64px] w-full cursor-pointer items-center gap-3 px-5 text-left font-semibold active:bg-tint">
          <span className="flex-1">If someone makes you type it</span>
          <ChevronDown className={cn('h-5 w-5 text-muted transition-transform duration-move', isOpen && 'rotate-180')} aria-hidden="true" />
        </button>
        {isOpen && (
          <div className="animate-rise space-y-3 px-5 pb-5">
            <p>Set a second PIN. The screen looks the same as with your real one, but the alarm stays on, and your guardians are told not to call you.</p>
            <PinField label="Second PIN" hint="A new one replaces the one from before. The app never shows if you have one." value={second} error={errors.second} onChange={setSecond} />
          </div>
        )}
      </div>
      <div className={cn(CARD, 'p-5')}>
        <AccountPasswordField value={password} error={errors.password} onChange={setPassword} />
      </div>
      <Problem>{problem}</Problem>
      <Button type="submit" className="w-full" loading={isSaving} loadingText="Saving">Save PIN</Button>
    </form>
  );
};
