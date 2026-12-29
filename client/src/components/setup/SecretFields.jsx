import React, { useContext, useState } from 'react';
import authApi from '../../api/authApi';
import { AuthContext } from '../../context/AuthContext';
import { explainSecret } from '../../utils/secretErrors';
import Button from '../common/Button';
import Input from '../common/Input';
import { Problem } from './formParts';

// Dots without a password field, so the browser neither offers to save a secret nor fills in the account password:
// the phone may be in someone else's hands.
const canMask = typeof CSS !== 'undefined' && CSS.supports('-webkit-text-security', 'disc');
export const secret = (isShown) => (canMask || isShown ? { type: 'text', style: isShown ? undefined : { WebkitTextSecurity: 'disc' } } : { type: 'password' });

export const PinField = ({ value, onChange, ...props }) => (
  <Input {...secret(false)} inputMode="numeric" autoComplete="off" maxLength={4} value={value} onChange={(event) => onChange(event.target.value.replace(/\D/g, ''))} className="text-center text-title tracking-[0.5em]" {...props} />
);

export const AccountPasswordField = ({ value, onChange, ...props }) => (
  <Input
    label="Account password"
    hint="The one you sign in with. So nobody else can change this on your phone."
    {...secret(false)}
    value={value}
    autoComplete="off"
    autoCapitalize="none"
    autoCorrect="off"
    spellCheck={false}
    onChange={(event) => onChange(event.target.value)}
    {...props}
  />
);

export const PASSWORD_MISSING = 'Type your account password.';

/** For someone without a PIN, right where one is needed. onMade gets the new PIN once it is saved. */
export const MakePin = ({ intro, action, onMade }) => {
  const { setUser } = useContext(AuthContext);
  const [pin, setPin] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [problem, setProblem] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    const next = {};
    if (pin.length !== 4) next.pin = 'Type 4 numbers.';
    if (!password) next.password = PASSWORD_MISSING;
    setErrors(next);
    setProblem('');
    if (next.pin || next.password) return;
    setIsSaving(true);
    try {
      const saved = await authApi.updateProfile({ normalPin: pin, currentPassword: password });
      setUser((now) => ({ ...now, ...saved }));
      onMade(pin);
    } catch (error) {
      setProblem(explainSecret(error));
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <p>{intro}</p>
      <PinField label="New PIN, 4 numbers" hint="Choose one that people near you cannot guess." value={pin} error={errors.pin} onChange={setPin} />
      <AccountPasswordField value={password} error={errors.password} onChange={setPassword} />
      <Problem>{problem}</Problem>
      <Button type="submit" className="w-full" loading={isSaving} loadingText="Saving">{action}</Button>
    </form>
  );
};
