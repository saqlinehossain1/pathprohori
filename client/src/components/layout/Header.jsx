import React, { useContext, useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import { SocketContext } from '../../context/SocketContext';
import { useNotifications } from '../../context/NotificationContext';
import { useVoice } from '../../hooks/useVoice';
import {
  Bell,
  Mic,
  MicOff,
  AlertCircle,
  Activity,
  Siren,
  LogOut,
  Calendar,
  ArrowRight,
  ShieldAlert,
  CheckCircle2,
} from 'lucide-react';
import { subscribeToWebPushNotifications } from '../../utils/pushNotifications';

export const Header = () => {
  const { user, logout } = useContext(AuthContext);
  const {
    isConnected,
    activeTrip,
    latestEmergencyAlert,
    reopenGuardianEmergencyModal,
  } = useContext(SocketContext);
  const navigate = useNavigate();
  const location = useLocation();

  // Hands-free Voice System State
  const {
    isListening,
    handsFreeActive,
    setHandsFreeActive,
    permissionDenied,
    emergencyPhraseInput,
  } = useVoice();

  const { notifications, unreadCount, markAsRead } = useNotifications();
  const [showNotifPopover, setShowNotifPopover] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  useEffect(() => {
    setAvatarError(false);
  }, [user?.avatarUrl]);

  // Auto-subscribe web push notifications silently in the background on mount
  useEffect(() => {
    if (!user?._id) return;
    const autoEnablePush = async () => {
      try {
        await subscribeToWebPushNotifications();
      } catch (err) {
        console.warn('[Header Auto-Push] Background push check:', err.message);
      }
    };
    autoEnablePush();
  }, [user?._id]);

  // Click outside to dismiss notifications popover
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest('[data-notif-dropdown]')) {
        setShowNotifPopover(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const recentNotifications = notifications.slice(0, 6);

  const renderNotifPopover = () => {
    if (!showNotifPopover) return null;
    return (
      <div className="absolute right-0 top-full mt-2 w-80 max-w-[calc(100vw-2rem)] bg-white/95 backdrop-blur-xl border border-slate-200 rounded-2xl shadow-2xl z-50 overflow-hidden animate-fade-up">
        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-rose-600" />
            <h4 className="text-xs font-black text-slate-900 font-display">
              Recent Notifications
            </h4>
          </div>
          {unreadCount > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-black">
              {unreadCount} new
            </span>
          )}
        </div>

        <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
          {recentNotifications.length === 0 ? (
            <div className="p-5 text-center space-y-1.5">
              <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto" />
              <p className="text-xs font-bold text-slate-700">All caught up</p>
              <p className="text-[11px] text-slate-400">No recent alerts right now.</p>
            </div>
          ) : (
            recentNotifications.map((notif, idx) => {
              const isResolved = notif.status === 'RESOLVED';
              const isDuress =
                !isResolved &&
                (notif.alertType === 'SILENT_DURESS' ||
                  notif.type === 'SILENT_DURESS' ||
                  notif.severity === 'CRITICAL');
              const isActiveEmergency = !isResolved && notif.type === 'EMERGENCY';

              return (
                <button
                  key={notif.id || idx}
                  type="button"
                  onClick={() => {
                    if (notif.id && markAsRead) markAsRead(notif.id);
                    setShowNotifPopover(false);
                    navigate('/notifications');
                  }}
                  className={`w-full text-left px-4 py-2.5 transition-colors flex items-start gap-2.5 cursor-pointer ${
                    isDuress
                      ? 'bg-rose-50/90 hover:bg-rose-100/80 border-l-4 border-l-rose-600'
                      : !notif.read && !isResolved
                      ? 'bg-rose-50/40 hover:bg-slate-50'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                      isDuress
                        ? 'bg-rose-600 text-white shadow-sm animate-pulse'
                        : isResolved
                        ? 'bg-emerald-50 text-emerald-600'
                        : isActiveEmergency
                        ? 'bg-rose-100 text-rose-600'
                        : 'bg-amber-100 text-amber-600'
                    }`}
                  >
                    {isDuress ? (
                      <Siren className="w-3.5 h-3.5" />
                    ) : isResolved ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <ShieldAlert className="w-3.5 h-3.5" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p
                        className={`text-xs font-extrabold truncate ${
                          isDuress ? 'text-rose-800' : 'text-slate-900'
                        }`}
                      >
                        {isDuress ? 'SILENT DURESS · CRITICAL' : notif.title || 'Safety Alert'}
                      </p>
                      {isDuress && (
                        <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[9px] font-black uppercase tracking-wider shrink-0">
                          999
                        </span>
                      )}
                    </div>
                    <p
                      className={`text-[11px] line-clamp-2 leading-snug mt-0.5 ${
                        isDuress ? 'text-rose-900/90 font-semibold' : 'text-slate-500'
                      }`}
                    >
                      {notif.message}
                    </p>
                  </div>
                  {!notif.read && !isResolved && (
                    <span className="w-2 h-2 rounded-full bg-rose-600 shrink-0 mt-1.5" />
                  )}
                </button>
              );
            })
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            setShowNotifPopover(false);
            navigate('/notifications');
          }}
          className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <span>View All Notifications</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  };

  // Format today's date (Reference style: "16 Sep, 2026")
  const todayDateFormatted = new Date().toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  // Get current page title
  const getPageTitle = () => {
    switch (location.pathname) {
      case '/':
        return 'Safety Operations Hub';
      case '/log-journey':
        return 'Transit Tracking & Safe Journey';
      case '/live-danger-feed':
        return 'Live Danger Feed & Incident Map';
      case '/notifications':
        return 'Alerts & Broadcast Notifications';
      case '/voice-settings':
        return 'Hands-Free Voice SOS & Duress';
      case '/profile':
        return 'Guardian Protocol & Profile';
      default:
        return 'PathProhori Monitor';
    }
  };

  return (
    <header className="shrink-0 select-none z-30">
      <div className="md:hidden px-4 pt-3 pb-2 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => navigate('/profile')}
          title="Open Profile & Guardian Settings"
          className="flex items-center gap-3 min-w-0 text-left cursor-pointer active:scale-[0.98] transition-transform"
        >
          <div className="relative shrink-0">
            {user?.avatarUrl && !avatarError ? (
              <img
                src={user.avatarUrl}
                alt={user?.name || user?.fullName || 'Profile'}
                onError={() => setAvatarError(true)}
                className="w-10 h-10 rounded-full object-cover ring-2 ring-emerald-500/30 shadow-sm bg-slate-100"
              />
            ) : (
              <div className="w-10 h-10 rounded-full ring-2 ring-emerald-500/30 bg-slate-900 text-white flex items-center justify-center shadow-sm">
                <span className="text-xs font-black tracking-wider">
                  {(user?.name || user?.fullName || 'PP')
                    .split(' ')
                    .map((part) => part[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()}
                </span>
              </div>
            )}
            <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-white rounded-full" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h1 className="text-sm font-black tracking-tight text-slate-900 truncate">
                {user?.name || user?.fullName || 'PathProhori User'}
              </h1>
              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                {user?.role === 'commuter' ? 'Commuter' : user?.role || 'Member'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 flex items-center gap-1 truncate">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
              Dhaka Corridor <span className="text-slate-300">•</span> Active
            </p>
          </div>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setHandsFreeActive((prev) => !prev)}
            title={isListening ? 'Voice SOS Mic Active (Tap to mute)' : 'Voice SOS Mic Off (Tap to enable)'}
            aria-label="Toggle voice safety monitor"
            className={`w-9 h-9 rounded-full border shadow-sm flex items-center justify-center transition-colors cursor-pointer ${
              isListening ? 'bg-rose-50 text-rose-600 border-rose-200' : 'bg-white text-slate-600 border-slate-200'
            }`}
          >
            {isListening ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
          </button>

          <div className="relative" data-notif-dropdown>
            <button
              type="button"
              onClick={() => setShowNotifPopover((prev) => !prev)}
              title="Recent Notifications"
              aria-label="Open notifications"
              className="relative w-9 h-9 rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 bg-rose-600 text-white text-[9px] font-black rounded-full border-2 border-white flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
            {renderNotifPopover()}
          </div>

          {user && (
            <button
              type="button"
              onClick={handleLogout}
              title="Sign Out"
              aria-label="Sign Out"
              className="w-9 h-9 rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center text-slate-500 hover:text-rose-600 hover:bg-rose-50 hover:border-rose-200 transition-colors cursor-pointer active:scale-95"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="hidden md:block px-4 sm:px-6 lg:px-8 pt-3 pb-1">
      <div className="bento-container px-4 sm:px-5 py-2.5 flex items-center justify-between shadow-sm">
        {/* Left: Raw Logo + Context Page Title */}
      <div className="flex items-center gap-3">
        <img
          src="/logo.png"
          alt="PATHPROHORI Logo"
          onClick={() => navigate('/')}
          className="h-8 sm:h-9 w-auto object-contain shrink-0 cursor-pointer hover:scale-105 transition-transform"
          title="PATHPROHORI Dashboard"
        />

        <div>
          <h2 className="text-base lg:text-lg font-black text-slate-900 font-display tracking-tight leading-none">
            {getPageTitle()}
          </h2>
          <span className="text-[11px] font-semibold text-slate-400 mt-1 block">
            Hyperlocal Transit & Safety Infrastructure
          </span>
        </div>
      </div>

      {/* Right: Date, Status Badges, Telemetry Indicators & Quick Actions */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Network Active Indicator (Reference soft pill) */}
        <div
          title={
            isConnected
              ? 'Heartbeat Monitor Active (Live 15s telemetry stream)'
              : 'Connecting to Safety Network...'
          }
          className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50/80 border border-emerald-100 text-xs font-bold text-emerald-800"
        >
          <span className="relative flex h-2 w-2">
            {isConnected && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            )}
            <span
              className={`relative inline-flex rounded-full h-2 w-2 ${
                isConnected ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
            />
          </span>
          <span className="text-[11px] font-extrabold text-emerald-700">
            {isConnected ? 'Network Active' : 'Connecting...'}
          </span>
        </div>

        {/* Hands-Free Voice Mic Status / Quick Toggle */}
        <button
          type="button"
          onClick={() => {
            if (permissionDenied) {
              alert(
                'Microphone permission is blocked in your browser. Please allow microphone in site settings.'
              );
            } else {
              setHandsFreeActive((prev) => !prev);
            }
          }}
          title={
            permissionDenied
              ? 'Microphone blocked: Allow microphone in browser settings'
              : isListening
              ? `Voice Mic Active (Listening for: "${emergencyPhraseInput || 'Lavender Moonlight'}"). Click to toggle.`
              : 'Hands-Free Voice Mic Off. Click to enable continuous monitoring.'
          }
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer active:scale-95 border ${
            permissionDenied
              ? 'bg-amber-50 text-amber-800 border-amber-200'
              : isListening
              ? 'bg-rose-50 text-rose-700 border-rose-200 shadow-xs'
              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
          }`}
        >
          {permissionDenied ? (
            <>
              <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
              <span className="hidden sm:inline text-[11px] font-extrabold">Mic Blocked</span>
            </>
          ) : isListening ? (
            <>
              <Mic className="w-3.5 h-3.5 text-rose-600 animate-pulse" />
              <span className="hidden sm:inline text-[11px] font-extrabold">Mic Active</span>
            </>
          ) : (
            <>
              <MicOff className="w-3.5 h-3.5 text-slate-400" />
              <span className="hidden sm:inline text-[11px] font-semibold">Mic Off</span>
            </>
          )}
        </button>

        {/* Recent Notifications Popover Toggle */}
        <div className="relative" data-notif-dropdown>
          <button
            type="button"
            onClick={() => setShowNotifPopover((prev) => !prev)}
            title="Recent Notifications"
            aria-label="Open notifications"
            className="relative flex items-center justify-center w-9 h-9 rounded-full text-slate-600 bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-all cursor-pointer active:scale-95"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 bg-rose-600 text-white text-[9px] font-black rounded-full border-2 border-white flex items-center justify-center">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>
          {renderNotifPopover()}
        </div>

        {/* Active Journey Indicator */}
        {activeTrip && (
          <div
            onClick={() => navigate('/log-journey')}
            title={`Active Journey: ${activeTrip.vehicleType}`}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700 cursor-pointer hover:bg-rose-100 transition-colors shadow-2xs"
          >
            <Activity className="w-3.5 h-3.5 text-rose-600 animate-pulse" />
            <span className="text-[11px]">Trip Live</span>
          </div>
        )}

        {/* Persistent SOS Emergency Re-open Button */}
        {user &&
          latestEmergencyAlert &&
          (user.role === 'guardian' ||
            user.role === 'operator' ||
            user.role === 'admin' ||
            String(user._id) !== String(latestEmergencyAlert.commuterId)) && (
            <button
              onClick={reopenGuardianEmergencyModal}
              title={`Re-open Live SOS Signal from ${
                latestEmergencyAlert.commuterName || 'Commuter'
              }`}
              className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-full flex items-center gap-1.5 font-bold text-xs shadow-md transition-colors cursor-pointer animate-pulse"
            >
              <Siren className="w-3.5 h-3.5 text-white" />
              <span>SOS Active</span>
            </button>
          )}

        {/* Date Display (Exact match to Reference Image 1 top-right date: "26 Jan, 2019") */}
        <div className="hidden lg:flex items-center gap-1.5 px-3 py-1 text-slate-500 text-xs font-semibold">
          <Calendar className="w-3.5 h-3.5 text-slate-400" />
          <span>{todayDateFormatted}</span>
        </div>

        {/* User Quick Menu & Logout */}
        {user && (
          <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
            <button
              onClick={handleLogout}
              title="Sign Out"
              className="p-2 rounded-full text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
      </div>
  </header>
  );
};

export default Header;
