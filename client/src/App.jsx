import React, { useContext, useEffect, useRef, useState } from 'react';
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AuthContext } from './context/AuthContext';
import { useNotifications } from './context/NotificationContext';
import { SocketContext } from './context/SocketContext';
import { useGuardians } from './context/GuardianContext';
import { useRideTracking } from './context/RideTrackingContext';
import { useVoice } from './hooks/useVoice';
import { useSosButton } from './hooks/useSosButton';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import { SideColumn } from './components/layout/SideColumn';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { MobileBottomNav } from './components/layout/MobileBottomNav';
import { CallDialog } from './components/layout/CallDialog';
import { ABOUT, fillsPage, getPageName, hasOwnLayout } from './components/layout/navigation';
import { PageTransition } from './components/layout/PageTransition';
import { GuardianQuestion } from './components/alerts/GuardianAnswers';
import { GuardianEmergencyModal } from './components/emergency/GuardianEmergencyModal';
import { GlobalVoiceAlarmModal } from './components/voice/GlobalVoiceAlarmModal';
import { SafetyCheckModal } from './components/trip/SafetyCheckModal';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { ErrorState } from './components/common/ErrorState';
import { LoadingSpinner } from './components/common/LoadingSpinner';
import { AboutPage, PublicAboutPage } from './components/about/AboutPage';
import { SafetyChatbotWidget } from './components/common/SafetyChatbotWidget';

import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { Dashboard } from './pages/Dashboard';
import { LogJourney } from './pages/LogJourney';
import { LiveDangerFeed } from './pages/LiveDangerFeed';
import { IncidentDiscussion } from './pages/IncidentDiscussion';
import { VoiceSettings } from './pages/VoiceSettings';
import { ProfileSettings } from './pages/ProfileSettings';
import { Notifications } from './pages/Notifications';
import { tabTitle } from './utils/tabTitle';

const SIDE_COLUMN_WIDTH = '132px';
const MAP_PAGE_COLUMN_WIDTH = '372px';

const LATER_KEY = 'pathprohori_guardian_later';
const readLater = () => {
  try {
    return JSON.parse(localStorage.getItem(LATER_KEY)) || [];
  } catch {
    return [];
  }
};
const keepLater = (ids) => {
  try {
    localStorage.setItem(LATER_KEY, JSON.stringify(ids));
  } catch {
    // A full or blocked storage only means the question comes again.
  }
};

export const App = () => {
  const { user, loading, sessionError, restoreSession, logout, signInEnded, leave } = useContext(AuthContext);
  const { alarmTimerActive, emergencyActive } = useVoice();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const { unreadCount: unreadAlerts } = useNotifications();
  const { received } = useGuardians();
  const unreadCount = unreadAlerts + received.length;
  const location = useLocation();
  const navigate = useNavigate();
  const sos = useSosButton();
  const { safetyCheck } = useRideTracking();
  const { activeTrip, showGuardianModal } = useContext(SocketContext);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [callOpen, setCallOpen] = useState(false);
  const [sideSlot, setSideSlot] = useState(null);
  const isMapPage = hasOwnLayout(location.pathname);
  const isFullPage = fillsPage(location.pathname);

  useEffect(() => {
    const pageName = user
      ? getPageName(location.pathname)
      : { '/login': 'Sign in', '/register': 'Create an account', [ABOUT.path]: ABOUT.label }[location.pathname];
    document.title = tabTitle(pageName);
  }, [location.pathname, user]);

  // The page area keeps its scroll position between routes, so start each page at the top.
  const pageRef = useRef(null);
  useEffect(() => {
    // Braces matter: scrollTo returns a promise in new browsers, and React would call it as cleanup.
    pageRef.current?.scrollTo(0, 0);
  }, [location.pathname]);

  // Going anywhere closes the assistant, also when a sent SOS brings the person to Home.
  useEffect(() => setAssistantOpen(false), [location.key]);

  // Only on a quiet Home, and only after a moment, when an open ride or alarm would be known. Then it waits in Alerts.
  const [laterIds, setLaterIds] = useState(() => readLater());
  const question = received.find(({ _id }) => !laterIds.includes(_id));
  const isQuiet =
    location.pathname === '/' && !activeTrip && !alarmTimerActive && !emergencyActive && !showGuardianModal && !safetyCheck.pendingCheck && !sos.isUnsafe && sos.countdown === null && !sos.sending && !assistantOpen && !callOpen;
  const [canAsk, setCanAsk] = useState(false);
  useEffect(() => {
    setCanAsk(false);
    if (!isQuiet || !question) return undefined;
    const timer = setTimeout(() => setCanAsk(true), 1500);
    return () => clearTimeout(timer);
  }, [isQuiet, question?._id]);
  const askLater = () => {
    const ids = [...laterIds, question._id].slice(-20);
    setLaterIds(ids);
    keepLater(ids);
  };

  const signOut = async () => {
    setIsSigningOut(true);
    await logout();
    navigate('/login');
    setIsSigningOut(false);
  };

  // Only after an alarm on this phone is over: its screen, with 999 on it, must not disappear.
  useEffect(() => {
    if (!signInEnded || !user || alarmTimerActive || emergencyActive) return;
    leave();
  }, [signInEnded, user, alarmTimerActive, emergencyActive]);

  if (isSigningOut) {
    return (
      <div className="grid min-h-[100dvh] place-items-center">
        <LoadingSpinner withLogo label="Signing out" />
      </div>
    );
  }

  // Wait for the saved session. Deciding earlier sent every reload through /login to Home.
  if (loading) {
    return (
      <div className="grid min-h-[100dvh] place-items-center">
        <LoadingSpinner withLogo label="Opening Path Prohori" />
      </div>
    );
  }

  if (!user && sessionError) {
    return (
      <div className="grid min-h-[100dvh] place-content-center justify-items-center">
        <ErrorState
          title="Could not reach Path Prohori"
          message="You are still signed in. Check your connection and try again."
          onRetry={restoreSession}
        />
        <a href="tel:999" className="rounded-control px-4 py-3 text-body font-semibold text-danger underline">
          In danger? Call 999
        </a>
      </div>
    );
  }

  // Non-logged-in view (Login, Register)
  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path={ABOUT.path} element={<PublicAboutPage />} />
        <Route path="*" element={<Navigate to="/login" replace state={{ from: location }} />} />
      </Routes>
    );
  }

  return (
    <div
      className="flex h-[100dvh] w-full overflow-hidden page-light font-sans text-ink"
      style={{ '--side-column': isMapPage ? MAP_PAGE_COLUMN_WIDTH : SIDE_COLUMN_WIDTH }}
    >
      <a
        href="#page"
        className="fixed left-4 top-4 z-50 -translate-y-24 rounded-control bg-primary px-4 py-3 font-semibold text-primary-on focus:translate-y-0"
      >
        Skip to page
      </a>

      {/* Global Modals */}
      <ErrorBoundary>
        <GuardianEmergencyModal />
        <GlobalVoiceAlarmModal />
        <SafetyCheckModal
          pendingCheck={safetyCheck.pendingCheck}
          onConfirmSafe={safetyCheck.respondSafe}
          responding={safetyCheck.responding}
          guardians={user.guardians}
        />
      </ErrorBoundary>

      <Sidebar user={user} unreadCount={unreadCount} onSignOut={signOut} />

      <div className="relative flex min-w-0 flex-1 flex-col">
        <Header onAskAssistant={() => setAssistantOpen(true)} />

        <main
          id="page"
          ref={pageRef}
          tabIndex={-1}
          // These pages run to every edge. Other pages scroll inside margins.
          className={
            isFullPage
              ? 'min-h-0 min-w-0 flex-1 overflow-hidden outline-none'
              : 'min-w-0 flex-1 overflow-y-auto px-4 pb-6 pt-4 outline-none sm:px-6 sm:pt-6 md:pb-12 lg:px-8'
          }
        >
          <div className={isFullPage ? 'h-full' : 'mx-auto max-w-[1400px]'}>
            <PageTransition>
              <Routes>
                <Route
                  path="/"
                  element={
                    <ProtectedRoute>
                      <Dashboard sideSlot={sideSlot} />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/log-journey"
                  element={
                    <ProtectedRoute>
                      <LogJourney sideSlot={sideSlot} />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/live-danger-feed"
                  element={
                    <ProtectedRoute>
                      <LiveDangerFeed />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/notifications"
                  element={
                    <ProtectedRoute>
                      <Notifications />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/incident/:id"
                  element={
                    <ProtectedRoute>
                      <IncidentDiscussion />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/voice-settings"
                  element={
                    <ProtectedRoute>
                      <VoiceSettings />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <ProfileSettings />
                    </ProtectedRoute>
                  }
                />
                <Route path={ABOUT.path} element={<AboutPage user={user} onAskAssistant={() => setAssistantOpen(true)} />} />
                {/* After signing in, go to the page they asked for. */}
                {['/login', '/register'].map((path) => (
                  <Route key={path} path={path} element={<Navigate to={location.state?.from || '/'} replace />} />
                ))}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </PageTransition>
          </div>
        </main>

        {/* The page fades out above the bar instead of being cut off. A button fixed there (data-foot) stays clear. */}
        <div className="page-fade relative z-10 h-0 md:hidden" aria-hidden="true">
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-5 bg-gradient-to-t from-page to-transparent" />
        </div>
        <MobileBottomNav
          user={user}
          unreadCount={unreadCount}
          sos={sos}
          onAskAssistant={() => setAssistantOpen(true)}
          onCall={() => setCallOpen(true)}
          onSignOut={signOut}
        />
      </div>

      <SideColumn
        user={user}
        sos={sos}
        slotRef={isMapPage ? setSideSlot : null}
        onAskAssistant={() => setAssistantOpen((open) => !open)}
        onCall={() => setCallOpen(true)}
      />

      <SafetyChatbotWidget
        isOpen={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        user={user}
        sos={sos}
        hasRide={Boolean(activeTrip)}
        onCall={() => setCallOpen(true)}
      />
      {canAsk && isQuiet && question && <GuardianQuestion key={question._id} request={question} onLater={askLater} />}
      <CallDialog isOpen={callOpen} onClose={() => setCallOpen(false)} guardians={user.guardians} />
    </div>
  );
};

export default App;
