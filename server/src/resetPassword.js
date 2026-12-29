// Gives one account a new random password and shows it once.
// Run in the server folder: node src/resetPassword.js person@example.com
import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import { requireEnv } from './config/env.js';
import { User } from './models/User.js';

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error('Write the email after the command: node src/resetPassword.js person@example.com');
  process.exit(1);
}
requireEnv('MONGO_URI');

try {
  await mongoose.connect(process.env.MONGO_URI);
  const user = await User.findOne({ email });
  if (!user) throw new Error(`There is no account for ${email}.`);
  const password = randomBytes(12).toString('base64url');
  user.password = password;
  await user.save();
  console.log(`New password for ${email} (${user.role}): ${password}`);
  console.log('Phones that are signed in now stay signed in until JWT_SECRET changes.');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
