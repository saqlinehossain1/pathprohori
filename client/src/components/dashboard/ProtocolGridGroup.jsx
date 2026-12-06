import React from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldAlert,
  Mic,
  UserCheck,
  PhoneCall,
  Lock,
  Navigation,
  ArrowRight,
  Shield,
} from 'lucide-react';

export const ProtocolGridGroup = () => {
  const protocols = [
    {
      title: 'Danger Radar',
      category: 'Threat Map',
      badge: '24 Alerts',
      badgeColor: 'text-amber-700 bg-amber-50 border-amber-200/80',
      activeIconColor: 'group-hover:text-amber-600 group-hover:bg-amber-50 group-hover:border-amber-200',
      path: '/live-danger-feed',
      icon: ShieldAlert,
    },
    {
      title: 'Voice SOS Duress',
      category: 'Stealth Audio',
      badge: 'Hands-Free',
      badgeColor: 'text-sky-700 bg-sky-50 border-sky-200/80',
      activeIconColor: 'group-hover:text-sky-600 group-hover:bg-sky-50 group-hover:border-sky-200',
      path: '/voice-settings',
      icon: Mic,
    },
    {
      title: 'Guardian Protocol',
      category: 'Live Dispatch',
      badge: 'Synced',
      badgeColor: 'text-emerald-700 bg-emerald-50 border-emerald-200/80',
      activeIconColor: 'group-hover:text-emerald-600 group-hover:bg-emerald-50 group-hover:border-emerald-200',
      path: '/profile',
      icon: UserCheck,
    },
    {
      title: 'Emergency Dial',
      category: 'National 999',
      badge: 'Hotline',
      badgeColor: 'text-rose-700 bg-rose-50 border-rose-200/80',
      activeIconColor: 'group-hover:text-rose-600 group-hover:bg-rose-50 group-hover:border-rose-200',
      href: 'tel:999',
      path: '/profile',
      icon: PhoneCall,
    },
    {
      title: 'Privacy 48h Vault',
      category: 'Zero-Trace',
      badge: 'Auto-Purge',
      badgeColor: 'text-indigo-700 bg-indigo-50 border-indigo-200/80',
      activeIconColor: 'group-hover:text-indigo-600 group-hover:bg-indigo-50 group-hover:border-indigo-200',
      path: '/profile',
      icon: Lock,
    },
    {
      title: 'Log Safe Ride',
      category: 'Transit GPS',
      badge: 'GPS Loop',
      badgeColor: 'text-rose-700 bg-rose-50 border-rose-200/80',
      activeIconColor: 'group-hover:text-rose-600 group-hover:bg-rose-50 group-hover:border-rose-200',
      path: '/log-journey',
      icon: Navigation,
    },
  ];

  return (
    <div className="bento-container p-4 sm:p-6 shadow-card border border-white/80 space-y-3.5 sm:space-y-4">
      {/* Container Header */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
          <h4 className="text-[11px] sm:text-xs font-black uppercase tracking-widest text-slate-800 font-display">
            Security Protocols & Operations
          </h4>
        </div>
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider shrink-0">
          6 Synced
        </span>
      </div>

      {/* Compact icon-focused mobile grid with hover tooltips */}
      <div className="grid grid-cols-3 gap-2 md:hidden">
        {protocols.map((item, idx) => {
          const Icon = item.icon;
          const cardContent = (
            <>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center border border-slate-200/90 bg-white text-slate-700 shadow-2xs group-hover:text-rose-600 group-hover:border-rose-200 transition-colors">
                <Icon className="w-5 h-5" />
              </div>
              <h5 className="text-[11px] font-extrabold text-slate-800 leading-tight text-center mt-2">
                {item.title}
              </h5>
            </>
          );

          if (item.href) {
            return (
              <a
                key={idx}
                href={item.href}
                title={`${item.title} — ${item.category} (${item.badge})`}
                aria-label={`${item.title} — ${item.category}`}
                className="glass-card min-h-[92px] rounded-2xl p-2.5 group flex flex-col items-center justify-center relative overflow-hidden active:scale-[0.96] transition-transform"
              >
                {cardContent}
              </a>
            );
          }

          return (
            <Link
              key={idx}
              to={item.path}
              title={`${item.title} — ${item.category} (${item.badge})`}
              aria-label={`${item.title} — ${item.category}`}
              className="glass-card min-h-[92px] rounded-2xl p-2.5 group flex flex-col items-center justify-center relative overflow-hidden active:scale-[0.96] transition-transform"
            >
              {cardContent}
            </Link>
          );
        })}
      </div>

      {/* Slowly moving action rail on larger screens. */}
      <div className="hidden md:block marquee-fade-mask overflow-hidden select-none">
        <div className="flex w-max items-stretch gap-3.5 animate-quick-actions">
        {[...protocols, ...protocols].map((item, idx) => {
          const Icon = item.icon;
          return (
            <Link
              key={idx}
              to={item.path}
              className="glass-card w-[172px] sm:w-[190px] shrink-0 rounded-2xl p-4 group flex flex-col justify-between relative overflow-hidden"
            >
              <div>
                {/* Top Row: De-saturated Icon (with micro-shadow) + Arrow */}
                <div className="flex items-center justify-between mb-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center border border-slate-200 bg-slate-50 text-slate-400 shadow-2xs transition-all duration-200 ${item.activeIconColor}`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-700 group-hover:translate-x-0.5 transition-all" />
                </div>

                {/* Middle: Title & Category */}
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  {item.category}
                </span>
                <h5 className="text-xs sm:text-[13px] font-extrabold text-slate-900 group-hover:text-rose-600 transition-colors mt-0.5 font-display tracking-tight leading-snug">
                  {item.title}
                </h5>
              </div>

              {/* Bottom: Pill Badge */}
              <div className="pt-3 mt-3 border-t border-slate-100">
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border ${item.badgeColor}`}
                >
                  {item.badge}
                </span>
              </div>
            </Link>
          );
        })}
        </div>
      </div>
    </div>
  );
};

export default ProtocolGridGroup;
