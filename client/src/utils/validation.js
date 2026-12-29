export const MIN_PASSWORD_LENGTH = 8;

/** Each check returns what to do about the value, or undefined when it is fine. */
export const checkEmail = (value) => {
  if (!value.trim()) return 'Enter your email';
  if (!/^\S+@\S+\.\S+$/.test(value.trim())) return 'Enter a full email address, like name@example.com';
  return undefined;
};

export const checkName = (value) => (value.trim() ? undefined : 'Enter your name');

export const checkNewPassword = (value) =>
  value.length < MIN_PASSWORD_LENGTH ? `Use at least ${MIN_PASSWORD_LENGTH} characters` : undefined;

// The server skips SOS texts and calls to anything shorter.
export const checkPhone = (value) =>
  value.trim() && value.replace(/\D/g, '').length < 8 ? 'Enter the full phone number, or leave it empty' : undefined;
