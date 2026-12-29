import React from 'react';
import { cn } from '../../utils/cn';

/** The owner's mark. Set only its height: it must never be stretched. The name always stands next to it or is said by the link around it. */
export const LogoMark = ({ className = 'h-8' }) => (
  <img src="/brand/mark.webp?v=2" alt="" width="151" height="192" className={cn('w-auto shrink-0', className)} />
);

/** Mark and name. The name is text in the page's own ink, so it belongs to the rest of the page. large adds the Bangla line. */
export const Logo = ({ large, className }) => (
  <span className={cn('flex min-w-0 items-center', large ? 'gap-3' : 'gap-2', className)}>
    <LogoMark className={large ? 'h-12' : 'h-8'} />
    <span className="min-w-0">
      <span className={cn('block truncate font-extrabold tracking-[-0.02em]', large ? 'text-title leading-tight' : 'text-body')}>Path Prohori</span>
      {large && <span lang="bn" className="block text-small leading-snug text-muted">নিরাপদ পথচলার বিশ্বস্ত সঙ্গী</span>}
    </span>
  </span>
);

export default Logo;
