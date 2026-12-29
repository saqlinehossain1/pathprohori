import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { GuardianProvider } from './context/GuardianContext';
import { RideTrackingProvider } from './context/RideTrackingContext';
import { NotificationProvider } from './context/NotificationContext';
import { VoiceProvider } from './context/VoiceContext';
import { FeedbackProvider } from './context/FeedbackContext';
import App from './App';

export const FullApp = () => (
  <BrowserRouter>
    <AuthProvider>
      <SocketProvider>
        <GuardianProvider>
          <RideTrackingProvider>
            <NotificationProvider>
              <VoiceProvider>
                <FeedbackProvider>
                  <App />
                </FeedbackProvider>
              </VoiceProvider>
            </NotificationProvider>
          </RideTrackingProvider>
        </GuardianProvider>
      </SocketProvider>
    </AuthProvider>
  </BrowserRouter>
);

export default FullApp;
