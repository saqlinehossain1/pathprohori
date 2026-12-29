import mongoose from 'mongoose';
import { requireEnv } from './config/env.js';
import { Incident } from './models/Incident.js';

requireEnv('MONGO_URI');

const clearAllIncidents = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('[Database] Connected to MongoDB...');

    const result = await Incident.deleteMany({});
    console.log(`[Database Purge] Successfully deleted ${result.deletedCount} incident records from MongoDB!`);

    await mongoose.disconnect();
    console.log('[Database] Disconnected cleanly.');
    process.exit(0);
  } catch (error) {
    console.error('[Purge Error]', error);
    process.exit(1);
  }
};

clearAllIncidents();
