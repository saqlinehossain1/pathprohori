import React from 'react';
import {
  HazardRadarVector,
  SatelliteTelemetryVector,
  PrivacyVaultVector,
} from '../common/DashboardVectors';
import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export const StatsOverview = () => {
  const stats = [
    {
      title: 'Community Verified Hazards',
      value: '24 Reports',
      desc: 'Real-time crowdsourced and verified incident corridor alerts',
      tag: '98% Confirmed',
      tagColor: 'text-emerald-700 bg-emerald-50 border-emerald-200/80',
      statusText: 'Active Feed',
      statusColor: 'text-emerald-700 bg-emerald-50 border-emerald-200/80',
      path: '/live-danger-feed',
      VectorComponent: HazardRadarVector,
      vectorClass: 'w-20 h-20 group-hover:scale-105 transition-transform duration-300',
    },
    {
      title: 'Telemetry Heartbeat Ping',
      value: '15s Loop Active',
      desc: 'Automated signal-loss detection and continuous emergency check-in',
      tag: '0.2s Sync Latency',
      tagColor: 'text-sky-700 bg-sky-50 border-sky-200/80',
      statusText: 'Connected',
      statusColor: 'text-sky-700 bg-sky-50 border-sky-200/80',
      path: '/log-journey',
      VectorComponent: SatelliteTelemetryVector,
      vectorClass: 'w-20 h-20 group-hover:scale-105 transition-transform duration-300',
    },
    {
      title: 'Privacy Auto-Purge',
      value: '48h Lifespan',
      desc: 'Cryptographic wiping and zero-trace log cleanup for transit privacy',
      tag: 'Zero-Trace Policy',
      tagColor: 'text-indigo-700 bg-indigo-50 border-indigo-200/80',
      statusText: 'Enforced',
      statusColor: 'text-indigo-700 bg-indigo-50 border-indigo-200/80',
      path: '/profile',
      VectorComponent: PrivacyVaultVector,
      vectorClass: 'w-20 h-20 group-hover:scale-105 transition-transform duration-300',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-5">
      {stats.map((item, index) => {
        const Vector = item.VectorComponent;
        return (
          <div
            key={index}
            className="glass-card p-4 md:p-6 flex flex-col justify-between group relative overflow-hidden"
          >
            {/* Top Row: Category Label + Soft Status Badge */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] md:text-[11px] font-extrabold text-slate-400 uppercase tracking-wider font-display">
                {item.title}
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2 md:px-2.5 py-0.5 rounded-full text-[9px] md:text-[10px] font-extrabold uppercase tracking-wide border shrink-0 ${item.statusColor}`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
                {item.statusText}
              </span>
            </div>

            {/* Middle Row: Large Bold Metric + Normalized Vector Graphic */}
            <div className="flex items-center justify-between gap-3 my-2.5 md:my-4">
              <div className="min-w-0 flex-1">
                <h4 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-900 tracking-tight font-display">
                  {item.value}
                </h4>
                <p className="text-xs text-slate-500 font-medium leading-relaxed mt-1 line-clamp-2">
                  {item.desc}
                </p>
              </div>

              <div className="shrink-0 flex items-center justify-center">
                <Vector className="w-14 h-14 sm:w-16 sm:h-16 md:w-20 md:h-20 group-hover:scale-105 transition-transform duration-300" />
              </div>
            </div>

            {/* Bottom Row: Verified Tag + Action Link */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <span
                className={`inline-flex items-center px-2 md:px-2.5 py-0.5 rounded-full text-[10px] md:text-[11px] font-bold border ${item.tagColor}`}
              >
                {item.tag}
              </span>

              <Link
                to={item.path}
                className="text-[11px] font-bold text-slate-600 group-hover:text-rose-600 transition-colors flex items-center gap-1 py-1"
              >
                <span>Live Status</span>
                <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </Link>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default StatsOverview;
