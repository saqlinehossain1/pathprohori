import React, { useContext, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import AuthLayout, { FormError, SlowNotice } from '../components/auth/AuthLayout';
import Button from '../components/common/Button';
import Input, { fieldClass } from '../components/common/Input';
import PasswordInput from '../components/common/PasswordInput';
import { AuthContext } from '../context/AuthContext';
import { cn } from '../utils/cn';
import { CONNECTION_MESSAGES, getFailureKind } from '../utils/requestError';
import { MIN_PASSWORD_LENGTH, checkEmail, checkName, checkNewPassword, checkPhone } from '../utils/validation';

const ROLES = [
  {
    value: 'commuter',
    label: 'Commuter',
    detail: 'You travel. Your guardians can follow your ride and get your SOS.',
  },
  {
    value: 'guardian',
    label: 'Guardian',
    detail: 'You look after someone. You are alerted when they need help.',
  },
];

// In the order they appear, so focus goes to the first problem.
const CHECKS = { name: checkName, email: checkEmail, phone: checkPhone, password: checkNewPassword };

const linkClass = 'font-semibold text-primary underline underline-offset-4';

export const Register = () => {
  const { register } = useContext(AuthContext);
  const location = useLocation();
  const formRef = useRef(null);

  const [values, setValues] = useState({
    role: 'commuter',
    name: '',
    email: '',
    phone: '',
    password: '',
    gender: 'other',
  });
  const [errors, setErrors] = useState({});
  const [emailTaken, setEmailTaken] = useState(false);
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = ({ target: { name, value } }) => {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
    if (name === 'email') setEmailTaken(false);
  };

  // Check a field when it is left, but do not complain about one that was only passed through.
  const handleBlur = ({ target: { name, value } }) => {
    if (value) setErrors((current) => ({ ...current, [name]: CHECKS[name](value) }));
  };

  const focusField = (name) => formRef.current?.elements[name]?.focus();

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (loading) return;
    setFormError('');

    const found = Object.fromEntries(Object.entries(CHECKS).map(([name, check]) => [name, check(values[name])]));
    setErrors(found);
    const firstProblem = Object.keys(CHECKS).find((name) => found[name]);
    if (firstProblem) return focusField(firstProblem);

    setLoading(true);
    try {
      // App opens the next page as soon as the user is known.
      await register({
        ...values,
        name: values.name.trim(),
        email: values.email.trim(),
        phone: values.phone.trim(),
      });
    } catch (error) {
      const kind = getFailureKind(error);
      const message = error.response?.data?.message;
      if (kind !== 'refused') {
        setFormError(CONNECTION_MESSAGES[kind]);
      } else if (/already exists/i.test(message || '')) {
        setEmailTaken(true);
        focusField('email');
      } else {
        setFormError(message || 'Your account was not created. Check your details and try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const field = (name) => ({
    name,
    value: values[name],
    onChange: handleChange,
    onBlur: handleBlur,
    error: errors[name],
  });

  return (
    <AuthLayout title="Create an account">
      <FormError>{formError}</FormError>

      <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-5">
        <fieldset>
          <legend className="mb-1.5 text-small font-semibold">How will you use Path Prohori?</legend>
          <div className="space-y-2">
            {ROLES.map(({ value, label, detail }) => {
              const checked = values.role === value;
              return (
                <label
                  key={value}
                  className={cn(
                    'flex min-h-[64px] cursor-pointer items-start gap-3 rounded-control border-[1.5px] px-4 py-3',
                    checked ? 'border-primary bg-tint' : 'border-edge'
                  )}
                >
                  <input
                    type="radio"
                    name="role"
                    value={value}
                    checked={checked}
                    onChange={handleChange}
                    className="mt-0.5 h-5 w-5 shrink-0 accent-[rgb(var(--c-primary))]"
                  />
                  <span>
                    <span className="block text-body font-semibold">{label}</span>
                    <span className="block text-small text-muted">{detail}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <Input label="Name" type="text" autoComplete="name" enterKeyHint="next" {...field('name')} />
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="next"
          {...field('email')}
          error={
            emailTaken ? (
              <>
                This email already has an account.{' '}
                <Link to="/login" state={location.state} className={linkClass}>
                  Sign in instead
                </Link>
              </>
            ) : (
              errors.email
            )
          }
        />
        <Input
          label="Phone (optional)"
          type="tel"
          autoComplete="tel"
          enterKeyHint="next"
          hint={
            values.role === 'guardian'
              ? 'SOS texts and calls go to this number. Without it you can miss one.'
              : 'So your guardians can call you.'
          }
          {...field('phone')}
        />
        <PasswordInput
          label="Password"
          autoComplete="new-password"
          enterKeyHint="go"
          hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}
          {...field('password')}
        />
        <div>
          <label htmlFor="gender" className="mb-1.5 block text-small font-semibold">
            Gender (optional)
          </label>
          <select
            id="gender"
            name="gender"
            value={values.gender}
            onChange={handleChange}
            aria-describedby="gender-hint"
            className={fieldClass}
          >
            <option value="other">Other or prefer not to say</option>
            <option value="female">Female</option>
            <option value="male">Male</option>
          </select>
          <p id="gender-hint" className="mt-1.5 text-small text-muted">
            Sets your icon on the map.
          </p>
        </div>

        <div>
          <Button type="submit" className="w-full" loading={loading} loadingText="Creating account">
            Create account
          </Button>
          <SlowNotice active={loading} />
        </div>
      </form>

      <p className="mt-4 flex flex-wrap items-center gap-x-1.5 text-body text-muted">
        Already have an account?
        <Link to="/login" state={location.state} className={`inline-flex min-h-touch items-center ${linkClass}`}>
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
};

export default Register;
