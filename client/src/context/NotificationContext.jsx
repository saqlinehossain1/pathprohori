import React, { createContext, useContext, useEffect, useState } from 'react';
import { AuthContext } from './AuthContext';
import { joinUserRoom, leaveUserRoom, socket } from '../services/socket';
import API from '../api/axiosConfig';
import { saveRead } from '../api/alertApi';

// The sentence of a live alarm, in the server's words, so it reads the same before and after a reload.
const describeAlarm = ({ alertType, commuterName, vehicleType, numberPlate, destination }) => {
  const vehicle = `${vehicleType || 'Vehicle'} (${numberPlate || ''})`;
  const place = destination || 'In Transit';
  const ride = `${vehicle} -> ${place}.`;
  if (alertType === 'ROUTE_DEVIATION') {
    return { title: '🚨 Route Deviation Detected', message: `${commuterName} deviated from their planned route. ${ride}` };
  }
  if (alertType === 'UNEXPECTED_STOP') {
    return { title: '🚨 Unexpected Stop Detected', message: `${commuterName} has been stationary unexpectedly. ${ride}` };
  }
  if (alertType === 'BATTERY_CRITICAL') {
    return { title: '🚨 Phone Battery Almost Empty', message: `The phone battery of ${commuterName} is almost empty. ${ride}` };
  }
  return {
    title: '🚨 CRITICAL PANIC ALERT',
    message: `${commuterName} activated CRITICAL PANIC mode in ${vehicle}. Destination: ${place}`,
  };
};

// A silent duress stays one, whatever is sent about the same alarm later.
const mergeAlertType = (existing, incoming) =>
  existing === 'SILENT_DURESS' ? existing : incoming || existing;

export const NotificationContext = createContext();

export const NotificationProvider = ({ children }) => {
  const { user } = useContext(AuthContext);
  const [notifications, setNotifications] = useState([]);
  // Without this, an empty list looks the same as a list that never arrived.
  const [loadStatus, setLoadStatus] = useState('loading');
  const [loadCount, setLoadCount] = useState(0);

  // Fetch historical / active emergencies on mount or when user changes
  useEffect(() => {
    if (!user?._id) return;

    const fetchInitialEmergencies = async () => {
      setLoadStatus('loading');
      try {
        let combined = [];
        const response = await API.get('/emergency');
        if (Array.isArray(response.data)) {
          // Filter out emergencies triggered by the logged-in user themselves
          const guardianAlerts = response.data.filter(
            (n) => n.user?.id !== user._id && n.user?._id !== user._id
          );
          combined = [...guardianAlerts];
        }
        const warningResponse = await API.get('/notifications');
        if (Array.isArray(warningResponse.data)) {
          const warnings = warningResponse.data.map((item) => ({
            id: item._id,
            emergencyId: item._id,
            tripId: item.tripId,
            type: item.type || 'WARNING',
            alertType: item.type === 'WARNING' ? 'MANUAL_UNSAFE' : item.type,
            title: item.title,
            message: `${item.commuterName || 'A traveler'} has a safety warning for ${item.destination || 'their journey'}.`,
            user: { name: item.commuterName, id: item.senderId, phone: item.commuterPhone },
            location: item.location,
            timestamp: item.createdAt,
            status: item.resolvedAt ? 'RESOLVED' : 'ACTIVE',
            read: item.isRead,
          }));
          combined = [...combined, ...warnings];
        }

        // Deduplicate and sort newest-first so resolved panic alerts stay at the top in chronological order
        const seen = new Set();
        const deduped = combined.filter((item) => {
          const key = String(item.id || item.emergencyId || '');
          if (!key || seen.has(key)) return false;
          seen.add(key);
          return true;
        });
        deduped.sort(
          (a, b) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime()
        );
        setNotifications(deduped);
        setLoadStatus('ready');
      } catch (err) {
        console.warn('[NotificationContext] Initial emergency fetch error:', err.message);
        setLoadStatus('failed');
      }
    };

    fetchInitialEmergencies();
  }, [user?._id, loadCount]);

  useEffect(() => {
    if (!user?._id) return;

    const userId = user._id;

    // Join room for real-time alerts
    joinUserRoom();

    const handleConnect = () => {
      joinUserRoom();
    };

    const handleEmergencyAlert = (data) => {
      // Ignore emergency alerts triggered by the user themselves
      if (data.user?.id === userId || data.user?._id === userId) {
        return;
      }

      const newNotification = {
        id: data.emergencyId || data.id || `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        emergencyId: data.emergencyId || data.id,
        tripId: data.tripId || data.trip?._id || data.trip,
        trackingToken: data.trackingToken,
        trackingUrl: data.trackingUrl,
        type: data.type || 'EMERGENCY',
        alertType: data.alertType,
        title: data.title || '🚨 Emergency Alert',
        message: data.message || `${data.user?.name || 'A commuter'} has triggered an emergency alert!`,
        user: data.user || null,
        location: data.location || null,
        timestamp: data.timestamp || new Date().toISOString(),
        status: data.status || 'ACTIVE',
        read: false,
      };

      setNotifications((prev) => {
        const existingIdx = prev.findIndex(
          (n) => String(n.id) === String(newNotification.id) || (newNotification.emergencyId && String(n.emergencyId) === String(newNotification.emergencyId))
        );
        if (existingIdx !== -1) {
          const updated = [...prev];
          const existing = updated[existingIdx];
          updated[existingIdx] = {
            ...existing,
            ...newNotification,
            alertType: mergeAlertType(existing.alertType, newNotification.alertType),
            trackingToken: newNotification.trackingToken || existing.trackingToken,
            trackingUrl: newNotification.trackingUrl || existing.trackingUrl,
          };
          return updated;
        }
        return [newNotification, ...prev];
      });
    };

    const handleEmergencyResolved = (data) => {
      const resolvedIds = [...(data.emergencyIds || []), data.emergencyId].filter(Boolean).map(String);
      const tripIdStr = data.tripId ? String(data.tripId) : null;
      const userIdStr = data.userId ? String(data.userId) : null;

      setNotifications((prev) =>
        prev.map((n) => {
          const notifId = String(n.id || '');
          const notifEmergencyId = String(n.emergencyId || '');
          const notifTripId = String(n.tripId || '');
          const notifUserId = String(n.user?.id || n.user?._id || n.commuterId || n.senderId || '');

          // An alarm ends only by its own id: the same person may have another one still running.
          const isIdMatch = resolvedIds.some((id) => id === notifId || id === notifEmergencyId);
          const isTheirs = (tripIdStr && notifTripId === tripIdStr) || (userIdStr && notifUserId === userIdStr);

          if (isIdMatch || (n.type === 'WARNING' && isTheirs)) {
            return { ...n, status: 'RESOLVED', read: true, resolvedAt: data.resolvedAt || new Date().toISOString() };
          }
          return n;
        })
      );
    };

    const handleEmergencyAlertBroadcast = (data) => {
      if (String(data.commuterId) === String(userId)) return;

      const newNotif = {
        id: data.emergencyId || data.tripId || `notif_${Date.now()}`,
        emergencyId: data.emergencyId || data.tripId,
        tripId: data.tripId,
        trackingToken: data.trackingToken,
        trackingUrl: data.trackingUrl,
        type: 'EMERGENCY',
        alertType: data.alertType,
        ...describeAlarm(data),
        user: {
          id: data.commuterId,
          name: data.commuterName,
          phone: data.commuterPhone,
          avatarUrl: data.avatarUrl,
        },
        location: {
          latitude: data.location?.latitude ?? data.location?.lat,
          longitude: data.location?.longitude ?? data.location?.lng,
          source: data.location?.source,
          address: data.location?.address || `${data.vehicleType || 'Vehicle'} (${data.numberPlate || ''}) -> Dest: ${data.destination || 'In Transit'}`,
        },
        timestamp: data.timestamp || new Date().toISOString(),
        status: 'ACTIVE',
        read: false,
      };

      setNotifications((prev) => {
        const existingIdx = prev.findIndex(
          (n) => String(n.id) === String(newNotif.id) || (newNotif.emergencyId && String(n.emergencyId) === String(newNotif.emergencyId))
        );
        if (existingIdx !== -1) {
          const updated = [...prev];
          const existing = updated[existingIdx];
          updated[existingIdx] = {
            ...existing,
            ...newNotif,
            alertType: mergeAlertType(existing.alertType, newNotif.alertType),
            trackingToken: newNotif.trackingToken || existing.trackingToken,
            trackingUrl: newNotif.trackingUrl || existing.trackingUrl,
          };
          return updated;
        }
        return [newNotif, ...prev];
      });
    };

    const handleDuressEscalated = (data) => {
      // Never show it on the phone where the PIN was entered.
      if (String(data.userId) === String(userId)) return;
      const escalatedIds = data.emergencyIds || [data.emergencyId];
      setNotifications((prev) =>
        prev.map((notification) =>
          escalatedIds.some(
            (id) =>
              String(id) === String(notification.id) ||
              String(id) === String(notification.emergencyId)
          )
            ? {
                ...notification,
                status: 'ACTIVE',
                severity: 'CRITICAL',
                alertType: 'SILENT_DURESS',
                title: '🚨 SILENT DURESS ALERT',
                message: data.message || 'Silent duress PIN entered. Contact police immediately.',
                location: data.location || notification.location,
                read: false,
              }
            : notification
        )
      );
    };

    const handleSafetyWarning = (data) => {
      if (String(data.senderId || data.userId) === String(userId)) return;
      const alertType = data.notificationType || 'FEELING_UNSAFE';
      const warning = {
        id: data.notificationId || `warning_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
        emergencyId: data.notificationId,
        tripId: data.tripId,
        type: 'WARNING',
        alertType: alertType,
        title: data.title || (alertType === 'FEELING_UNSAFE' ? `⚠️ Commuter Feeling Unsafe: ${data.commuterName}` : 'Safety warning alert'),
        message: data.message || `${data.commuterName || 'A commuter'} is feeling unsafe. Check out on them with their location.`,
        user: { id: data.senderId || data.userId, name: data.commuterName, phone: data.commuterPhone },
        location: data.location,
        timestamp: data.timestamp || new Date().toISOString(),
        status: 'ACTIVE',
        read: false,
      };
      setNotifications((prev) => {
        const isDuplicate = prev.some((item) => {
          if (item.id === warning.id) return true;
          if (
            (item.user?.id === warning.user?.id || String(item.senderId) === String(warning.user?.id)) &&
            item.type === warning.type &&
            item.status !== 'RESOLVED' &&
            Math.abs(new Date(item.timestamp).getTime() - new Date(warning.timestamp).getTime()) < 5000
          ) {
            return true;
          }
          return false;
        });
        return isDuplicate ? prev : [warning, ...prev];
      });
    };

    // Feeling safe again ends warnings. An alarm keeps running until it is turned off itself.
    const handleCommuterMarkedSafe = (data) => {
      setNotifications((prev) =>
        prev.map((item) => {
          if (item.type === 'WARNING' && String(item.user?.id) === String(data.userId)) {
            return { ...item, status: 'RESOLVED', read: true, resolvedAt: data.timestamp || new Date().toISOString() };
          }
          return item;
        })
      );
    };

    socket.on('connect', handleConnect);
    socket.on('EMERGENCY_ALERT', handleEmergencyAlert);
    socket.on('EMERGENCY_ALERT_BROADCAST', handleEmergencyAlertBroadcast);
    socket.on('EMERGENCY_RESOLVED', handleEmergencyResolved);
    socket.on('EMERGENCY_DURESS_ESCALATED', handleDuressEscalated);
    socket.on('SAFETY_WARNING', handleSafetyWarning);
    socket.on('COMMUTER_FEELING_UNSAFE', handleSafetyWarning);
    socket.on('COMMUTER_MARKED_SAFE', handleCommuterMarkedSafe);

    return () => {
      // After signing out this phone must not hear any more alerts.
      leaveUserRoom();
      socket.off('connect', handleConnect);
      socket.off('EMERGENCY_ALERT', handleEmergencyAlert);
      socket.off('EMERGENCY_ALERT_BROADCAST', handleEmergencyAlertBroadcast);
      socket.off('EMERGENCY_RESOLVED', handleEmergencyResolved);
      socket.off('EMERGENCY_DURESS_ESCALATED', handleDuressEscalated);
      socket.off('SAFETY_WARNING', handleSafetyWarning);
      socket.off('COMMUTER_FEELING_UNSAFE', handleSafetyWarning);
      socket.off('COMMUTER_MARKED_SAFE', handleCommuterMarkedSafe);
    };
  }, [user?._id]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAsRead = (ids) => {
    const isMeant = ({ id, read }) => !read && ids.includes(String(id));
    setNotifications((prev) => prev.map((item) => (isMeant(item) ? { ...item, read: true } : item)));
    // If this fails, they only show as new again after a reload.
    saveRead(notifications.filter(isMeant)).catch((err) =>
      console.warn('[NotificationContext] Read marks were not saved:', err.message)
    );
  };

  const markAsResolved = (notificationId) => {
    setNotifications((prev) =>
      prev.map((notification) =>
        String(notification.id) === String(notificationId)
          ? { ...notification, status: 'RESOLVED', read: true, resolvedAt: new Date().toISOString() }
          : notification
      )
    );
  };

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        loadStatus,
        reload: () => setLoadCount((count) => count + 1),
        unreadCount,
        markAsRead,
        markAsResolved,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};

export default NotificationProvider;
