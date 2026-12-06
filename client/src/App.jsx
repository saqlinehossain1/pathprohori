import React, { useContext } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthContext } from './context/AuthContext';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import { Footer } from './components/layout/Footer';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { MobileBottomNav } from './components/layout/MobileBottomNav';
import { PageTransition } from './components/layout/PageTransition';
import { GuardianEmergencyModal } from './components/emergency/GuardianEmergencyModal';
import { GlobalVoiceAlarmModal } from './components/voice/GlobalVoiceAlarmModal';
import { ErrorBoundary } from './components/common/ErrorBoundary';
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
import { PublicLiveTracking } from './pages/PublicLiveTracking';

export const App = () => {
  const { user } = useContext(AuthContext);
  const location = useLocation();
  const isTrackingRoute = location.pathname.startsWith('/track/');

  if (isTrackingRoute) {
    return (
      <Routes>
        <Route path="/track/:token" element={<PublicLiveTracking />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    );
  }

  // Non-logged-in view (Login, Register)
  if (!user) {
    return (
      <div className="min-h-screen bg-reference-ambient flex flex-col justify-center items-center text-slate-900 font-sans p-4">
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-reference-ambient flex items-center justify-center p-0 lg:p-4 xl:p-5 relative overflow-hidden font-sans text-slate-900">
      {/* Background Watermark & Decorative Forms (Inspired by Reference Image 1) */}
      <div className="hidden xl:block absolute -bottom-6 -left-6 select-none pointer-events-none text-[130px] font-black text-rose-900/[0.035] tracking-tighter font-display z-0">
        PathProhori
      </div>
      <div className="hidden xl:block absolute top-6 right-10 select-none pointer-events-none w-96 h-96 rounded-full bg-gradient-to-br from-rose-400/[0.04] to-transparent blur-3xl z-0" />

      {/* Global Modals */}
      <ErrorBoundary>
        <GuardianEmergencyModal />
        <GlobalVoiceAlarmModal />
      </ErrorBoundary>

      {/* Floating Application Shell (Strict Reference Image 1 Architecture) */}
      <div className="floating-app-shell w-full max-w-[1640px] h-[100dvh] lg:h-[calc(100vh-2.5rem)] rounded-none lg:rounded-[30px] overflow-hidden flex flex-col md:flex-row shadow-2xl relative z-10">
        {/* Left Column: Styled Reference Sidebar */}
        <Sidebar />

        {/* Right Column: White Content Surface */}
        <div className="flex-1 flex flex-col min-w-0 bg-white h-full overflow-hidden relative">
          {/* Main Content Internal Header */}
          <Header />

          {/* Scrollable Page Body with Clean Whitespace */}
          <main className="app-main-content dashboard-surface flex-1 min-w-0 overflow-y-auto px-4 pt-4 pb-32 sm:px-6 sm:pt-6 sm:pb-28 md:p-8 md:pb-12 custom-scrollbar">
            <PageTransition>
              <Routes>
                <Route
                  path="/"
                  element={
                    <ProtectedRoute>
                      <Dashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/log-journey"
                  element={
                    <ProtectedRoute>
                      <LogJourney />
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
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </PageTransition>
          </main>

          {/* Clean Footer Inside Shell */}
          <Footer />
        </div>
      </div>

      {/* Floating AI Safety Assistant Widget */}
      <SafetyChatbotWidget />

      {/* Mobile Bottom Navigation Dock */}
      <MobileBottomNav />
    </div>
  );
};

export default App;
