// Turns every PIN still saved as readable text into a hash. PINs that people chose keep working.
// Run in the server folder, once, after the new server is published:
//   node src/movePins.js          counts the accounts and changes nothing
//   node src/movePins.js --save   moves them
import mongoose from 'mongoose';
import { requireEnv } from './config/env.js';
import { User } from './models/User.js';
import { movedPins } from './services/alarmPinService.js';

requireEnv('MONGO_URI');
const isSaving = process.argv.includes('--save');

try {
  await mongoose.connect(process.env.MONGO_URI);
  const users = await User.find({ $or: [{ duressPin: { $exists: true } }, { safetyPin: { $exists: true } }] }).select(
    '+normalPin +fakePin +safetyPin +duressPin'
  );
  let count = 0;
  for (const user of users) {
    const change = await movedPins(user);
    if (!change) continue;
    if (isSaving) {
      const entries = Object.entries(change);
      const $set = Object.fromEntries(entries.filter(([, value]) => value));
      const $unset = Object.fromEntries(entries.filter(([, value]) => !value).map(([field]) => [field, 1]));
      // Only if nobody changed a PIN in the meantime.
      const same = Object.fromEntries(['normalPin', 'fakePin', 'safetyPin', 'duressPin'].map((field) => [field, user[field] ?? null]));
      const { matchedCount } = await User.updateOne(
        { _id: user._id, ...same },
        { ...(Object.keys($set).length && { $set }), ...(Object.keys($unset).length && { $unset }) }
      );
      if (!matchedCount) continue;
    }
    count += 1;
  }
  console.log(isSaving ? `Moved the PINs of ${count} accounts.` : `${count} accounts have a readable PIN. Add --save to move them.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
