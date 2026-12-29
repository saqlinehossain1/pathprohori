import React, { createContext, useEffect, useRef, useState, useContext } from 'react';
import { isResolvedAlert } from '../utils/emergencyMatch';
import { socket } from '../services/socket';
import { AuthContext } from './AuthContext';

export const SocketContext = createContext();

export const SocketProvider = ({ children }) => {
  const { user } = useContext(AuthContext);
  const [isConnected, setIsConnected] = useState(socket.connected);
  const [activeTrip, setActiveTrip] = useState(null);
  const [signalLossAlert, setSignalLossAlert] = useState(null);
  const userIdRef = useRef(null);
  userIdRef.current = user?._id;

  useEffect(() => {
    const onConnect = () => setIsConnected(true);
    const onDisconnect = () => setIsConnected(false);
    const onSignalLoss = (alertData) => {
      // A guardian hears this too, and it says nothing about their own ride.
      if (String(alertData.userId) !== String(userIdRef.current)) return;
      setSignalLossAlert(alertData);
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('SIGNAL_LOSS_ALERT', onSignalLoss);

    if (socket.connected) {
      setIsConnected(true);
    }

    // The Dead-Battery Final Emergency Blast fires via navigator.sendBeacon(), which is
    // fire-and-forget - the tab that sent it never gets a response back to update its own
    // trip state. This broadcast (same escalation pathway as the panic button) is what
    // actually flips the commuter's own screen to the EMERGENCY view for that case.
    const onEmergencyAlert = (alertData) => {
      setActiveTrip((prev) => {
        if (!prev || String(prev._id) !== String(alertData.tripId)) return prev;
        return { ...prev, status: 'EMERGENCY', emergencySource: alertData.source };
      });
    };

    socket.on('EMERGENCY_ALERT', onEmergencyAlert);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('SIGNAL_LOSS_ALERT', onSignalLoss);
      socket.off('EMERGENCY_ALERT', onEmergencyAlert);
    };
  }, []);

  // The warning is over when the ride is over or runs again.
  useEffect(() => {
    if (!activeTrip || activeTrip.status === 'ACTIVE') setSignalLossAlert(null);
  }, [activeTrip]);

  const [latestEmergencyAlert, setLatestEmergencyAlert] = useState(null);
  const [showGuardianModal, setShowGuardianModal] = useState(false);
  const latestEmergencyAlertRef = useRef(null);

  useEffect(() => {
    latestEmergencyAlertRef.current = latestEmergencyAlert;
  }, [latestEmergencyAlert]);

  useEffect(() => {
    if (!socket) return;

    const handleEmergencyBroadcast = (alertData) => {
      if (String(alertData.commuterId) === String(user?._id)) return;
      latestEmergencyAlertRef.current = alertData;
      setLatestEmergencyAlert(alertData);
      setShowGuardianModal(true);
    };

    // An alarm without a ride comes only as EMERGENCY_ALERT. A ride's alarm comes as both, and
    // the broadcast above has more in it, so it always wins.
    const handleEmergencyAlert = (data) => {
      const commuterId = data.user?.id || data.user?._id;
      if (!commuterId || String(commuterId) === String(user?._id)) return;
      if (data.type && data.type !== 'EMERGENCY') return;
      const current = latestEmergencyAlertRef.current;
      if (current && String(current.emergencyId) === String(data.emergencyId)) {
        // The phone sent it again, maybe with a better position. Do not reopen a hidden alert.
        if (!current.tripId && Number.isFinite(data.location?.latitude)) {
          setLatestEmergencyAlert((alert) => alert && { ...alert, location: data.location });
        }
        return;
      }
      const alertData = {
        emergencyId: data.emergencyId,
        tripId: data.tripId,
        trackingToken: data.trackingToken,
        commuterId,
        commuterName: data.user.name,
        commuterPhone: data.user.phone,
        avatarUrl: data.user.avatarUrl,
        location: data.location,
        alertType: data.alertType,
        timestamp: data.timestamp,
      };
      latestEmergencyAlertRef.current = alertData;
      setLatestEmergencyAlert(alertData);
      setShowGuardianModal(true);
    };

    const handleEmergencyResolved = (data) => {
      // Someone else's emergency ending must not close the alert on screen.
      if (!isResolvedAlert(data, latestEmergencyAlertRef.current)) return;
      latestEmergencyAlertRef.current = null;
      setLatestEmergencyAlert(null);
      setShowGuardianModal(false);
    };

    const handleDuressEscalated = (data) => {
      setLatestEmergencyAlert((current) => {
        if (!current || String(current.commuterId) !== String(data.userId)) return current;
        return {
          ...current,
          status: 'DURESS',
          severity: 'CRITICAL',
          message: data.message,
          startCoords: data.location
            ? { lat: data.location.latitude, lng: data.location.longitude }
            : current.startCoords,
        };
      });
    };

    const handleEvidenceCaptured = (data) => {
      setLatestEmergencyAlert((current) => {
        if (!current) return current;
        const alertEmergencyId = current.emergencyId || current._id || current.id;
        if (data.emergencyId && String(alertEmergencyId) === String(data.emergencyId)) {
          return {
            ...current,
            evidence: data.evidence || current.evidence,
          };
        }
        return current;
      });
    };

    socket.on('EMERGENCY_ALERT_BROADCAST', handleEmergencyBroadcast);
    socket.on('EMERGENCY_ALERT', handleEmergencyAlert);
    socket.on('EMERGENCY_RESOLVED', handleEmergencyResolved);
    socket.on('EMERGENCY_DURESS_ESCALATED', handleDuressEscalated);
    socket.on('EVIDENCE_CAPTURED', handleEvidenceCaptured);

    return () => {
      socket.off('EMERGENCY_ALERT_BROADCAST', handleEmergencyBroadcast);
      socket.off('EMERGENCY_ALERT', handleEmergencyAlert);
      socket.off('EMERGENCY_RESOLVED', handleEmergencyResolved);
      socket.off('EMERGENCY_DURESS_ESCALATED', handleDuressEscalated);
      socket.off('EVIDENCE_CAPTURED', handleEvidenceCaptured);
    };
  }, [socket, user?._id]);

  return (
    <SocketContext.Provider
      value={{
        socket,
        isConnected,
        activeTrip,
        setActiveTrip,
        signalLossAlert,
        setSignalLossAlert,
        latestEmergencyAlert,
        setLatestEmergencyAlert,
        showGuardianModal,
        setShowGuardianModal,
        reopenGuardianEmergencyModal: () => setShowGuardianModal(true),
        closeGuardianEmergencyModal: () => setShowGuardianModal(false),
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export default SocketProvider;
