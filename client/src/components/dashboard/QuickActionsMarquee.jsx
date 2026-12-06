import React from 'react';
import { Link } from 'react-router-dom';
import {
  Navigation,
  ShieldAlert,
  Mic,
  UserCheck,
  Radio,
  PhoneCall,
  Lock,
  ArrowRight,
} from 'lucide-react';

export const QuickActionsMarquee = () => {
  const quickShortcuts = [
    {
      title: 'Log Safe Ride',
      badge: 'GPS LOOP',
      path: '/log-journey',
      icon: Navigation,
      color: 'text-rose-600 bg-rose-50 border-rose-100',
    },
    {
      title: 'Danger Radar',
      badge: '24 ALERTS',
      path: '/live-danger-feed',
      icon: ShieldAlert,
      color: 'text-amber-600 bg-amber-50 border-amber-100',
    },
    {
      title: 'Voice SOS Duress',
      badge: 'HANDS-FREE',
      path: '/voice-settings',
      icon: Mic,
      color: 'text-sky-600 bg-sky-50 border-sky-100',
    },
    {
      title: 'Guardian Protocol',
      badge: 'SYNCED',
      path: '/profile',
      icon: UserCheck,
      color: 'text-emerald-600 bg-emerald-50 border-emerald-100',
    },
    {
      title: 'Emergency Dial',
      badge: 'HOTLINE',
      path: '/profile',
      icon: PhoneCall,
      color: 'text-red-600 bg-red-50 border-red-100',
    },
    {
      title: 'Privacy 48h Vault',
      badge: 'AUTO-PURGE',
      path: '/profile',
      icon: Lock,
      color: 'text-indigo-600 bg-indigo-50 border-indigo-100',
    },
  ];

  // Duplicate list to achieve continuous seamless marquee animation
  const items = [...quickShortcuts, ...quickShortcuts, ...quickShortcuts];

  return (
    <div className="relative w-full py-1">
      {/* Side Fade Mask Container */}
      <div className="marquee-fade-mask overflow-hidden select-none">
        <div className="flex items-center gap-3.5 w-max animate-marquee-slow pause-on-hover">
          {items.map((item, idx) => {
            const Icon = item.icon;
            return (
              <Link
                key={idx}
                to={item.path}
                className="flex items-center gap-3 px-4 py-2.5 rounded-2xl glass-card border border-white/90 shadow-2xs hover:shadow-md transition-all duration-200 group cursor-pointer shrink-0"
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center border shrink-0 transition-transform group-hover:scale-105 ${item.color}`}
                >
                  <Icon className="w-4 h-4" />
                </div>

                <div className="min-w-0">
                  <span className="text-xs font-bold text-slate-900 group-hover:text-rose-600 transition-colors block leading-tight whitespace-nowrap">
                    {item.title}
                  </span>
                  <span className="text-[9px] font-black tracking-wider uppercase text-slate-400 block mt-0.5 whitespace-nowrap">
                    {item.badge}
                  </span>
                </div>

                <ArrowRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-rose-600 group-hover:translate-x-0.5 transition-all ml-1 shrink-0" />
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default QuickActionsMarquee;
