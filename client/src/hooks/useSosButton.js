import { useContext, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../api/axiosConfig';
import { AuthContext } from '../context/AuthContext';
import { useToast } from '../context/FeedbackContext';
import { getSosCoords } from '../utils/sosLocation';

export const SOS_COUNTDOWN_SECONDS = 5;
const ATTEMPTS = 3;
const MAX_POSITION_AGE = 2 * 60 * 1000;

/**
 * The SOS button means "I feel unsafe": guardians and operators get a warning in the app, with no SMS, call or PIN.
 * The full alarm is PanicButton. A tap starts a countdown, a later tap cancels it, and at zero the warning is sent.
 * While the person is marked unsafe a tap marks them safe. Call this once, in the app shell.
 */
export const useSosButton = () => {
  const toast = useToast();
  const { user, setUser } = useContext(AuthContext);
  const navigate = useNavigate();
  const [sending, setSending] = useState(false);
  const [countdown, setCountdown] = useState(null);
  const timerRef = useRef(null);

  const isUnsafe = user?.safetyStatus === 'UNSAFE';

  const dispatchSafetyStatus = async (safetyStatus) => {
    setSending(true);
    const found = safetyStatus === 'UNSAFE' ? await getSosCoords().catch(() => null) : null;
    // This warning has no place to say how old a position is, so an old one is left out.
    const coords = found?.locationAt && Date.now() - new Date(found.locationAt) < MAX_POSITION_AGE ? found : null;
    const body = { safetyStatus, latitude: coords?.latitude, longitude: coords?.longitude };

    for (let attempt = 1; attempt <= ATTEMPTS; attempt += 1) {
      try {
        const { data } = await API.post('/auth/safety-status', body);
        setUser((prev) => ({ ...prev, safetyStatus, safetyStatusLocation: data.safetyStatusLocation || prev?.safetyStatusLocation }));
        navigate('/');
        break;
      } catch (error) {
        console.error('Could not change the safety status:', error);
        // The server understood and refused: the same request again will not help.
        const isFinal = attempt === ATTEMPTS || (error.response && error.response.status < 500);
        if (isFinal) {
          toast(
            safetyStatus === 'UNSAFE'
              ? 'Not sent. Your guardians do not know yet. Press SOS again, or call 999.'
              : 'Not sent. Your guardians still see you as unsafe. Try again.',
            'error'
          );
          break;
        }
        await new Promise((resolve) => setTimeout(resolve, attempt * 1500));
      }
    }
    setSending(false);
  };

  useEffect(() => {
    if (countdown === null) return undefined;

    if (countdown <= 0) {
      setCountdown(null);
      dispatchSafetyStatus('UNSAFE');
      return undefined;
    }

    timerRef.current = setTimeout(() => {
      setCountdown((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [countdown]);

  // Signing out during the countdown stops it.
  useEffect(() => {
    if (!user?._id) setCountdown(null);
  }, [user?._id]);

  const press = () => {
    if (sending) return;

    if (countdown !== null) {
      // A double tap by a shaking hand must not cancel what it has just started.
      if (countdown === SOS_COUNTDOWN_SECONDS) return;
      if (timerRef.current) clearTimeout(timerRef.current);
      setCountdown(null);
      return;
    }

    if (isUnsafe) {
      dispatchSafetyStatus('SAFE');
      return;
    }

    setCountdown(SOS_COUNTDOWN_SECONDS);
  };

  return { countdown, sending, isUnsafe, press };
};

export default useSosButton;
