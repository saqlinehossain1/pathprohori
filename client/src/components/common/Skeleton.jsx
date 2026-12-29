import React from 'react';
import { cn } from '../../utils/cn';

/** Placeholder with the shape of what is loading. Size it with className. */
export const Skeleton = ({ className = '' }) => (
  <div aria-hidden="true" className={cn('animate-wait h-4 rounded-control bg-tint', className)} />
);

export default Skeleton;
