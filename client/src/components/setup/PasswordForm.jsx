import React, { useContext, useState } from 'react';
import authApi from '../../api/authApi';
import { AuthContext } from '../../context/AuthContext';
import { cn } from '../../utils/cn';
import { getPushEndpoint } from '../../utils/pushNotifications';
import { explainSecret } from '../../utils/secretErrors';
import { checkNewPassword, MIN_PASSWORD_LENGTH } from '../../utils/validation';
import Button from '../common/Button';
import PasswordInput from '../common/PasswordInput';
import { CARD, Problem } from './formParts';

export const PasswordForm = ({ save, isSaving, problem }) => {
  const { renewSignIn } = useContext(AuthContext);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [errors, setErrors] = useState({});
  const [isOnlyOthers, setIsOnlyOthers] = useState(false);

  const send = (onlyOthers) => {
    const found = {
      current: current ? undefined : 'Type the password you have now.',
      next: onlyOthers ? undefined : checkNewPassword(next),
    };
    setErrors(found);
    if (found.current || found.next) return;
    setIsOnlyOthers(onlyOthers);
    save(
      async () => {
        const endpoint = await getPushEndpoint();
        const { token } = await authApi.changePassword({ currentPassword: current, endpoint, ...(!onlyOthers && { newPassword: next }) });
        renewSignIn(token);
      },
      onlyOthers ? 'All other phones are signed out' : 'Password changed. Other phones are signed out.',
      explainSecret
    );
  };

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        send(false);
      }}
      className={cn(CARD, 'space-y-5 p-5')}
    >
      <PasswordInput label="Password now" autoComplete="current-password" value={current} error={errors.current} onChange={(event) => setCurrent(event.target.value)} />
      <PasswordInput label="New password" autoComplete="new-password" hint={`At least ${MIN_PASSWORD_LENGTH} characters.`} value={next} error={errors.next} onChange={(event) => setNext(event.target.value)} />
      <Problem>{problem}</Problem>
      <div className="space-y-3">
        <Button type="submit" className="w-full" loading={isSaving && !isOnlyOthers} disabled={isSaving} loadingText="Saving">Change password</Button>
        <Button type="button" variant="secondary" className="w-full" loading={isSaving && isOnlyOthers} disabled={isSaving} loadingText="Signing out" onClick={() => send(true)}>Only sign out other phones</Button>
      </div>
      <p className="text-small text-muted">Both sign out every other phone. A ride that runs on one of them stops sending its location.</p>
    </form>
  );
};
