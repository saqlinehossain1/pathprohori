import React, { useContext, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Navigation } from 'lucide-react';
import tripApi from '../api/tripApi';
import Button from '../components/common/Button';
import Modal from '../components/common/Modal';
import HomePanel from '../components/home/HomePanel';
import { useVoice } from '../hooks/useVoice';
import { getHomeMode, getStatus, isSignalLost } from '../components/home/homeStatus';
import HomeView from '../components/home/HomeView';
import PlaceSearch from '../components/journey/PlaceSearch';
import RideDetails from '../components/journey/RideDetails';
import RideDone from '../components/journey/RideDone';
import RideForm from '../components/journey/RideForm';
import RideHistory from '../components/journey/RideHistory';
import RideTools from '../components/journey/RideTools';
import { MakePin } from '../components/setup/SecretFields';
import AlarmDeactivationForm from '../components/trip/AlarmDeactivationForm';
import DuressPinModal from '../components/voice/DuressPinModal';
import { AuthContext } from '../context/AuthContext';
import { useRideTracking } from '../context/RideTrackingContext';
import { useBatteryLevel } from '../hooks/useBatteryLevel';
import { useNearby } from '../hooks/useNearby';
import { useRoadRoute } from '../hooks/useRoadRoute';
import { useTrip } from '../hooks/useTrip';
import { getLastSignal } from '../utils/lastSignal';
import { getRecentPlaces, toPoint } from '../utils/places';
import { CONNECTION_MESSAGES, getFailureKind } from '../utils/requestError';
import { isPinMissing } from '../utils/secretErrors';

const MINUTE = 60 * 1000;
const DEFAULT_MINUTES = 30;
// The buttons move in fives.
const roundMinutes = (minutes) => Math.min(300, Math.max(5, Math.round(minutes / 5) * 5));

// from: null means "where I am now", read again when the ride starts.
const emptyForm = (chosen) => ({
  from: null,
  to: chosen?.destination ? { name: chosen.destination, coords: chosen.destinationCoords } : null,
  minutes: chosen?.minutes ? roundMinutes(chosen.minutes) : DEFAULT_MINUTES,
  vehicleType: 'CNG Auto',
  numberPlate: '',
  vehicleColor: '',
  driverDescription: '',
  photoUrl: '',
});

const FROM_HINTS = { waiting: 'Finding where you are', off: 'Choose a start point', on: 'Choose a start point' };

/** Fill in, start, follow and finish a ride. */
export const LogJourney = ({ sideSlot }) => {
  const { user } = useContext(AuthContext);
  const { isQuietAlarm } = useVoice();
  const navigate = useNavigate();
  // Home passes the place the person tapped.
  const { state: chosen } = useLocation();
  const { activeTrip: trip, signalLossAlert, loading, error: tripError, deactivating, startTrip, deactivateAlarm, refreshActiveTrip } = useTrip();
  const { position: ridePosition, isOffline } = useRideTracking();
  const nearby = useNearby({ withDangers: false });
  const battery = useBatteryLevel(Boolean(trip));

  const [form, setForm] = useState(() => emptyForm(chosen));
  const [choosing, setChoosing] = useState(null); // 'from' | 'to'
  const [recent, setRecent] = useState([]);
  const [isStarting, setIsStarting] = useState(false);
  const [startError, setStartError] = useState('');
  const [dialog, setDialog] = useState(null); // 'arrived' | 'sos' | 'details' | 'history' | 'pin'
  const [arrived, setArrived] = useState(null);
  const [now, setNow] = useState(Date.now);

  const hasTrip = Boolean(trip);
  const guardians = user.guardians || [];
  const change = (part) => setForm((old) => ({ ...old, ...part }));

  // Every time on the page moves together.
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (hasTrip) return undefined;
    let cancelled = false;
    // Only a shortcut, so a failure shows nothing.
    tripApi
      .getTripHistory()
      .then((trips) => !cancelled && setRecent(getRecentPlaces(Array.isArray(trips) ? trips : [])))
      .catch((error) => console.warn('Could not load recent places:', error.message));
    return () => {
      cancelled = true;
    };
  }, [hasTrip]);

  const here = nearby.position && { name: nearby.area || 'Where I am now', coords: { lat: nearby.position[0], lng: nearby.position[1] } };
  const from = form.from || here;

  // Drawing only. While "from" is the live position the road is looked up once per area, not on every step.
  const [routeStart, setRouteStart] = useState(null);
  const startKey = form.from ? `${form.from.name}${form.from.coords?.lat}` : here ? `here${nearby.area}` : '';
  useEffect(() => setRouteStart(from?.coords || null), [startKey]);
  const plannedRoute = (trip?.plannedRoute || []).map(toPoint).filter(Boolean);
  const needsRoute = !plannedRoute.length;
  const foundRoute = useRoadRoute(
    needsRoute ? (trip ? trip.startCoords?.lat && trip.startCoords : routeStart) : null,
    needsRoute ? (trip ? trip.destinationCoords?.lat && trip.destinationCoords : form.to?.coords) : null
  );
  const route = needsRoute ? foundRoute : plannedRoute;

  const start = async (hasPin = user.hasNormalPin) => {
    // Without a PIN nobody could turn an alarm off on this ride.
    if (!hasPin) {
      setDialog('pin');
      return;
    }
    setDialog(null);
    setIsStarting(true);
    setStartError('');
    try {
      await startTrip({
        vehicleType: form.vehicleType,
        numberPlate: form.numberPlate.trim(),
        vehicleColor: form.vehicleColor.trim(),
        driverDescription: form.driverDescription.trim(),
        journeyNotes: '',
        photoUrl: form.photoUrl,
        estimatedTimeMinutes: form.minutes,
        startingLocation: from.name,
        startCoords: from.coords || null,
        destination: form.to.name,
        destinationCoords: form.to.coords || null,
      });
      setForm(emptyForm());
    } catch (error) {
      if (isPinMissing(error)) setDialog('pin');
      else setStartError(CONNECTION_MESSAGES[getFailureKind(error)] || error.response?.data?.message || 'The ride did not start. Try again.');
    } finally {
      setIsStarting(false);
    }
  };

  const choose = (side, place) => {
    // Without a place, open the search.
    if (place === undefined) {
      setChoosing(side);
      return;
    }
    const minutes = place?.minutes ? { minutes: roundMinutes(place.minutes) } : {};
    change({ [side]: place && { name: place.name, coords: place.coords }, ...minutes });
    setStartError('');
    setChoosing(null);
  };

  // The server alone knows which PIN was used. Everything here is the same for both.
  const finishRide = async (pin) => {
    const ride = { destination: trip.destination, minutes: Math.max(1, Math.round((Date.now() - new Date(trip.createdAt)) / MINUTE)) };
    await deactivateAlarm(pin, true);
    setArrived(ride);
    setDialog(null);
  };
  const turnOffSos = async (pin) => {
    await deactivateAlarm(pin);
    setDialog(null);
  };

  if (arrived && !trip) return <RideDone ride={arrived} onClose={() => { setArrived(null); navigate('/'); }} />;

  if (trip) {
    const mode = getHomeMode({ user, trip, isSignalLost: isSignalLost(trip, isOffline, signalLossAlert), isQuietAlarm });
    const status = getStatus(mode, { user, trip, lastSignal: getLastSignal(trip), nearby, battery, now });
    const you = toPoint(ridePosition) || nearby.position;
    const end = toPoint(trip.destinationCoords);
    const isCalm = mode === 'ride' || mode === 'lost';
    return (
      <>
        <HomeView
          mode={mode}
          status={status}
          map={you || end ? { you, isLive: mode === 'ride', isFaded: mode === 'lost', route, end } : null}
          isLocationOff={nearby.locationStatus === 'off'}
          sideSlot={sideSlot}
        >
          <HomePanel
            mode={mode}
            trip={trip}
            nearby={nearby}
            battery={battery}
            guardians={guardians}
            onArrived={() => setDialog('arrived')}
            onTurnOffSos={() => setDialog('sos')}
            now={now}
            go={(path) => (path === '/log-journey' ? setDialog('details') : navigate(path))}
          />
          {isCalm && <RideTools trip={trip} />}
        </HomeView>

        <DuressPinModal
          isOpen={dialog === 'arrived'}
          onClose={() => !deactivating && setDialog(null)}
          loading={deactivating}
          onDeactivate={finishRide}
          title="Finish ride"
          description="Enter your 4-digit PIN to finish this ride."
        />
        <Modal isOpen={dialog === 'sos'} onClose={() => setDialog(null)} title="Turn off SOS">
          <AlarmDeactivationForm onDeactivate={turnOffSos} loading={deactivating} />
        </Modal>
        <Modal isOpen={dialog === 'details'} onClose={() => setDialog(null)} title="Ride details">
          <RideDetails trip={trip} />
        </Modal>
      </>
    );
  }

  // While the ride starts the form stays, so nothing typed is lost if it fails.
  if (loading && !isStarting) return <HomeView mode="loading" status={getStatus('loading', {})} sideSlot={sideSlot}><HomePanel mode="loading" /></HomeView>;

  const startPoint = toPoint(from?.coords);
  const end = toPoint(form.to?.coords);
  return (
    <div className="relative h-full">
      <HomeView
        mode="start"
        isShort
        map={startPoint || end ? { you: startPoint, route, end } : null}
        isLocationOff={nearby.locationStatus === 'off'}
        sideSlot={sideSlot}
        foot={
          form.to && (
            <>
              {startError && <p role="alert" className="mb-2 rounded-control bg-surface px-4 py-3 text-small font-medium text-danger shadow-float">{startError}</p>}
              <Button size="lg" className="w-full !shadow-float" loading={isStarting} loadingText="Starting" onClick={from ? () => start() : () => setChoosing('from')}>
                {from ? 'Start ride' : 'Choose a start point'}
                {from && <Navigation className="h-5 w-5" aria-hidden="true" />}
              </Button>
            </>
          )
        }
      >
        {tripError && (
          <div role="alert" className="flex items-center gap-2 rounded-sheet bg-surface py-2 pl-4 pr-2 shadow-raise">
            <p className="min-w-0 flex-1 text-small">Could not check if you already have a ride on.</p>
            <Button variant="ghost" size="sm" onClick={refreshActiveTrip}>Try again</Button>
          </div>
        )}
        <RideForm
          form={form}
          change={change}
          from={from}
          fromHint={FROM_HINTS[nearby.locationStatus]}
          recent={recent}
          guardians={guardians}
          now={now}
          onChoose={choose}
          onSwap={() => change({ from: form.to, to: from })}
          onOpenHistory={() => setDialog('history')}
          onAddGuardian={() => navigate('/profile?open=add')}
        />
      </HomeView>
      {choosing && (
        <PlaceSearch
          side={choosing}
          here={here}
          isLocationOff={nearby.locationStatus === 'off'}
          onAskLocation={() => { nearby.askForLocation(); setChoosing(null); }}
          mapStart={form[choosing]?.coords || here?.coords || null}
          recent={recent}
          onPick={(place) => choose(choosing, place)}
          onClose={() => setChoosing(null)}
        />
      )}
      <Modal isOpen={dialog === 'pin'} onClose={() => setDialog(null)} title="First, your PIN">
        <MakePin intro="You type it to finish a ride or turn an alarm off. You make it only once." action="Save and start ride" onMade={() => start(true)} />
      </Modal>
      <RideHistory isOpen={dialog === 'history'} onClose={() => setDialog(null)} />
    </div>
  );
};

export default LogJourney;
