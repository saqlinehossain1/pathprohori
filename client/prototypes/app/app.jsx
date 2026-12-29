// Preview only: the real app with sample data. Never part of the production build.
import { params } from './fakes';
import './server';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../../src/context/AuthContext';
import { SocketProvider } from '../../src/context/SocketContext';
import { GuardianProvider } from '../../src/context/GuardianContext';
import { RideTrackingProvider } from '../../src/context/RideTrackingContext';
import { NotificationProvider } from '../../src/context/NotificationContext';
import { VoiceProvider } from '../../src/context/VoiceContext';
import { FeedbackProvider } from '../../src/context/FeedbackContext';
import App from '../../src/App';
import { GuardianLink } from '../../src/pages/GuardianLink';
import { PublicLiveTracking } from '../../src/pages/PublicLiveTracking';
import 'leaflet/dist/leaflet.css';
import './preview.css';
import { initTheme } from '../../src/utils/theme';

initTheme();

// ?real: the router of the real app, to check the phone's back button. Do not reload the page then.
const isReal = params.has('real');
if (isReal) window.history.replaceState(null, '', params.get('p') || '/');
const Router = isReal ? BrowserRouter : MemoryRouter;
const routerProps = isReal ? {} : { initialEntries: [params.get('p') || '/'] };

createRoot(document.getElementById('root')).render(
  <Router {...routerProps}>
    <AuthProvider><SocketProvider><GuardianProvider><RideTrackingProvider><NotificationProvider><VoiceProvider><FeedbackProvider>
      {/* A shared link opens without the rest of the app, as in TrackingApp. */}
      {/^\/(track|guardian)\//.test(params.get('p')) ? <Routes><Route path="/guardian/:token" element={<GuardianLink />} /><Route path="/track/:token" element={<PublicLiveTracking />} /></Routes> : <App />}
    </FeedbackProvider></VoiceProvider></NotificationProvider></RideTrackingProvider></GuardianProvider></SocketProvider></AuthProvider>
  </Router>
);
