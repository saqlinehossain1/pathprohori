import React, { forwardRef, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import Input from './Input';

/** Password field with a show button. Set autoComplete to "current-password" or "new-password". */
export const PasswordInput = forwardRef(function PasswordInput(props, ref) {
  const [shown, setShown] = useState(false);
  const Icon = shown ? EyeOff : Eye;

  return (
    <Input
      ref={ref}
      type={shown ? 'text' : 'password'}
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      className="pr-14"
      {...props}
      action={
        <button
          type="button"
          onClick={() => setShown((value) => !value)}
          aria-label={shown ? 'Hide password' : 'Show password'}
          className="grid h-11 w-11 cursor-pointer place-items-center rounded-control text-muted hover:text-ink"
        >
          <Icon className="h-[22px] w-[22px]" aria-hidden="true" />
        </button>
      }
    />
  );
});

export default PasswordInput;
