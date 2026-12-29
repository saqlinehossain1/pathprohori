import mongoose from 'mongoose';
import { requireEnv } from './config/env.js';
import { Emergency } from './models/Emergency.js';

requireEnv('MONGO_URI');

const clearStaleEmergencies = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('[Database] Connected to MongoDB...');

    const result = await Emergency.updateMany({ status: 'ACTIVE' }, { $set: { status: 'RESOLVED', resolvedAt: new Date() } });
    console.log(`[Database Clean] Resolved ${result.modifiedCount} active test emergencies.`);

    await mongoose.disconnect();
    console.log('[Database] Disconnected cleanly.');
    process.exit(0);
  } catch (error) {
    console.error('[Clean Error]', error);
    process.exit(1);
  }
};

clearStaleEmergencies();
