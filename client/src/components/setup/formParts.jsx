import React from 'react';

export const CARD = 'rounded-sheet bg-surface shadow-raise';
export const PRESS = 'cursor-pointer transition-transform duration-quick ease-settle active:scale-[0.96]';

export const Problem = ({ children }) =>
  children ? <p role="alert" className="font-medium text-danger">{children}</p> : null;
