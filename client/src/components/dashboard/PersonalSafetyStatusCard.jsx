import React, { useState, useContext, useEffect } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { SocketContext } from '../../context/SocketContext';
import API from '../../api/axiosConfig';
import {
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Radio,
  Zap,
} from 'lucide-react';

export const PersonalSafetyStatusCard = () => {
  const { user, setUser } = useContext(AuthContext);
  const { socket } = useContext(SocketContext);
  const [safetyStatus, setSafetyStatus] = useState(user?.safetyStatus || 'SAFE');
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    if (user?.safetyStatus) {
      setSafetyStatus(user.safetyStatus);
    }
  }, [user?.safetyStatus]);

  // Listen to real-time hazard proximity or status changes from server
  useEffect(() => {
    if (!socket) return;

    const handleHazardAlert = (data) => {
      if (data.userId && user?._id && String(data.userId) !== String(user._id)) return;
      if (data.safetyStatus) {
        setSafetyStatus(data.safetyStatus);
        if (setUser) {
          setUser((prev) => ({
            ...prev,
            safetyStatus: data.safetyStatus,
          }));
        }
        setStatusMessage(data.message || 'Proximity Alert: Within 100m of verified hazard corridor');
      }
    };

    const handleStatusChanged = (data) => {
      if (data.userId && user?._id && String(data.userId) !== String(user._id)) return;
      if (data.safetyStatus) {
        setSafetyStatus(data.safetyStatus);
        if (setUser) {
          setUser((prev) => ({
            ...prev,
            safetyStatus: data.safetyStatus,
          }));
        }
        if (data.safetyStatus === 'UNSAFE') {
          setStatusMessage(data.message || 'Distress signal active. Guardians notified.');
        } else {
          setStatusMessage('Status confirmed SAFE.');
        }
      }
    };

    socket.on('HAZARD_PROXIMITY_DETECTED', handleHazardAlert);
    socket.on('USER_SAFETY_STATUS_CHANGED', handleStatusChanged);

    return () => {
      socket.off('HAZARD_PROXIMITY_DETECTED', handleHazardAlert);
      socket.off('USER_SAFETY_STATUS_CHANGED', handleStatusChanged);
    };
  }, [socket, user?._id, setUser]);

  const handleUpdateStatus = async (nextStatus) => {
    setLoading(true);
    setStatusMessage('');

    let coords = null;
    if (nextStatus === 'UNSAFE' && 'geolocation' in navigator) {
      try {
        coords = await new Promise((resolve) => {
          navigator.geolocation.getCurrentPosition(
            (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
            () => resolve(null),
            { timeout: 4000, enableHighAccuracy: true }
          );
        });
      } catch (e) {}
    }

    try {
      const payload = {
        safetyStatus: nextStatus,
        latitude: coords?.latitude,
        longitude: coords?.longitude,
      };

      const { data } = await API.post('/auth/safety-status', payload);
      setSafetyStatus(nextStatus);

      if (setUser) {
        setUser((prev) => ({
          ...prev,
          safetyStatus: nextStatus,
          safetyStatusLocation: data.safetyStatusLocation || prev?.safetyStatusLocation,
        }));
      }

      if (nextStatus === 'UNSAFE') {
        setStatusMessage('Emergency contacts notified. Your live GPS coordinates have been broadcast to your guardians.');
      } else {
        setStatusMessage('You are marked SAFE. Guardians have received your all-clear check-in.');
      }
    } catch (err) {
      console.error('Failed to update safety status:', err);
      setStatusMessage('Failed to update status. Please verify connection.');
    } finally {
      setLoading(false);
    }
  };

  const isUnsafe = safetyStatus === 'UNSAFE';

  if (!isUnsafe) {
    return null;
  }

  return (
    <div className="bento-container p-4 sm:p-6 relative overflow-hidden transition-all duration-300 shadow-card border bg-gradient-to-r from-rose-50/95 via-white/95 to-red-50/80 border-rose-300 shadow-rose-900/15 animate-fade-up">
      {/* Background Soft Glow Aura */}
      <div className="absolute -right-12 -bottom-12 w-56 h-56 rounded-full blur-3xl pointer-events-none bg-rose-500/15" />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
        {/* Left: Alert Icon + Clear Reassuring Status */}
        <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 bg-rose-600 text-white shadow-lg shadow-rose-600/35 animate-pulse">
            <AlertTriangle className="w-6 h-6 drop-shadow-sm" />
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border bg-rose-100 text-rose-900 border-rose-300">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-600 animate-ping" />
                UNSAFE ALERT ACTIVE
              </span>
              <span className="inline-flex items-center gap-1 text-[10px] text-rose-700 font-bold px-2 py-0.5 bg-white/90 rounded-full border border-rose-200/80">
                <Radio className="w-3 h-3 animate-pulse" />
                Guardians Notified
              </span>
            </div>

            <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight font-display leading-snug">
              You are marked as feeling unsafe
            </h3>

            <p className="text-xs text-slate-600 font-medium leading-relaxed">
              Your guardians have been alerted with your live GPS coordinates. Tap below once you reach safety.
            </p>
          </div>
        </div>

        {/* Right: Feeling Safe Now Button */}
        <div className="shrink-0">
          <button
            type="button"
            disabled={loading}
            onClick={() => handleUpdateStatus('SAFE')}
            title="Mark yourself as safe now and notify guardians"
            className="btn-glossy w-full sm:w-auto min-h-[46px] px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black rounded-full shadow-md shadow-emerald-600/25 flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer disabled:opacity-70 whitespace-nowrap"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <CheckCircle2 className="w-4 h-4" />
            )}
            <span>{loading ? 'Updating...' : 'Feeling Safe Now'}</span>
          </button>
        </div>
      </div>

      {/* Confirmation Feedback Banner */}
      {statusMessage && (
        <div className="mt-3 p-3 rounded-xl text-xs font-bold flex items-center gap-2 border bg-rose-100/80 border-rose-300 text-rose-900">
          <Radio className="w-4 h-4 shrink-0 animate-pulse" />
          <span className="min-w-0 break-words">{statusMessage}</span>
        </div>
      )}
    </div>
  );
};

export default PersonalSafetyStatusCard;
