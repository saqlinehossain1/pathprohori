import React, { useState } from 'react';
import { cn } from '../../utils/cn';
import Button from '../common/Button';
import Input from '../common/Input';
import { CARD, Problem } from './formParts';

export const DetailsForm = ({ setup: { user, saveProfile }, panel, save, isSaving, problem }) => {
  const [name, setName] = useState(user.name || '');
  const [phone, setPhone] = useState(user.phone || '');
  const [error, setError] = useState('');

  const submit = (event) => {
    event.preventDefault();
    if (name.trim()) save(() => saveProfile({ name: name.trim(), phone: phone.trim() }), 'Details saved');
    else setError('Type your name. Your guardians see it.');
  };

  return (
    <form onSubmit={submit} noValidate className={cn(CARD, 'space-y-5 p-5')}>
      <Input
        label="Name"
        value={name}
        error={error}
        autoComplete="name"
        maxLength={80}
        onChange={(event) => {
          setName(event.target.value);
          setError('');
        }}
      />
      <Input label="Phone" type="tel" value={phone} placeholder="01711 000000" autoComplete="tel" maxLength={20} hint="Your guardians call this number when your alarm goes off." onChange={(event) => setPhone(event.target.value)} />
      <div>
        <p className="text-small font-semibold">Email</p>
        <p className="break-words pt-1">{user.email}</p>
        <p className="text-small text-muted">You sign in with it. It cannot be changed here.</p>
      </div>
      <Problem>{problem}</Problem>
      <div className="space-y-3">
        <Button type="submit" className="w-full" loading={isSaving} loadingText="Saving">Save details</Button>
        <Button type="button" variant="secondary" className="w-full" onClick={() => panel.swap('password')}>Password and sign-ins</Button>
      </div>
    </form>
  );
};
