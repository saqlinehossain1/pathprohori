import dotenv from 'dotenv';

dotenv.config();

/** Stops the program when a setting is missing. A built-in spare value would be public with the code. */
export const requireEnv = (...names) => {
  const missing = names.filter((name) => !process.env[name]?.trim());
  if (!missing.length) return;
  console.error(`[Settings] Missing: ${missing.join(', ')}. Add them to server/.env, or to the host's environment settings.`);
  process.exit(1);
};
