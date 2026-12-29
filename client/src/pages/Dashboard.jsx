import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import tripApi from '../api/tripApi';
import Modal from '../components/common/Modal';
import HomePanel from '../components/home/HomePanel';
import { useVoice } from '../hooks/useVoice';
import { getHomeMode, getStatus, isSignalLost, isWarning } from '../components/home/homeStatus';
import HomeView from '../components/home/HomeView';
import { isResponder as checkResponder } from '../components/layout/navigation';
import AlarmDeactivationForm from '../components/trip/AlarmDeactivationForm';
import DuressPinModal from '../components/voice/DuressPinModal';
import { AuthContext } from '../context/AuthContext';
import { useToast } from '../context/FeedbackContext';
import { useNotifications } from '../context/NotificationContext';
import { useRideTracking } from '../context/RideTrackingContext';
import { useBatteryLevel } from '../hooks/useBatteryLevel';
import { useNearby } from '../hooks/useNearby';
import { useSafetyStatusSync } from '../hooks/useSafetyStatusSync';
import { useTrip } from '../hooks/useTrip';
import { getLastSignal } from '../utils/lastSignal';
import { getRecentPlaces, toPoint } from '../utils/places';

export const Dashboard = ({ sideSlot }) => {
  const { user } = useContext(AuthContext);
  const { isQuietAlarm } = useVoice();
  const { notifications, loadStatus, reload } = useNotifications();
  const navigate = useNavigate();
  const toast = useToast();
  const { activeTrip, signalLossAlert, loading, error, deactivating, deactivateAlarm, refreshActiveTrip } = useTrip();
  const { isOffline } = useRideTracking();
  const [recentPlaces, setRecentPlaces] = useState([]);
  const [pinDialog, setPinDialog] = useState(null); // 'arrived' | 'sos'
  const [now, setNow] = useState(Date.now);
  useSafetyStatusSync();

  const isResponder = checkResponder(user);
  const nearby = useNearby();

  // Every "min ago" on the page moves together.
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);

  const hasTrip = Boolean(activeTrip);
  useEffect(() => {
    if (hasTrip || isResponder) return undefined;
    let cancelled = false;
    // Only a shortcut, so a failure shows nothing.
    tripApi
      .getTripHistory()
      .then((trips) => !cancelled && setRecentPlaces(getRecentPlaces(Array.isArray(trips) ? trips : [])))
      .catch((err) => console.warn('Could not load recent places:', err.message));
    return () => {
      cancelled = true;
    };
  }, [hasTrip, isResponder]);

  const wasAsking = useRef(false);
  const askForLocation = () => {
    wasAsking.current = true;
    nearby.askForLocation();
  };
  useEffect(() => {
    if (nearby.locationStatus === 'waiting' || !wasAsking.current) return;
    wasAsking.current = false;
    if (nearby.locationStatus === 'off') {
      toast('Location is still off. Allow it for this site in your browser settings.', 'error');
    }
  }, [nearby.locationStatus, toast]);

  const alerts = useMemo(
    () => notifications.filter((alert) => alert.status === 'ACTIVE').sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)),
    [notifications]
  );

  const mode = getHomeMode({ user, trip: activeTrip, isSignalLost: isSignalLost(activeTrip, isOffline, signalLossAlert), isTripLoading: loading, tripError: error, isResponder, isQuietAlarm });
  const battery = useBatteryLevel(hasTrip);
  const status = getStatus(mode, {
    battery,
    user,
    trip: activeTrip,
    lastSignal: activeTrip && getLastSignal(activeTrip),
    nearby,
    alerts,
    alertStatus: loadStatus,
    now,
  });

  const pins =
    mode === 'responder'
      ? alerts
          .map((alert) => ({ id: alert.id, at: toPoint(alert.location), kind: isWarning(alert) ? 'warning' : 'sos', name: `${alert.user?.name || 'Someone'}: open alert`, onOpen: () => navigate('/notifications') }))
          .filter((pin) => pin.at)
      : nearby.dangers.map((danger) => ({ id: danger._id, at: danger.at, kind: 'danger', name: danger.title, onOpen: () => navigate(`/incident/${danger._id}`) }));

  const end = activeTrip ? toPoint(activeTrip.destinationCoords) : null;
  // Open alerts can be far away, and fitting the operator in as well would zoom the map out.
  const you = mode === 'responder' && pins.length ? null : nearby.position;
  const map = (you || end || pins.length > 0) && {
    you,
    isLive: mode === 'ride',
    isFaded: mode === 'lost',
    pins,
    route: (activeTrip?.plannedRoute || []).map(toPoint).filter(Boolean),
    end,
  };

  // The server alone knows which PIN was used. Everything here is the same for both.
  const finishRide = async (pin) => {
    await deactivateAlarm(pin, true);
    setPinDialog(null);
  };
  const turnOffSos = async (pin) => {
    await deactivateAlarm(pin);
    setPinDialog(null);
  };

  return (
    <>
      <HomeView
        mode={mode}
        status={status}
        map={map || null}
        isLocationOff={nearby.locationStatus === 'off'}
        sideSlot={sideSlot}
      >
        <HomePanel
          mode={mode}
          trip={activeTrip}
          nearby={{ ...nearby, askForLocation }}
          battery={battery}
          recentPlaces={recentPlaces}
          guardians={user.guardians || []}
          alerts={alerts}
          alertStatus={loadStatus}
          onReloadAlerts={reload}
          onRetryTrip={refreshActiveTrip}
          onArrived={() => setPinDialog('arrived')}
          onTurnOffSos={() => setPinDialog('sos')}
          now={now}
          go={navigate}
        />
      </HomeView>

      <DuressPinModal
        isOpen={pinDialog === 'arrived'}
        onClose={() => !deactivating && setPinDialog(null)}
        loading={deactivating}
        onDeactivate={finishRide}
        title="Finish ride"
        description="Enter your 4-digit PIN to finish this ride."
      />
      <Modal isOpen={pinDialog === 'sos'} onClose={() => setPinDialog(null)} title="Turn off SOS">
        <AlarmDeactivationForm onDeactivate={turnOffSos} loading={deactivating} />
      </Modal>
    </>
  );
};

export default Dashboard;
