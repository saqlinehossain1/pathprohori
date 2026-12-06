import React from 'react';

export const Footer = () => {
  return (
    <footer className="py-3 px-6 lg:px-8 text-xs text-slate-400 hidden md:block w-full z-20 border-t border-slate-100 bg-white/90 select-none pointer-events-auto shrink-0">
      <div className="w-full flex items-center justify-between">
        <span className="font-medium text-slate-500">
          © 2026 PATHPROHORI — Hyperlocal Transit & Personal Safety Infrastructure
        </span>
        <div className="flex items-center gap-4 text-[11px] font-semibold text-slate-400">
          <span className="hover:text-rose-600 cursor-pointer transition-colors">
            Privacy & 48-Hour Data Purge
          </span>
          <span className="text-slate-300">•</span>
          <span className="hover:text-rose-600 cursor-pointer transition-colors">
            Guardian Protocol
          </span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
