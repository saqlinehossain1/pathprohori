import React from 'react';
import { Link } from 'react-router-dom';
import {
  VehicleTransitVector,
  HazardRadarVector,
  VoiceDuressVector,
  GuardianShieldVector,
} from '../common/DashboardVectors';
import { ArrowRight } from 'lucide-react';

export const QuickActionsCard = () => {
  const actions = [
    {
      title: 'Log Safe Journey',
      category: 'Transit Protection',
      desc: 'Live GPS corridor telemetry for CNG, Rickshaw, Bike, and Cab commutes',
      path: '/log-journey',
      tag: 'BIKE · CNG · CAB',
      tagColor: 'text-rose-700 bg-rose-50 border-rose-200/80',
      btnText: 'Start Journey',
      btnBg: 'bg-rose-600 hover:bg-rose-700 text-white',
      VectorComponent: VehicleTransitVector,
      vectorClass: 'w-20 h-16 group-hover:scale-105 transition-transform duration-300',
    },
    {
      title: 'Danger Feed & Radar',
      category: 'Threat Map',
      desc: 'Real-time crowdsourced incident warnings and verified safe corridors',
      path: '/live-danger-feed',
      tag: 'LIVE FEED ACTIVE',
      tagColor: 'text-amber-700 bg-amber-50 border-amber-200/80',
      btnText: 'Open Radar Feed',
      btnBg: 'bg-slate-900 hover:bg-slate-800 text-white',
      VectorComponent: HazardRadarVector,
      vectorClass: 'w-18 h-16 group-hover:scale-105 transition-transform duration-300',
    },
    {
      title: 'Voice SOS & Duress',
      category: 'Stealth Audio',
      desc: 'Hands-free emergency phrase trigger and covert distress code PIN',
      path: '/voice-settings',
      tag: 'HANDS-FREE MIC',
      tagColor: 'text-sky-700 bg-sky-50 border-sky-200/80',
      btnText: 'Voice Settings',
      btnBg: 'bg-slate-900 hover:bg-slate-800 text-white',
      VectorComponent: VoiceDuressVector,
      vectorClass: 'w-18 h-16 group-hover:scale-105 transition-transform duration-300',
    },
    {
      title: 'Guardian Protocol',
      category: 'Dispatch Network',
      desc: 'Instant emergency contacts sync, SMS alert, and live breadcrumbs',
      path: '/profile',
      tag: 'GUARDIANS SYNCED',
      tagColor: 'text-emerald-700 bg-emerald-50 border-emerald-200/80',
      btnText: 'Manage Protocol',
      btnBg: 'bg-slate-900 hover:bg-slate-800 text-white',
      VectorComponent: GuardianShieldVector,
      vectorClass: 'w-18 h-16 group-hover:scale-105 transition-transform duration-300',
    },
  ];

  return (
    <div className="space-y-4 pt-2">
      {/* Clean Section Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest font-display">
            Quick Operations
          </h3>
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
        </div>
        <span className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">
          Instant Commuter Shortcuts
        </span>
      </div>

      {/* Clean Card Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {actions.map((act, idx) => {
          const Vector = act.VectorComponent;
          return (
            <Link
              key={idx}
              to={act.path}
              className="reference-card p-5 bg-white flex flex-col justify-between group cursor-pointer relative overflow-hidden"
            >
              {/* Category & Title */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 font-display">
                    {act.category}
                  </span>
                  <span className="text-xs font-bold text-slate-300 group-hover:text-rose-600 group-hover:translate-x-0.5 transition-all">
                    →
                  </span>
                </div>

                <h4 className="text-base font-bold text-slate-900 group-hover:text-rose-600 transition-colors font-display tracking-tight leading-snug">
                  {act.title}
                </h4>

                <p className="text-xs text-slate-500 font-medium leading-relaxed mt-1 line-clamp-2">
                  {act.desc}
                </p>
              </div>

              {/* Graphic Vector */}
              <div className="my-3 flex items-center justify-center py-1">
                <Vector className={act.vectorClass} />
              </div>

              {/* Tag & Action Button */}
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <div>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${act.tagColor}`}
                  >
                    {act.tag}
                  </span>
                </div>

                <div
                  className={`w-full py-2 rounded-xl text-xs font-bold transition-all text-center flex items-center justify-center gap-1.5 shadow-2xs active:scale-[0.98] ${act.btnBg}`}
                >
                  <span>{act.btnText}</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
};

export default QuickActionsCard;
