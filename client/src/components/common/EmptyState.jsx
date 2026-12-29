import React from 'react';

/** Say whether nothing exists yet or a filter is hiding it. */
export const EmptyState = ({ icon: Icon, title, message, action }) => (
  <div className="flex flex-col items-center px-5 py-12 text-center">
    {Icon && <Icon className="mb-3 h-8 w-8 text-muted" aria-hidden="true" />}
    <p className="text-lead text-ink">{title}</p>
    {message && <p className="mt-1 max-w-sm text-pretty text-body text-muted">{message}</p>}
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export default EmptyState;
