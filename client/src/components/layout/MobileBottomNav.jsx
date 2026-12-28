import React, { useContext, useEffect, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useNotifications } from '../../context/NotificationContext';
import { useVoice } from '../../hooks/useVoice';
import { AuthContext } from '../../context/AuthContext';
import API from '../../api/axiosConfig';
import {
  LayoutDashboard,
  Navigation,
  ShieldAlert,
  User,
  Siren,
  ShieldCheck,
  Loader2,
  X,
  MoreHorizontal,
  Bell,
  Mic,
} from 'lucide-react';

const COUNTDOWN_SECONDS = 5;
const RING_RADIUS = 29;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export const MobileBottomNav = () => {
  const { unreadCount } = useNotifications();
  const { sendSosNow } = useVoice();
  const { user, setUser } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();

  const [sosLoading, setSosLoading] = useState(false);
  const [countdown, setCountdown] = useState(null);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const timerRef = useRef(null);
  const moreMenuRef = useRef(null);

  const isUnsafe = user?.safetyStatus === 'UNSAFE';
  const isCountingDown = countdown !== null;
  const isMoreActive = ['/profile', '/notifications', '/voice-settings'].includes(
    location.pathname
  );

  const navItems = [
    { label: 'Home', path: '/', icon: LayoutDashboard, end: true },
    { label: 'Journey', path: '/log-journey', icon: Navigation },
    { label: 'Threats', path: '/live-danger-feed', icon: ShieldAlert },
  ];

  const moreItems = [
    { label: 'Profile Settings', path: '/profile', icon: User },
    { label: 'Notifications', path: '/notifications', icon: Bell, badge: unreadCount },
    { label: 'Voice Settings', path: '/voice-settings', icon: Mic },
  ];

  const itemClass = (isActive) =>
    `flex h-12 min-w-[52px] flex-col items-center justify-center gap-0.5 rounded-[18px] transition-all active:scale-90 ${
      isActive
        ? 'text-rose-600 font-bold'
        : 'text-slate-500 hover:bg-white/80 hover:text-slate-950'
    }`;

  // Close More popover on click outside or route change
  useEffect(() => {
    setShowMoreMenu(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target)) {
        setShowMoreMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const dispatchSafetyStatus = async (nextStatus) => {
    setSosLoading(true);
    // The SOS goes first and on its own: it must not depend on the status update below.
    // Its screen shows whether it was sent.
    if (nextStatus === 'UNSAFE') sendSosNow();

    let coords = null;
    if (nextStatus === 'UNSAFE' && 'geolocation' in navigator) {
      try {
        coords = await new Promise((resolve) => {
          navigator.geolocation.getCurrentPosition(
            (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
            () => resolve(null),
            { timeout: 3500, enableHighAccuracy: true }
          );
        });
      } catch (e) {}
    }

    try {
      const { data } = await API.post('/auth/safety-status', {
        safetyStatus: nextStatus,
        latitude: coords?.latitude,
        longitude: coords?.longitude,
      });

      if (setUser) {
        setUser((prev) => ({
          ...prev,
          safetyStatus: nextStatus,
          safetyStatusLocation: data.safetyStatusLocation || prev?.safetyStatusLocation,
        }));
      }

      navigate('/');
    } catch (err) {
      console.error('Failed to toggle safety status via SOS:', err);
    } finally {
      setSosLoading(false);
    }
  };

  useEffect(() => {
    if (countdown === null) return undefined;

    if (countdown <= 0) {
      setCountdown(null);
      dispatchSafetyStatus('UNSAFE');
      return undefined;
    }

    timerRef.current = setTimeout(() => {
      setCountdown((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [countdown]);

  const handleSosTap = () => {
    if (sosLoading) return;

    if (isCountingDown) {
      if (timerRef.current) clearTimeout(timerRef.current);
      setCountdown(null);
      return;
    }

    if (isUnsafe) {
      dispatchSafetyStatus('SAFE');
      return;
    }

    setCountdown(COUNTDOWN_SECONDS);
  };

  const progressRatio = isCountingDown ? countdown / COUNTDOWN_SECONDS : 1;
  const dashOffset = RING_CIRCUMFERENCE * (1 - progressRatio);

  return (
    <nav
      aria-label="Mobile navigation"
      className="mobile-bottom-nav md:hidden fixed bottom-0 left-0 right-0 z-40 flex items-end justify-around gap-1 border-t border-slate-200/90 bg-white/95 px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-10px_30px_rgba(15,23,42,0.12)] backdrop-blur-2xl"
    >
      {navItems.slice(0, 2).map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.path}
            to={item.path}
            aria-label={item.label}
            title={item.label}
            end={item.end}
            className={({ isActive }) => itemClass(isActive)}
          >
            <span className="relative">
              <Icon className="h-5 w-5" strokeWidth={2.15} />
            </span>
            <span className="text-[10px] font-semibold">{item.label}</span>
          </NavLink>
        );
      })}

      {/* Center Floating Safe/Unsafe SOS Trigger with 5s Cancellable Progress Ring */}
      <div className="flex flex-col items-center -mt-7">
        <div className="relative flex items-center justify-center w-[64px] h-[64px]">
          {isCountingDown && (
            <svg
              className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
              viewBox="0 0 64 64"
              aria-hidden="true"
            >
              <circle
                cx="32"
                cy="32"
                r={RING_RADIUS}
                fill="none"
                stroke="rgba(225, 29, 72, 0.2)"
                strokeWidth="4"
              />
              <circle
                cx="32"
                cy="32"
                r={RING_RADIUS}
                fill="none"
                stroke="#E11D48"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={dashOffset}
                style={{ transition: 'stroke-dashoffset 0.9s linear' }}
              />
            </svg>
          )}

          <button
            type="button"
            onClick={handleSosTap}
            disabled={sosLoading}
            title={
              isCountingDown
                ? `Sending SOS in ${countdown}s — Tap to cancel false alarm`
                : isUnsafe
                ? 'Marked Unsafe — Tap to mark Feeling Safe Now'
                : 'Emergency SOS — Starts 5s cancellable countdown'
            }
            aria-label={
              isCountingDown
                ? `Cancel SOS countdown (${countdown}s remaining)`
                : isUnsafe
                ? 'Mark Feeling Safe Now'
                : 'Emergency SOS — Signal Unsafe'
            }
            className={`w-[54px] h-[54px] rounded-full text-white active:scale-95 flex items-center justify-center border-[3px] border-white transition-all disabled:opacity-70 cursor-pointer relative z-10 ${
              isCountingDown
                ? 'bg-slate-900 shadow-[0_8px_24px_-2px_rgba(225,29,72,0.5)]'
                : isUnsafe
                ? 'bg-gradient-to-tr from-emerald-600 to-emerald-500 shadow-[0_8px_24px_-2px_rgba(16,185,129,0.45)]'
                : 'bg-gradient-to-tr from-rose-700 to-rose-500 shadow-[0_8px_24px_-2px_rgba(225,29,72,0.45)] pulse-emergency'
            }`}
          >
            {sosLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : isCountingDown ? (
              <div className="flex flex-col items-center leading-none">
                <span className="text-sm font-black font-mono text-rose-400">{countdown}</span>
                <X className="w-3 h-3 text-white/80 mt-0.5" />
              </div>
            ) : isUnsafe ? (
              <ShieldCheck className="w-5 h-5" />
            ) : (
              <Siren className="w-5 h-5" />
            )}
          </button>
        </div>

        <span
          className={`text-[10px] font-extrabold mt-0.5 uppercase tracking-tight whitespace-nowrap ${
            isCountingDown
              ? 'text-rose-600 animate-pulse'
              : isUnsafe
              ? 'text-emerald-600'
              : 'text-rose-600'
          }`}
        >
          {isCountingDown ? 'Cancel' : isUnsafe ? 'Safe?' : 'SOS'}
        </span>
      </div>

      {/* Threats */}
      <NavLink
        to={navItems[2].path}
        aria-label={navItems[2].label}
        title={navItems[2].label}
        className={({ isActive }) => itemClass(isActive)}
      >
        <span className="relative">
          <ShieldAlert className="h-5 w-5" strokeWidth={2.15} />
        </span>
        <span className="text-[10px] font-semibold">{navItems[2].label}</span>
      </NavLink>

      {/* More Menu (Profile Settings, Notifications, Voice Settings) */}
      <div className="relative" ref={moreMenuRef}>
        {showMoreMenu && (
          <div className="absolute bottom-full right-0 mb-3 w-52 bg-white/95 backdrop-blur-2xl border border-slate-200 rounded-2xl shadow-2xl p-1.5 z-50 animate-fade-up space-y-1">
            {moreItems.map((m) => {
              const MIcon = m.icon;
              const active = location.pathname === m.path;
              return (
                <button
                  key={m.path}
                  type="button"
                  onClick={() => {
                    setShowMoreMenu(false);
                    navigate(m.path);
                  }}
                  className={`w-full px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    active
                      ? 'bg-rose-50 text-rose-700'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <MIcon className={`w-4 h-4 shrink-0 ${active ? 'text-rose-600' : 'text-slate-500'}`} />
                    <span className="truncate">{m.label}</span>
                  </span>
                  {m.badge > 0 && (
                    <span className="min-w-5 h-5 px-1.5 rounded-full bg-rose-600 text-white text-[10px] font-black flex items-center justify-center shrink-0">
                      {m.badge > 99 ? '99+' : m.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        <button
          type="button"
          onClick={() => setShowMoreMenu((prev) => !prev)}
          aria-label="More options"
          title="More — Profile, Notifications, Voice"
          className={itemClass(isMoreActive || showMoreMenu)}
        >
          <span className="relative">
            <MoreHorizontal className="h-5 w-5" strokeWidth={2.15} />
            {unreadCount > 0 && (
              <span className="absolute -right-2 -top-1.5 min-w-4 rounded-full bg-rose-600 px-1 text-center text-[9px] font-black leading-4 text-white shadow-sm">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </span>
          <span className="text-[10px] font-semibold">More</span>
        </button>
      </div>
    </nav>
  );
};

export default MobileBottomNav;
