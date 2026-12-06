import React, { useState, useEffect, useRef, useContext, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Navigation,
  MapPin,
  Activity,
  ShieldAlert,
  Bell,
  Clock,
  Car,
  Compass,
  Radio,
  ExternalLink,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import Modal from '../common/Modal';
import AlarmDeactivationForm from '../trip/AlarmDeactivationForm';
import DuressPinModal from '../voice/DuressPinModal';
import { reverseGeocodeArea } from '../../services/geocodingService';
import { useVoice } from '../../hooks/useVoice';
import { AuthContext } from '../../context/AuthContext';

const haversineMeters = (lat1, lng1, lat2, lng2) => {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const MapViewUpdater = ({ center }) => {
  const map = useMap();
  useEffect(() => {
    if (center && Array.isArray(center)) {
      map.setView(center, map.getZoom(), { animate: true });
    }
  }, [center, map]);
  return null;
};

const createCurrentUserIcon = (user) => {
  const marker = document.createElement('div');
  marker.className =
    'flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border-[3px] border-white bg-rose-600 text-sm font-black text-white shadow-lg ring-2 ring-rose-500';

  if (user?.avatarUrl) {
    const avatar = document.createElement('img');
    avatar.src = user.avatarUrl;
    avatar.alt = '';
    avatar.className = 'h-full w-full object-cover';
    avatar.onerror = () => {
      avatar.remove();
      marker.textContent = user?.name?.charAt(0)?.toUpperCase() || 'U';
    };
    marker.appendChild(avatar);
  } else {
    marker.textContent = user?.name?.charAt(0)?.toUpperCase() || 'U';
  }

  return new L.DivIcon({
    className: 'dashboard-current-user-marker',
    html: marker,
    iconSize: [44, 44],
    iconAnchor: [22, 22],
  });
};

export const DashboardTransitMapWidget = ({
  activeTrip,
  isResponseRole,
  signalLossAlert,
  panicLoading,
  onPanic,
  onComplete,
  onDeactivateAlarm,
  onSafetyStatusChange,
  deactivating,
}) => {
  const navigate = useNavigate();
  const { triggerAlarmTimer } = useVoice();
  const { user } = useContext(AuthContext);
  const currentUserIcon = useMemo(
    () => createCurrentUserIcon(user),
    [user?.avatarUrl, user?.name]
  );

  // Commuter coordinates (default: Dhaka center or user live GPS)
  const [coords, setCoords] = useState([23.8103, 90.4125]);
  const [locationName, setLocationName] = useState('Dhaka Central Corridor');

  // Emergency Panic & PIN modal states
  const [showDeactivateModal, setShowDeactivateModal] = useState(false);
  const [showFinishPinModal, setShowFinishPinModal] = useState(false);
  const [showPanicGraceModal, setShowPanicGraceModal] = useState(false);
  const [panicCountdown, setPanicCountdown] = useState(10);
  const panicTimerRef = useRef(null);

  const isEmergencyActive = activeTrip?.status === 'EMERGENCY';

  useEffect(() => {
    let cancelled = false;
    const resolveAreaName = async (lat, lng) => {
      try {
        const area = await reverseGeocodeArea(lat, lng);
        if (!cancelled && area) {
          setLocationName(area);
        }
      } catch {
        if (!cancelled) setLocationName('Dhaka');
      }
    };

    let watchId = null;
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          if (!cancelled) {
            setCoords([lat, lng]);
            setLocationName('Locating area...');
          }
          resolveAreaName(lat, lng);
        },
        () => {
          if (!cancelled) setCoords([23.8103, 90.4125]);
          resolveAreaName(23.8103, 90.4125);
        },
        { timeout: 5000, enableHighAccuracy: true }
      );

      watchId = navigator.geolocation.watchPosition(
        (pos) => {
          if (!cancelled) {
            setCoords([pos.coords.latitude, pos.coords.longitude]);
          }
        },
        () => {},
        { enableHighAccuracy: true, maximumAge: 10000, timeout: 10000 }
      );
    } else {
      resolveAreaName(23.8103, 90.4125);
    }

    return () => {
      cancelled = true;
      if (watchId !== null && 'geolocation' in navigator) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, []);

  // Panic countdown logic
  useEffect(() => {
    if (!showPanicGraceModal) return undefined;
    if (panicCountdown <= 0) {
      setShowPanicGraceModal(false);
      if (typeof onPanic === 'function') onPanic(false);
      return undefined;
    }

    panicTimerRef.current = setTimeout(() => setPanicCountdown((val) => val - 1), 1000);
    return () => clearTimeout(panicTimerRef.current);
  }, [showPanicGraceModal, panicCountdown, onPanic]);

  const handlePanic = () => {
    triggerAlarmTimer(false);
  };

  const cancelPanicGracePeriod = () => {
    clearTimeout(panicTimerRef.current);
    setShowPanicGraceModal(false);
    setPanicCountdown(10);
  };

  const handleDeactivateAlarm = async (pin) => {
    try {
      if (onDeactivateAlarm) await onDeactivateAlarm(pin);
      setShowDeactivateModal(false);
    } catch (e) {
      console.error('Deactivate alarm error:', e);
      throw e;
    }
  };

  const handleFinishWithPin = async (pin) => {
    try {
      if (onDeactivateAlarm) await onDeactivateAlarm(pin, true);
      setShowFinishPinModal(false);
    } catch (e) {
      console.error('Finish trip error:', e);
      throw e;
    }
  };

  // Calculate journey progress percentage based on live GPS distance to destination
  const calculateProgress = () => {
    if (!activeTrip) return 0;
    const startLat = activeTrip.startCoords?.lat;
    const startLng = activeTrip.startCoords?.lng;
    const destLat = activeTrip.destinationCoords?.lat;
    const destLng = activeTrip.destinationCoords?.lng;

    if (
      typeof startLat === 'number' &&
      typeof startLng === 'number' &&
      typeof destLat === 'number' &&
      typeof destLng === 'number'
    ) {
      const totalDist = haversineMeters(startLat, startLng, destLat, destLng);
      if (totalDist < 20) return 100;
      const currentLat = coords[0];
      const currentLng = coords[1];
      const remainingDist = haversineMeters(currentLat, currentLng, destLat, destLng);
      const pct = Math.round(((totalDist - remainingDist) / totalDist) * 100);
      return Math.max(0, Math.min(100, pct));
    }

    return 0;
  };

  const progress = calculateProgress();
  const isSignalLost = activeTrip?.status === 'SIGNAL_LOST' || Boolean(signalLossAlert);

  // ==========================================
  // VIEW 1: ACTIVE TRANSIT IN PROGRESS (MERGED)
  // ==========================================
  if (activeTrip) {
    return (
      <div
        className={`bento-container p-4 sm:p-6 transition-colors shadow-card ${
          isEmergencyActive ? 'border-red-300 bg-red-50/50' : 'border-white/80 bg-white/85'
        }`}
      >
        {/* Top Merged Header Row — Compact & Single-Line */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-slate-100">
          <div className="flex items-center gap-3 min-w-0">
            <div
              title="Active Transit Telemetry"
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${
                isEmergencyActive
                  ? 'bg-red-600 text-white animate-pulse'
                  : 'bg-slate-900 text-white'
              }`}
            >
              <Activity className="w-5 h-5 text-rose-400" />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-black text-slate-900 font-display tracking-tight truncate">
                  Active Transit
                </h3>
                <span
                  className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider whitespace-nowrap shrink-0 ${
                    isEmergencyActive
                      ? 'bg-red-600 text-white animate-pulse'
                      : isSignalLost
                      ? 'bg-amber-100 text-amber-800 border border-amber-300 animate-pulse'
                      : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  }`}
                >
                  {activeTrip.status || 'ACTIVE'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-semibold truncate mt-0.5 flex items-center gap-1.5">
                <Radio className="w-3 h-3 text-emerald-500 animate-pulse shrink-0" />
                <span className="truncate">Guardian Loop Synced · 15s</span>
              </p>
            </div>
          </div>

          {/* Icon-First Single-Row Action Bar with Hover Tooltips */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/log-journey')}
              title="View Live Map"
              aria-label="View Live Map"
              className="h-10 w-10 sm:w-auto sm:px-3.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-full transition-all flex items-center justify-center gap-1.5 shadow-xs cursor-pointer active:scale-95 whitespace-nowrap"
            >
              <MapPin className="w-4 h-4 text-rose-400 shrink-0" />
              <span className="hidden sm:inline">Live Map</span>
            </button>

            {!isResponseRole && (
              <button
                type="button"
                onClick={handlePanic}
                disabled={panicLoading}
                title="1-Tap Panic SOS"
                aria-label="1-Tap Panic SOS"
                className="btn-glossy h-10 px-4 bg-rose-600 hover:bg-rose-700 text-white text-xs font-black rounded-full transition-all flex items-center justify-center gap-1.5 shadow-md shadow-rose-900/30 cursor-pointer active:scale-95 whitespace-nowrap"
              >
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Panic</span>
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                isEmergencyActive ? setShowDeactivateModal(true) : setShowFinishPinModal(true)
              }
              title={isEmergencyActive ? 'Deactivate Emergency Alarm' : 'Complete Trip Safely'}
              aria-label={isEmergencyActive ? 'Deactivate Alarm' : 'Complete Trip Safely'}
              className="h-10 flex-1 sm:flex-initial px-3.5 bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-200 text-slate-800 text-xs font-bold rounded-full transition-all flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer active:scale-95 whitespace-nowrap"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{isEmergencyActive ? 'Disarm' : 'Complete'}</span>
            </button>
          </div>
        </div>

        {/* Critical Signal Loss Alert */}
        {isSignalLost && (
          <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center gap-2.5 text-amber-900 text-xs font-bold shadow-xs">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 animate-pulse" />
            <span>
              Signal lost for &gt;2 mins. Reconnecting heartbeat to guardians...
            </span>
          </div>
        )}

        {/* Real-time Journey Progress Bar */}
        <div className="my-4 p-3.5 sm:p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs font-extrabold">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-2 h-2 rounded-full bg-rose-600 animate-ping shrink-0" />
              <span className="text-slate-900 truncate">
                {activeTrip.vehicleType || 'Transit'} in Progress
              </span>
            </div>
            <span className="text-rose-600 font-mono text-xs sm:text-sm whitespace-nowrap shrink-0">
              {progress}%
            </span>
          </div>

          <div className="relative w-full h-2.5 rounded-full bg-slate-200/80 overflow-hidden border border-slate-300/60">
            <div
              className="h-full bg-gradient-to-r from-rose-500 via-rose-600 to-emerald-500 rounded-full transition-all duration-500 relative"
              style={{ width: `${progress}%` }}
            >
              <div className="absolute right-0 top-0 bottom-0 w-2 bg-white/60 animate-pulse" />
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 text-[11px] font-semibold text-slate-600 pt-0.5">
            <div
              title={activeTrip.startingLocation || activeTrip.origin || locationName}
              className="flex items-center gap-1.5 min-w-0 flex-1"
            >
              <MapPin className="w-3.5 h-3.5 text-rose-600 shrink-0" />
              <span className="truncate">
                {activeTrip.startingLocation || activeTrip.origin || locationName}
              </span>
            </div>

            <div
              title={activeTrip.destination || 'Destination'}
              className="flex items-center gap-1.5 min-w-0 flex-1 justify-end text-right"
            >
              <span className="truncate">{activeTrip.destination || 'Destination'}</span>
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            </div>
          </div>
        </div>

        {/* 4 Icon-Based Compact Details Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          <div
            title={`Vehicle: ${activeTrip.vehicleType || 'N/A'}`}
            className="glass-card p-2.5 sm:p-3 rounded-xl border border-slate-200/80 bg-white/90 flex items-center gap-2.5 min-w-0"
          >
            <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
              <Car className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-slate-400 block text-[9px] uppercase font-bold tracking-wider">
                Vehicle
              </span>
              <span className="text-slate-900 font-extrabold text-xs truncate block">
                {activeTrip.vehicleType || 'Transit'}
              </span>
            </div>
          </div>

          <div
            title={`Number Plate: ${activeTrip.numberPlate || 'N/A'}`}
            className="glass-card p-2.5 sm:p-3 rounded-xl border border-slate-200/80 bg-white/90 flex items-center gap-2.5 min-w-0"
          >
            <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-slate-400 block text-[9px] uppercase font-bold tracking-wider">
                Plate
              </span>
              <span className="text-slate-900 font-extrabold text-xs font-mono truncate block">
                {activeTrip.numberPlate || 'N/A'}
              </span>
            </div>
          </div>

          <div
            title={`Destination: ${activeTrip.destination || 'Unspecified'}`}
            className="glass-card p-2.5 sm:p-3 rounded-xl border border-slate-200/80 bg-white/90 flex items-center gap-2.5 min-w-0"
          >
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <MapPin className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-slate-400 block text-[9px] uppercase font-bold tracking-wider">
                To
              </span>
              <span className="text-slate-900 font-extrabold text-xs truncate block">
                {activeTrip.destination || 'Unspecified'}
              </span>
            </div>
          </div>

          <div
            title={`Estimated Duration: ${activeTrip.estimatedTimeMinutes || 30} Mins`}
            className="glass-card p-2.5 sm:p-3 rounded-xl border border-slate-200/80 bg-white/90 flex items-center gap-2.5 min-w-0"
          >
            <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-slate-400 block text-[9px] uppercase font-bold tracking-wider">
                ETA
              </span>
              <span className="text-slate-900 font-extrabold text-xs truncate block">
                {activeTrip.estimatedTimeMinutes || 30} Mins
              </span>
            </div>
          </div>
        </div>

        {/* PIN-Gated Alarm Deactivation Modal */}
        <Modal
          isOpen={showDeactivateModal}
          onClose={() => setShowDeactivateModal(false)}
          title="Emergency Alarm Active"
        >
          <AlarmDeactivationForm onDeactivate={handleDeactivateAlarm} loading={deactivating} />
        </Modal>

        {/* Finish Journey with PIN Modal */}
        <DuressPinModal
          isOpen={showFinishPinModal}
          onClose={() => {
            if (!deactivating) setShowFinishPinModal(false);
          }}
          loading={deactivating}
          onDeactivate={handleFinishWithPin}
          title="Finish Journey — Enter PIN"
          description="Enter your normal PIN to finish this journey safely."
        />

        {/* Panic SOS Grace Countdown Modal */}
        <Modal
          isOpen={showPanicGraceModal}
          onClose={cancelPanicGracePeriod}
          title="Emergency SOS Check"
        >
          <div className="space-y-4 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-4 border-amber-200 bg-amber-50 text-amber-600">
              <AlertTriangle className="h-8 w-8 animate-pulse" />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900 font-display">
                SOS alert starts in {panicCountdown}s
              </h3>
              <p className="mt-1 text-xs font-medium leading-relaxed text-slate-500">
                Cancel now if this was accidental. If the countdown ends, your guardians will receive the distress alert.
              </p>
            </div>
            <button
              type="button"
              onClick={cancelPanicGracePeriod}
              className="w-full rounded-full bg-emerald-600 py-3.5 text-sm font-black text-white shadow-md transition-all hover:bg-emerald-700 active:scale-95 cursor-pointer font-display"
            >
              Cancel False Alarm
            </button>
            <button
              type="button"
              onClick={() => {
                clearTimeout(panicTimerRef.current);
                setShowPanicGraceModal(false);
                if (typeof onPanic === 'function') onPanic(false);
              }}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-extrabold text-slate-600 transition-all hover:bg-slate-100 active:scale-95 cursor-pointer font-display"
            >
              Send Alert Now
            </button>
          </div>
        </Modal>
      </div>
    );
  }

  // ==========================================
  // VIEW 2: IDLE BENTO TRANSIT MAP CONTROL GROUP
  // ==========================================
  return (
    <div className="bento-container p-4 sm:p-5 overflow-hidden relative shadow-card border border-white/80">
      {/* Top Header Row — Compact & Icon-Driven */}
      <div className="flex items-center justify-between gap-2.5 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            title="Live Transit Radar"
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center shrink-0 shadow-2xs"
          >
            <Compass className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" style={{ animationDuration: '20s' }} />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 whitespace-nowrap">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                GPS Live
              </span>
            </div>
            <h3 className="text-xs sm:text-sm font-black text-slate-900 font-display tracking-tight truncate mt-0.5">
              {locationName}
            </h3>
          </div>
        </div>

        {/* Icon-First Action Controls with Hover Tooltips */}
        <div className="flex items-center gap-2 shrink-0">
          {!isResponseRole && (
            <button
              type="button"
              onClick={() => navigate('/log-journey')}
              title="Log Safe Ride — Start monitored transit journey"
              aria-label="Log Safe Ride"
              className="btn-glossy h-10 px-4 bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white text-xs font-bold rounded-full transition-all flex items-center justify-center gap-1.5 shadow-sm hover:shadow-rose-600/30 active:scale-[0.97] cursor-pointer whitespace-nowrap"
            >
              <Navigation className="w-3.5 h-3.5 shrink-0" />
              <span>Log Ride</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => navigate('/live-danger-feed')}
            title="Danger Feed — View nearby reported hazards"
            aria-label="Danger Feed"
            className="group relative h-10 w-10 sm:w-auto sm:px-3.5 bg-white/90 hover:bg-rose-50 text-slate-800 hover:text-rose-700 border border-slate-200 hover:border-rose-200 text-xs font-bold rounded-full transition-all flex items-center justify-center gap-1.5 shadow-2xs active:scale-[0.97] cursor-pointer whitespace-nowrap"
          >
            <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
            <span className="hidden sm:inline">Danger Feed</span>
          </button>
        </div>
      </div>

      {/* Map Body with OpenStreetMap Tile API */}
      <div className="pt-3 relative">
        <div className="relative w-full h-48 sm:h-56 rounded-2xl overflow-hidden border border-slate-200/90 shadow-inner z-0 bg-slate-100">
          <MapContainer
            center={coords}
            zoom={14}
            scrollWheelZoom={false}
            zoomControl={false}
            dragging={false}
            className="w-full h-full"
          >
            <MapViewUpdater center={coords} />
            <TileLayer
              url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            />
            <Circle
              center={coords}
              radius={800}
              pathOptions={{
                color: '#E11D48',
                fillColor: '#FDA4AF',
                fillOpacity: 0.16,
                weight: 1.5,
                dashArray: '4 4',
              }}
            />
            <Marker position={coords} icon={currentUserIcon}>
              <Popup className="custom-leaflet-popup">
                <div className="p-1.5 text-xs font-bold text-slate-900">
                  {locationName}
                </div>
              </Popup>
            </Marker>
          </MapContainer>

          {/* Compact Map Overlay Area Badge */}
          <div className="absolute top-2.5 left-2.5 right-2.5 z-[400] flex items-center justify-between gap-2 pointer-events-none">
            <div className="max-w-[78%] px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-md border border-slate-200 text-[11px] font-bold text-slate-900 shadow-sm flex items-center gap-1.5">
              <MapPin className="w-3 h-3 text-rose-600 shrink-0" />
              <span className="truncate">{locationName}</span>
            </div>
            <div className="px-2 py-1 rounded-full bg-white/95 backdrop-blur-md border border-slate-200 text-[10px] font-bold text-emerald-700 shadow-sm flex items-center gap-1 shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>800m</span>
            </div>
          </div>

          <div className="absolute bottom-2.5 right-2.5 z-[400]">
            <button
              type="button"
              onClick={() => navigate('/live-danger-feed')}
              title="Expand full threat map"
              className="px-3 py-1.5 rounded-full bg-slate-950/85 hover:bg-slate-950 text-white text-[11px] font-bold backdrop-blur-md shadow-md flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap active:scale-95"
            >
              <span>Expand Map</span>
              <ExternalLink className="w-3 h-3 shrink-0" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardTransitMapWidget;
