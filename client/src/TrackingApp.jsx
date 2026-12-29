import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { FeedbackProvider } from './context/FeedbackContext';
import { GuardianLink } from './pages/GuardianLink';
import { PublicLiveTracking } from './pages/PublicLiveTracking';

/** A shared link opens only this page. Its visitor has no account, maybe an old phone, and is in a hurry. */
export const TrackingApp = () => (
  <BrowserRouter>
    <FeedbackProvider>
      <Routes>
        <Route path="/track/:token" element={<PublicLiveTracking />} />
        <Route path="/guardian/:token" element={<GuardianLink />} />
        <Route path="*" element={<PublicLiveTracking />} />
      </Routes>
    </FeedbackProvider>
  </BrowserRouter>
);

export default TrackingApp;
