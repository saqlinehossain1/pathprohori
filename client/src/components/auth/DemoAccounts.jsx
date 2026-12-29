import React from 'react';

const ACCOUNTS = [
  { role: 'Commuter', email: 'saqline.hossain@g.bracu.ac.bd', password: 'Saqline2026!' },
  { role: 'Guardian', email: 'badrunnaher.pantho@g.bracu.ac.bd', password: 'Pantho2026!' },
];

/** Fills the sign-in form. Shown in the published app too, by the owner's choice, so these logins are public.
    Never add an operator or admin: they see everyone's alarms. */
export const DemoAccounts = ({ onPick }) => (
  <section aria-labelledby="demo-accounts" className="mt-8 border-t border-line pt-5">
    <h2 id="demo-accounts" className="text-small font-semibold">
      Demo accounts
    </h2>
    <p className="text-small text-muted">Shared by everyone. SOS sends real alerts, so do not try it here.</p>
    <div className="mt-3 grid grid-cols-2 gap-2">
      {ACCOUNTS.map(({ role, email, password }) => (
        <button
          key={role}
          type="button"
          onClick={() => onPick(email, password)}
          className="min-h-touch cursor-pointer rounded-control bg-surface px-4 text-small font-semibold text-primary shadow-raise transition-[background-color,transform] duration-quick ease-settle hover:bg-tint active:scale-[0.96]"
        >
          {role}
        </button>
      ))}
    </div>
  </section>
);

export default DemoAccounts;
