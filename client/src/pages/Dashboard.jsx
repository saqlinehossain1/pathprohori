import React, { useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { useTrip } from '../hooks/useTrip';
import { useScrollReveal } from '../hooks/useScrollReveal';
import StatsOverview from '../components/dashboard/StatsOverview';
import ProtocolGridGroup from '../components/dashboard/ProtocolGridGroup';
import DashboardTransitMapWidget from '../components/dashboard/DashboardTransitMapWidget';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { CheckCircle2, ArrowRight, ShieldCheck, Clock } from 'lucide-react';
import tripApi from '../api/tripApi';
import PersonalSafetyStatusCard from '../components/dashboard/PersonalSafetyStatusCard';

const ScrollRevealSection = ({ children, delayClass = '' }) => {
  const { ref, isVisible } = useScrollReveal();
  return (
    <div
      ref={ref}
      className={`scroll-reveal ${delayClass} ${isVisible ? 'is-visible' : ''}`}
    >
      {children}
    </div>
  );
};

export const Dashboard = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  const {
    activeTrip,
    signalLossAlert,
    loading: loadingTrip,
    panicLoading,
    deactivating,
    triggerPanic,
    deactivateAlarm,
    completeTrip,
    updateSafetyStatus,
  } = useTrip();

  const [recentSafeTrip, setRecentSafeTrip] = useState(null);
  const isResponseRole = user?.role === 'admin' || user?.role === 'operator';
  const isUnsafe = user?.safetyStatus === 'UNSAFE';

  // Fetch recent safe completed trip if no active trip exists
  useEffect(() => {
    if (!activeTrip) {
      tripApi
        .getTripHistory()
        .then((data) => {
          if (Array.isArray(data) && data.length > 0) {
            setRecentSafeTrip(data[0]);
          }
        })
        .catch((err) => console.error('Failed to fetch recent trip history:', err));
    }
  }, [activeTrip]);

  if (loadingTrip && !activeTrip) {
    return <LoadingSpinner label="Synchronizing safety telemetry stream..." />;
  }

  return (
    <div className="space-y-4 sm:space-y-6 animate-page-enter">
      {/* 1. Distress Banner — Only appears when user triggers SOS / feels UNSAFE */}
      {!isResponseRole && isUnsafe && <PersonalSafetyStatusCard />}

      {/* 2. Live Transit Radar Map / Active Transit Tracking */}
      <DashboardTransitMapWidget
        activeTrip={activeTrip}
        isResponseRole={isResponseRole}
        signalLossAlert={signalLossAlert}
        panicLoading={panicLoading}
        onPanic={triggerPanic}
        onComplete={completeTrip}
        onDeactivateAlarm={deactivateAlarm}
        onSafetyStatusChange={updateSafetyStatus}
        deactivating={deactivating}
      />

      {/* 3. Quick Security Protocols */}
      <ScrollRevealSection delayClass="scroll-reveal-delay-1">
        <ProtocolGridGroup />
      </ScrollRevealSection>

      {/* 4. Safe Arrival Summary Card (If idle and has previous completed journey) */}
      {!activeTrip && recentSafeTrip && (
        <ScrollRevealSection delayClass="scroll-reveal-delay-2">
          <div className="bento-container p-4 sm:p-5 flex items-center justify-between gap-3 shadow-card">
            <div className="flex items-center gap-3 min-w-0">
              <div
                title="Safe Arrival Confirmed"
                className="w-10 h-10 rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center shrink-0 shadow-2xs"
              >
                <CheckCircle2 className="w-5 h-5" />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs sm:text-sm font-bold text-slate-900 truncate font-display">
                    Safe Arrival · {recentSafeTrip.destination}
                  </h3>
                  <span
                    title="GPS coordinates auto-purge after 48 hours"
                    className="hidden sm:inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 whitespace-nowrap"
                  >
                    <Clock className="w-3 h-3 text-slate-500" />
                    48h Purge
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 font-medium truncate">
                  Last trip arrived safely · 48h auto-purge active
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate('/log-journey')}
              title="View Trip History & Log New Ride"
              aria-label="Trip History"
              className="h-10 px-3.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-full transition-all flex items-center justify-center gap-1.5 cursor-pointer shrink-0 shadow-2xs active:scale-95 whitespace-nowrap"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="hidden sm:inline">History</span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </button>
          </div>
        </ScrollRevealSection>
      )}

      {/* 5. Statistics Overview (Glassmorphic Telemetry Cards) */}
      <ScrollRevealSection delayClass="scroll-reveal-delay-2">
        <StatsOverview />
      </ScrollRevealSection>
    </div>
  );
};

export default Dashboard;
