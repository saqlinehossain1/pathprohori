import { User } from '../models/User.js';
import { Incident } from '../models/Incident.js';

export const seedDemoUsers = async () => {
  try {
    // These passwords are public. Never add an operator or admin: they see everyone's alarms.
    const userSeedList = [
      {
        name: 'Md Saqline Hossain',
        email: 'saqline.hossain@g.bracu.ac.bd',
        password: 'Saqline2026!',
        role: 'commuter',
        phone: '+880 1711-123456',
        emergencyPhrase: 'Copper Umbrella',
        normalPin: '1234',
        fakePin: '5678',
      },
      {
        name: 'Badrunnaher Pantho',
        email: 'badrunnaher.pantho@g.bracu.ac.bd',
        password: 'Pantho2026!',
        role: 'guardian',
        phone: '+880 1811-234567',
        emergencyPhrase: 'Silent Crimson',
        normalPin: '2345',
        fakePin: '6789',
      },
      {
        name: 'Demo Commuter',
        email: 'commuter@pathprohori.com',
        password: 'pass1234',
        role: 'commuter',
        phone: '+880 1700-111222',
        emergencyPhrase: 'Copper Umbrella',
        normalPin: '1111',
        fakePin: '2222',
      },
      {
        name: 'Demo Guardian',
        email: 'guardian@pathprohori.com',
        password: 'pass1234',
        role: 'guardian',
        phone: '+880 1800-333444',
        emergencyPhrase: 'Safe Passage',
      },
    ];

    // Only missing accounts are made. One that is there keeps what its owner changed.
    for (const uData of userSeedList) {
      const existingUser = await User.findOne({ email: uData.email });
      if (!existingUser) {
        await User.create(uData);
        console.log(`[Database Seed] Created account: ${uData.email}`);
      }
    }

    // Ensure guardian link between Md Saqline Hossain and Badrunnaher Pantho
    const saqline = await User.findOne({ email: 'saqline.hossain@g.bracu.ac.bd' });
    const pantho = await User.findOne({ email: 'badrunnaher.pantho@g.bracu.ac.bd' });

    if (saqline && (!saqline.guardians || saqline.guardians.length === 0)) {
      saqline.guardians = [
        {
          name: 'Badrunnaher Pantho',
          email: 'badrunnaher.pantho@g.bracu.ac.bd',
          phone: '+880 1811-234567',
          relationship: 'Primary Guardian',
        },
      ];
      await saqline.save();
    }

    if (pantho && (!pantho.guardians || pantho.guardians.length === 0)) {
      pantho.guardians = [
        {
          name: 'Md Saqline Hossain',
          email: 'saqline.hossain@g.bracu.ac.bd',
          phone: '+880 1711-123456',
          relationship: 'Monitored Commuter',
        },
      ];
      await pantho.save();
    }
  } catch (err) {
    console.error('[Auth Seed Error]', err.message);
  }
};

export const seedInitialIncidents = async () => {
  // Disabled auto-seeding of dummy incidents so database stays clean for manual testing
};
