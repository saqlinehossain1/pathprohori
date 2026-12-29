import React, { useContext, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import AuthLayout, { FormError, SlowNotice } from '../components/auth/AuthLayout';
import DemoAccounts from '../components/auth/DemoAccounts';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import PasswordInput from '../components/common/PasswordInput';
import { getPageName } from '../components/layout/navigation';
import { AuthContext } from '../context/AuthContext';
import { CONNECTION_MESSAGES, getFailureKind } from '../utils/requestError';
import { tooManyTries } from '../utils/secretErrors';
import { checkEmail } from '../utils/validation';

export const Login = () => {
  const { login, signInEnded } = useContext(AuthContext);
  const location = useLocation();
  const emailRef = useRef(null);
  const passwordRef = useRef(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const wantedPath = location.state?.from?.pathname;
  const wantedPage = wantedPath && wantedPath !== '/' && getPageName(wantedPath);

  const intro = [signInEnded && 'Your sign-in has ended. Sign in again.', wantedPage && `You will go to ${wantedPage} next.`].filter(Boolean).join(' ') || undefined;

  const change = (field, setValue) => (event) => {
    setValue(event.target.value);
    setFieldErrors((errors) => ({ ...errors, [field]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (loading) return;
    setFormError('');

    const errors = { email: checkEmail(email), password: password ? undefined : 'Enter your password' };
    setFieldErrors(errors);
    if (errors.email) return emailRef.current.focus();
    if (errors.password) return passwordRef.current.focus();

    setLoading(true);
    try {
      // App opens the next page as soon as the user is known.
      await login(email.trim(), password);
    } catch (error) {
      const kind = getFailureKind(error);
      if (kind === 'refused') {
        // The server does not say which of the two is wrong, and neither do we.
        setFormError(tooManyTries(error) || 'Wrong email or password. Check both and try again.');
        passwordRef.current?.focus();
      } else {
        setFormError(CONNECTION_MESSAGES[kind]);
      }
    } finally {
      setLoading(false);
    }
  };

  const fillDemoAccount = (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setFieldErrors({});
    setFormError('');
  };

  return (
    <AuthLayout title="Sign in" intro={intro}>
      <FormError>{formError}</FormError>

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <Input
          ref={emailRef}
          label="Email"
          type="email"
          name="email"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="next"
          value={email}
          onChange={change('email', setEmail)}
          error={fieldErrors.email}
        />
        <PasswordInput
          ref={passwordRef}
          label="Password"
          name="password"
          autoComplete="current-password"
          enterKeyHint="go"
          value={password}
          onChange={change('password', setPassword)}
          error={fieldErrors.password}
        />
        <div>
          <Button type="submit" className="w-full" loading={loading} loadingText="Signing in">
            Sign in
          </Button>
          <SlowNotice active={loading} />
        </div>
      </form>

      <p className="mt-4 flex flex-wrap items-center gap-x-1.5 text-body text-muted">
        New here?
        <Link
          to="/register"
          state={location.state}
          className="inline-flex min-h-touch items-center font-semibold text-primary underline underline-offset-4"
        >
          Create an account
        </Link>
      </p>

      <DemoAccounts onPick={fillDemoAccount} />
    </AuthLayout>
  );
};

export default Login;
