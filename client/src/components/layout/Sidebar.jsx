import React, { useContext, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import Modal from '../common/Modal';
import {
  LayoutDashboard,
  Navigation,
  ShieldAlert,
  Bell,
  Mic,
  User,
  PhoneCall,
  UserCheck,
  Shield,
  PlusCircle,
} from 'lucide-react';

export const Sidebar = () => {
  const { user } = useContext(AuthContext);
  const { unreadCount } = useNotifications();
  const navigate = useNavigate();
  const [showCallModal, setShowCallModal] = useState(false);

  const guardians = user?.guardians || [];
  const primaryGuardian = guardians[0];
  const primaryPhone = primaryGuardian?.phone || primaryGuardian?.contactPhone || '';

  const handleCallGuardianClick = () => {
    if (guardians.length === 1 && primaryPhone) {
      window.location.href = `tel:${primaryPhone}`;
      return;
    }
    setShowCallModal(true);
  };

  const navItems = [
    { label: 'Dashboard', path: '/', icon: LayoutDashboard },
    { label: 'Log Journey', path: '/log-journey', icon: Navigation },
    { label: 'Danger Feed', path: '/live-danger-feed', icon: ShieldAlert },
    { label: 'Notifications', path: '/notifications', icon: Bell },
    { label: 'Voice & Emergency', path: '/voice-settings', icon: Mic },
    { label: 'Profile', path: '/profile', icon: User },
  ];

  // User first 2 words of name (e.g. "Md Saqline")
  const displayName = user?.name
    ? user.name.split(' ').filter(Boolean).slice(0, 2).join(' ')
    : 'Commuter';

  return (
    <>
      <aside className="w-64 lg:w-72 bg-gradient-to-b from-[#1E0D1B] via-[#2A1226] to-[#170915] text-white p-5 pt-6 hidden md:flex flex-col justify-between h-full overflow-y-auto min-h-0 flex-shrink-0 select-none relative z-20 shadow-xl">
        {/* Top Profile Section (Elevated to top, logo removed as requested) */}
        <div className="space-y-6">
          <div className="flex flex-col items-center justify-center pt-1 pb-1 text-center">
            <div
              onClick={() => navigate('/profile')}
              className="relative cursor-pointer group"
              title="View Profile Settings"
            >
              <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-white/40 shadow-lg ring-4 ring-white/10 group-hover:ring-rose-400/40 transition-all flex items-center justify-center bg-slate-800">
                {user?.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user?.name || 'User'}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                ) : (
                  <User className="w-8 h-8 text-rose-200" />
                )}
              </div>
              <span
                className="absolute bottom-0 right-0 w-4 h-4 rounded-full bg-emerald-500 border-2 border-[#241222] shadow-xs"
                title="Telemetry Live"
              />
            </div>

            <div className="mt-3">
              <h3 className="text-sm font-bold text-white tracking-tight leading-tight">
                Hello, {displayName}
              </h3>
              <p className="text-[11px] font-medium text-rose-200/70 capitalize mt-0.5">
                {user?.role || 'Commuter'} • Active
              </p>
            </div>
          </div>

          {/* Navigation Items (White rounded pill for active item) */}
          <nav className="space-y-2 pt-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isNotifications = item.path === '/notifications';
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) =>
                    `group flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-bold transition-all duration-200 ${
                      isActive
                        ? 'bg-white text-slate-900 shadow-md translate-x-1'
                        : 'text-white/70 hover:text-white hover:bg-white/10'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <div className="flex items-center gap-3">
                        <Icon
                          className={`w-[18px] h-[18px] transition-colors ${
                            isActive ? 'text-rose-600' : 'text-white/60 group-hover:text-white'
                          }`}
                          strokeWidth={isActive ? 2.2 : 1.8}
                        />
                        <span className="tracking-tight">{item.label}</span>
                      </div>
                      {isNotifications && unreadCount > 0 && (
                        <span
                          className={`text-[10px] font-black px-2 py-0.5 rounded-full shadow-xs ${
                            isActive
                              ? 'bg-rose-600 text-white'
                              : 'bg-rose-500 text-white animate-pulse'
                          }`}
                        >
                          {unreadCount > 99 ? '99+' : unreadCount}
                        </span>
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Lower Section: Guardian Protocol & Emergency Dial Card (Deep Slate Nested Container) */}
        <div className="mt-6 pt-4 border-t border-white/10 space-y-3 shrink-0">
          <div className="bg-[#0B1120] border border-slate-800/90 rounded-2xl p-4 space-y-3 shadow-2xl relative overflow-hidden">
            {/* Top Row: Guardian Protocol + Standby Status */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-rose-500/20 flex items-center justify-center border border-rose-500/30 shadow-xs">
                  <UserCheck className="w-3.5 h-3.5 text-rose-400" />
                </div>
                <span className="text-[11px] font-extrabold text-slate-300 uppercase tracking-wider block font-display">
                  Guardian Protocol
                </span>
              </div>
              <span className="text-[9px] text-emerald-400 font-extrabold flex items-center gap-1.5 bg-emerald-950/80 border border-emerald-800/60 px-2 py-0.5 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Standby
              </span>
            </div>

            {/* Nested Dispatch Card with High-Contrast White Name on Deep Backdrop */}
            <div className="p-3 rounded-xl bg-slate-950/90 border border-slate-800/80">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">
                Primary Contact
              </span>
              <p className="font-extrabold text-white text-xs sm:text-[13px] truncate mt-1 tracking-tight font-display">
                {guardians.length > 0
                  ? primaryGuardian?.name || primaryGuardian?.email || 'Badrunnaher Pantho'
                  : 'National Helpline (999)'}
              </p>
              {primaryPhone && (
                <p className="text-[11px] text-slate-400 font-mono mt-0.5">{primaryPhone}</p>
              )}
            </div>

            {/* Glossy Pill-Shaped Emergency Dial Button */}
            <button
              type="button"
              onClick={handleCallGuardianClick}
              className="btn-glossy w-full py-3 bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white rounded-full text-xs font-black flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg shadow-rose-900/40 active:scale-[0.98] font-display uppercase tracking-wider"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span>Emergency Dial</span>
            </button>
          </div>

          <div className="px-2 text-center">
            <span className="text-[10px] text-slate-500 font-medium">
              PathProhori 2.0 • Secured
            </span>
          </div>
        </div>
      </aside>

      {/* Guardian Calling Modal */}
      <Modal
        isOpen={showCallModal}
        onClose={() => setShowCallModal(false)}
        title="Emergency Contact Direct Dial"
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-500 font-medium">
            Select a verified guardian contact or national emergency hotline to place an instant call:
          </p>

          {guardians.length > 0 ? (
            <div className="space-y-2.5">
              {guardians.map((g, idx) => {
                const gPhone = g.phone || g.contactPhone || '';
                const gName = g.name || g.email || `Guardian #${idx + 1}`;
                const gRelation = g.relationship || 'Emergency Contact';
                return (
                  <div
                    key={idx}
                    className="p-3 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between gap-3 shadow-2xs"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <UserCheck className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                        <span className="font-bold text-slate-900 text-xs font-display truncate">
                          {gName}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-500 block">
                        {gRelation} {gPhone ? `• ${gPhone}` : ''}
                      </span>
                    </div>

                    {gPhone ? (
                      <a
                        href={`tel:${gPhone}`}
                        className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black rounded-xl transition-all flex items-center gap-1.5 shadow-2xs active:scale-95 shrink-0 font-display"
                      >
                        <PhoneCall className="w-3.5 h-3.5" />
                        <span>Call</span>
                      </a>
                    ) : (
                      <span className="text-[10px] text-slate-400 font-mono italic">No phone set</span>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-center space-y-2">
              <p className="text-xs font-bold text-amber-900">
                No personal guardians assigned yet.
              </p>
              <p className="text-[11px] text-amber-700">
                Add trusted family members or friends in your profile so you can reach them in one tap.
              </p>
              <button
                type="button"
                onClick={() => {
                  setShowCallModal(false);
                  navigate('/profile');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Add Guardian in Profile</span>
              </button>
            </div>
          )}

          {/* National 999 Hotline */}
          <div className="pt-2 border-t border-slate-200/80">
            <a
              href="tel:999"
              className="w-full py-3 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black flex items-center justify-center gap-2 shadow-md transition-all active:scale-95 font-display uppercase tracking-wider"
            >
              <Shield className="w-4 h-4 animate-pulse" />
              <span>Call National Emergency (999)</span>
            </a>
          </div>
        </div>
      </Modal>
    </>
  );
};

export default Sidebar;
