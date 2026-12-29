import React, { createContext, useState, useEffect, useCallback, useContext, useRef } from 'react';
import { AuthContext } from './AuthContext';
import { SocketContext } from './SocketContext';
import authApi from '../api/authApi';
import { tripApi } from '../api/tripApi';
import { triggerEmergency as triggerStandaloneEmergency, resolveEmergency as resolveStandaloneEmergency } from '../services/emergencyService';
import { captureEvidenceBurst } from '../services/evidenceLockerService';
import { getSosCoords } from '../utils/sosLocation';
import { ownPhrase } from '../utils/safetySetup';

// A forgotten voice test must not leave the real voice SOS paused.
const PRACTICE_TIMEOUT_MS = 60000;

export const VoiceContext = createContext();

// Web Audio API: synthesize crisp countdown warning tick
const playCountdownBeep = (freq = 880) => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.25, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.22);
  } catch (e) {
    // AudioContext may be blocked before interaction
  }
};

// Web Audio API: synthesize urgent emergency siren audio
const playEmergencySirenSound = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(750, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1150, ctx.currentTime + 0.35);
    osc.frequency.exponentialRampToValueAtTime(750, ctx.currentTime + 0.7);
    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 1.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 1.1);
  } catch (e) {
    console.error('Audio siren play error:', e);
  }
};

const MAX_SOS_ATTEMPTS = 3;
// The server does different work for the two PINs. This wait hides the difference in time.
const MIN_PIN_CHECK_MS = 1200;
const ACTIVE_SOS_KEY = 'pathprohori_active_sos';
const ACTIVE_SOS_MAX_AGE_MS = 24 * 60 * 60 * 1000;

// Remembers an SOS sent without a trip, so reloading the page brings back the PIN screen.
const saveActiveSos = (value) => {
  try {
    if (value) localStorage.setItem(ACTIVE_SOS_KEY, JSON.stringify(value));
    else localStorage.removeItem(ACTIVE_SOS_KEY);
  } catch {}
};

const loadActiveSos = (userId) => {
  try {
    const saved = JSON.parse(localStorage.getItem(ACTIVE_SOS_KEY));
    const isCurrent = Date.now() - saved.startedAt < ACTIVE_SOS_MAX_AGE_MS;
    return isCurrent && String(saved.userId) === String(userId) ? saved : null;
  } catch {
    return null;
  }
};

// Remembers that the alarm began with the voice phrase, so a reload does not open the red screen.
const QUIET_KEY = 'pathprohori_quiet_alarm';
const loadQuietFor = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(QUIET_KEY));
    return Date.now() - saved.startedAt < ACTIVE_SOS_MAX_AGE_MS ? saved.userId : null;
  } catch {
    return null;
  }
};

export const VoiceProvider = ({ children }) => {
  const { user, setUser } = useContext(AuthContext);
  const { activeTrip, setActiveTrip } = useContext(SocketContext) || {};

  // Hands-free state (default ON whenever user enters the website)
  const [handsFreeActive, setHandsFreeActiveState] = useState(() => {
    try {
      const stored = localStorage.getItem('pathprohori_handsfree_voice');
      return stored !== null ? stored === 'true' : true;
    } catch {
      return true;
    }
  });

  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [keywordMatched, setKeywordMatched] = useState(false);
  // Voice test: hears the phrase but can never raise an alarm.
  const [practiceActive, setPracticeActive] = useState(false);
  const [practiceMatched, setPracticeMatched] = useState(false);
  // What really happened to the SOS: null, 'SENDING', 'SENT' or 'FAILED'
  const [sosStatus, setSosStatus] = useState(null);
  const [sosResult, setSosResult] = useState(null);
  const [savingPhrase, setSavingPhrase] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);

  // 10-Second Alarm Grace Period Countdown State
  const [alarmTimerActive, setAlarmTimerActive] = useState(false);
  const [graceCountdown, setGraceCountdown] = useState(10);
  const [emergencyActive, setEmergencyActive] = useState(false);
  const [activeEmergencyId, setActiveEmergencyId] = useState(null);
  const [deactivatingAlarm, setDeactivatingAlarm] = useState(false);
  // An alarm started by voice makes no sound and shows only a small bar: whoever is near must not notice it.
  const [quietFor, setQuietFor] = useState(loadQuietFor);
  const isQuietAlarm = Boolean(user?._id) && quietFor === user._id;
  const isQuietRef = useRef(isQuietAlarm);
  isQuietRef.current = isQuietAlarm;

  // Listening needs a signed-in person who has chosen a phrase.
  const isVoiceOn = handsFreeActive && Boolean(ownPhrase(user));

  // Refs for stable callbacks
  const recognitionRef = useRef(null);
  const isListeningRef = useRef(false);
  const isStartingRef = useRef(false);
  const intentionalStopRef = useRef(false);
  const permissionDeniedRef = useRef(false);
  const retryCountRef = useRef(0);
  const handsFreeActiveRef = useRef(isVoiceOn);
  const alarmTimerActiveRef = useRef(alarmTimerActive);
  const emergencyActiveRef = useRef(emergencyActive);
  const activeTripRef = useRef(activeTrip);
  const userRef = useRef(user);
  const phraseMatchedRef = useRef(false);
  const restartTimeoutRef = useRef(null);
  const gracefulUiTimeoutRef = useRef(null);
  const countdownIntervalRef = useRef(null);
  const rollingSpeechRef = useRef({ text: '', updatedAt: 0 });
  const practiceRef = useRef(false);
  const practiceTimeoutRef = useRef(null);
  // The SOS started on this phone: { standalone, sent, stopRetrying }
  const sosRef = useRef(null);
  const sosDispatchRef = useRef(null);

  const clearPractice = useCallback(() => {
    practiceRef.current = false;
    setPracticeActive(false);
    if (practiceTimeoutRef.current) {
      clearTimeout(practiceTimeoutRef.current);
      practiceTimeoutRef.current = null;
    }
  }, []);

  const setQuietAlarm = useCallback((isQuiet) => {
    const userId = isQuiet ? userRef.current?._id : null;
    isQuietRef.current = Boolean(userId);
    setQuietFor(userId || null);
    try {
      if (userId) localStorage.setItem(QUIET_KEY, JSON.stringify({ userId, startedAt: Date.now() }));
      else localStorage.removeItem(QUIET_KEY);
    } catch {}
  }, []);
  const showFullAlarm = useCallback(() => setQuietAlarm(false), [setQuietAlarm]);

  // Sync refs with state
  useEffect(() => {
    handsFreeActiveRef.current = isVoiceOn;
  }, [isVoiceOn]);

  useEffect(() => {
    alarmTimerActiveRef.current = alarmTimerActive;
  }, [alarmTimerActive]);

  useEffect(() => {
    emergencyActiveRef.current = emergencyActive;
  }, [emergencyActive]);

  useEffect(() => {
    activeTripRef.current = activeTrip;
    if (activeTrip && (activeTrip.status === 'EMERGENCY' || activeTrip.status === 'DURESS')) {
      setAlarmTimerActive(false);
      alarmTimerActiveRef.current = false;
      setEmergencyActive(true);
      emergencyActiveRef.current = true;
    } else if (!activeTrip || activeTrip.status === 'ACTIVE' || activeTrip.status === 'COMPLETED') {
      // A trip refresh must not hide an SOS that is unsent or has nothing to do with a trip.
      if (sosRef.current && (sosRef.current.standalone || !sosRef.current.sent)) return;
      if (emergencyActiveRef.current) {
        sosRef.current = null;
        setSosStatus(null);
        setSosResult(null);
        setEmergencyActive(false);
        emergencyActiveRef.current = false;
        setQuietAlarm(false);
      }
      // Left over from an alarm that ended while the app was closed.
      if (activeTrip && !alarmTimerActiveRef.current && isQuietRef.current) setQuietAlarm(false);
    }
  }, [activeTrip, setQuietAlarm]);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  // Persist hands-free preference
  const setHandsFreeActive = useCallback((val) => {
    const nextVal = Boolean(val);
    setHandsFreeActiveState(nextVal);
    try {
      localStorage.setItem('pathprohori_handsfree_voice', String(nextVal));
    } catch {}
    if (!nextVal) {
      stopListening();
    } else {
      // Also without a phrase: this is what asks for the microphone. Nothing can match then.
      startListening();
    }
  }, []);

  // { emergencyPhrase, normalPin, fakePin }: only what changes, with currentPassword.
  const saveSettings = async (settings) => {
    try {
      setSavingPhrase(true);
      const updatedUser = await authApi.updateProfile(settings);
      setUser((prev) => ({ ...prev, ...updatedUser }));
      return updatedUser;
    } catch (err) {
      console.error('Failed to update voice settings:', err);
      throw err;
    } finally {
      setSavingPhrase(false);
    }
  };

  // Stop Speech Recognition
  const stopListening = useCallback(() => {
    clearPractice();
    // Words already heard must not count once listening starts again.
    rollingSpeechRef.current = { text: '', updatedAt: 0 };
    intentionalStopRef.current = true;
    isStartingRef.current = false;
    isListeningRef.current = false;
    if (restartTimeoutRef.current) {
      clearTimeout(restartTimeoutRef.current);
      restartTimeoutRef.current = null;
    }
    if (gracefulUiTimeoutRef.current) {
      clearTimeout(gracefulUiTimeoutRef.current);
      gracefulUiTimeoutRef.current = null;
    }
    const current = recognitionRef.current;
    recognitionRef.current = null;
    if (current) {
      try {
        current.abort();
      } catch (e) {}
    }
    setIsListening(false);
  }, []);

  // Sends the SOS, trying again by itself when the network or server fails.
  const dispatchSos = useCallback((isDuress = false) => {
    if (sosDispatchRef.current) return sosDispatchRef.current;
    const sos = sosRef.current;
    if (!sos) return Promise.resolve();
    sos.stopRetrying = false;
    setSosStatus('SENDING');

    const sendOnce = async (coords) => {
      const currentTrip = activeTripRef.current;
      if (currentTrip?._id && currentTrip.status !== 'COMPLETED') {
        sos.standalone = false;
        const res = await tripApi.triggerPanic(currentTrip._id, isDuress, coords);
        sos.sent = true;
        // The ride was already over, so the alarm went out without it.
        if (res.withoutRide) {
          sos.standalone = true;
          saveActiveSos({ userId: userRef.current?._id, emergencyId: res.emergencyId, startedAt: Date.now() });
          setActiveTrip?.(null);
          return res;
        }
        if (setActiveTrip) setActiveTrip(res.trip || res);
        return { ...res, emergencyId: res.emergencyId || res.emergency?._id };
      }
      sos.standalone = true;
      const res = await triggerStandaloneEmergency(coords.latitude, coords.longitude, coords.locationAt);
      const emergencyId = res?.emergency?.id || res?.emergency?._id;
      sos.sent = true;
      saveActiveSos({ userId: userRef.current?._id, emergencyId, startedAt: Date.now() });
      return { ...res, emergencyId };
    };

    const run = async () => {
      const coords = await getSosCoords();
      for (let attempt = 0; attempt < MAX_SOS_ATTEMPTS && !sos.stopRetrying; attempt += 1) {
        if (attempt > 0) {
          await new Promise((resolve) => setTimeout(resolve, attempt * 2000));
          if (sos.stopRetrying) break;
        }
        try {
          const res = await sendOnce(coords);
          setSosResult({ delivery: res.delivery, locationSource: res.locationSource });
          setSosStatus('SENT');
          if (res.emergencyId) {
            setActiveEmergencyId(res.emergencyId);
            captureEvidenceBurst(res.emergencyId, { isQuiet: isQuietRef.current }).catch((err) =>
              console.warn('[Evidence Locker Error]', err)
            );
          }
          return;
        } catch (err) {
          console.error('Failed to send SOS:', err);
          // The server understood and refused: sending the same thing again will not help.
          if (err.response && err.response.status < 500) break;
        }
      }
      setSosStatus('FAILED');
    };

    const dispatch = run().finally(() => {
      if (sosDispatchRef.current === dispatch) sosDispatchRef.current = null;
    });
    sosDispatchRef.current = dispatch;
    return dispatch;
  }, [setActiveTrip]);

  // Execute actual emergency alarm dispatch (after a countdown or manual skip)
  const executeEmergencyAlarm = useCallback(async (isDuress = false) => {
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }

    setAlarmTimerActive(false);
    alarmTimerActiveRef.current = false;
    if (sosRef.current) return;

    sosRef.current = { standalone: !activeTripRef.current?._id, sent: false, stopRetrying: false };
    setSosResult(null);
    setEmergencyActive(true);
    emergencyActiveRef.current = true;

    if (!isQuietRef.current) playEmergencySirenSound();

    await dispatchSos(isDuress);
  }, [dispatchSos]);

  const retrySos = useCallback(() => {
    if (sosRef.current && !sosRef.current.sent) dispatchSos(false);
  }, [dispatchSos]);

  // Send as soon as the connection is back.
  useEffect(() => {
    window.addEventListener('online', retrySos);
    return () => window.removeEventListener('online', retrySos);
  }, [retrySos]);

  // Bring the PIN screen back after a reload.
  useEffect(() => {
    if (!user?._id || sosRef.current) return;
    const saved = loadActiveSos(user._id);
    if (!saved) return;
    sosRef.current = { standalone: true, sent: true, stopRetrying: false };
    setActiveEmergencyId(saved.emergencyId || null);
    setSosStatus('SENT');
    setEmergencyActive(true);
    emergencyActiveRef.current = true;
  }, [user?._id]);

  // Cancel False Alarm during 10s Grace Period
  const cancelAlarmTimer = useCallback(() => {
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }
    setAlarmTimerActive(false);
    alarmTimerActiveRef.current = false;
    setGraceCountdown(10);
    setQuietAlarm(false);
    phraseMatchedRef.current = false;
    setKeywordMatched(false);

    // Auto-resume hands-free listening if enabled
    if (handsFreeActiveRef.current) {
      setTimeout(() => {
        startListening();
      }, 300);
    }
  }, []);

  // Skip Timer & Trigger Alarm Now
  const triggerAlarmNow = useCallback(() => {
    executeEmergencyAlarm(false);
  }, [executeEmergencyAlarm]);

  // The 10 seconds before an alarm goes out. Only the voice phrase starts it quietly.
  const triggerAlarmTimer = useCallback((isDuress = false, isQuiet = false) => {
    if (alarmTimerActiveRef.current || emergencyActiveRef.current) return;
    clearPractice();
    setQuietAlarm(isQuiet);

    phraseMatchedRef.current = true;
    setKeywordMatched(true);
    setAlarmTimerActive(true);
    alarmTimerActiveRef.current = true;
    setGraceCountdown(10);

    // Stop recognition while counting down to avoid self-interference
    intentionalStopRef.current = true;
    isStartingRef.current = false;
    isListeningRef.current = false;
    if (restartTimeoutRef.current) {
      clearTimeout(restartTimeoutRef.current);
      restartTimeoutRef.current = null;
    }
    if (gracefulUiTimeoutRef.current) {
      clearTimeout(gracefulUiTimeoutRef.current);
      gracefulUiTimeoutRef.current = null;
    }
    const current = recognitionRef.current;
    recognitionRef.current = null;
    if (current) {
      try {
        current.abort();
      } catch (e) {}
    }
    setIsListening(false);

    if (!isQuiet) playCountdownBeep(980);

    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current);
    }

    let remaining = 10;
    countdownIntervalRef.current = setInterval(() => {
      remaining -= 1;
      setGraceCountdown(remaining);

      if (remaining > 0) {
        // Play urgent tick each second
        const pitch = remaining <= 3 ? 1200 : remaining <= 6 ? 1050 : 880;
        if (!isQuietRef.current) playCountdownBeep(pitch);
      } else {
        clearInterval(countdownIntervalRef.current);
        countdownIntervalRef.current = null;
        executeEmergencyAlarm(isDuress);
      }
    }, 1000);
  }, [clearPractice, executeEmergencyAlarm, setQuietAlarm]);

  // Deactivate active emergency via Normal PIN or Silent Duress PIN
  const deactivateAlarm = useCallback(async (pin) => {
    setDeactivatingAlarm(true);
    const minimumWait = new Promise((resolve) => setTimeout(resolve, MIN_PIN_CHECK_MS));
    try {
      // Let a send in progress finish first, or it could start an alert after the PIN.
      if (sosRef.current) sosRef.current.stopRetrying = true;
      if (sosDispatchRef.current) await sosDispatchRef.current;

      const currentTrip = activeTripRef.current;
      if (currentTrip && currentTrip._id && !(sosRef.current?.standalone && sosRef.current.sent)) {
        const res = await tripApi.deactivateAlarm(currentTrip._id, { pinCode: pin, pin });
        await minimumWait;
        if (setActiveTrip) {
          setActiveTrip((prev) =>
            prev ? { ...prev, status: res.status || 'ACTIVE', emergencySource: undefined } : prev
          );
        }
      } else {
        await resolveStandaloneEmergency(activeEmergencyId, pin);
        await minimumWait;
      }

      sosRef.current = null;
      saveActiveSos(null);
      setSosStatus(null);
      setSosResult(null);
      setEmergencyActive(false);
      emergencyActiveRef.current = false;
      setActiveEmergencyId(null);
      setQuietAlarm(false);
      phraseMatchedRef.current = false;
      setKeywordMatched(false);

      // Auto-resume hands-free listening
      if (handsFreeActiveRef.current) {
        setTimeout(() => {
          startListening();
        }, 400);
      }
    } catch (err) {
      console.error('Failed to deactivate alarm:', err);
      // A wrong PIN must not stop an SOS that has not gone out yet.
      retrySos();
      throw err;
    } finally {
      setDeactivatingAlarm(false);
    }
  }, [activeEmergencyId, retrySos, setActiveTrip, setQuietAlarm]);

  // Start Speech Recognition (stable, zero-jitter lifecycle)
  const startListening = useCallback(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      console.warn('Speech Recognition is not supported by this browser.');
      return false;
    }

    if (
      alarmTimerActiveRef.current ||
      emergencyActiveRef.current ||
      permissionDeniedRef.current
    ) {
      return false;
    }

    // Do not tear down or restart if already listening or mid-startup
    if (isListeningRef.current || isStartingRef.current) {
      return true;
    }

    if (restartTimeoutRef.current) {
      clearTimeout(restartTimeoutRef.current);
      restartTimeoutRef.current = null;
    }

    try {
      intentionalStopRef.current = false;
      isStartingRef.current = true;

      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 3;
      recognition.lang = 'en-US';

      recognition.onstart = () => {
        if (recognitionRef.current !== recognition) return;
        isStartingRef.current = false;
        isListeningRef.current = true;
        retryCountRef.current = 0;
        if (gracefulUiTimeoutRef.current) {
          clearTimeout(gracefulUiTimeoutRef.current);
          gracefulUiTimeoutRef.current = null;
        }
        setIsListening(true);
        setPermissionDenied(false);
        setTranscript((prev) => prev || 'Listening for secret phrase...');
      };

      recognition.onresult = (event) => {
        if (recognitionRef.current !== recognition) return;
        const startIdx = Math.max(0, event.results.length - 5);
        const alternativeStreams = ['', '', ''];
        for (let i = startIdx; i < event.results.length; i++) {
          const result = event.results[i];
          for (let alt = 0; alt < 3; alt++) {
            const altTranscript = result[alt]?.transcript || result[0]?.transcript || '';
            alternativeStreams[alt] += ' ' + altTranscript;
          }
        }

        const primaryText = alternativeStreams[0].toLowerCase().trim();
        setTranscript(primaryText);

        // Preserve rolling ~5s speech buffer across seamless recognition restarts
        const now = Date.now();
        const prevBuffer =
          now - rollingSpeechRef.current.updatedAt < 5000
            ? rollingSpeechRef.current.text
            : '';
        rollingSpeechRef.current = { text: primaryText, updatedAt: now };

        // Normalize spoken text and target secret emergency phrase
        const cleanTarget = ownPhrase(userRef.current)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, ' ')
          .trim();

        const targetWords = cleanTarget.split(' ').filter(Boolean);
        const allSameWord =
          targetWords.length >= 2 && targetWords.every((w) => w === targetWords[0]);

        const candidateTexts = [
          primaryText,
          `${prevBuffer} ${primaryText}`.trim(),
          alternativeStreams[1].toLowerCase().trim(),
          alternativeStreams[2].toLowerCase().trim(),
        ].filter(Boolean);

        const isMatch =
          cleanTarget.length > 2 &&
          candidateTexts.some((candidate) => {
            const cleanText = candidate.replace(/[^a-z0-9]+/g, ' ').trim();
            const textWords = cleanText.split(' ').filter(Boolean);
            const repeatedMatch =
              allSameWord &&
              textWords.filter((w) => w === targetWords[0]).length >=
                Math.max(2, targetWords.length - 1);
            return cleanText.includes(cleanTarget) || repeatedMatch;
          });

        if (practiceRef.current) {
          if (isMatch) setPracticeMatched(true);
          return;
        }

        if (
          isMatch &&
          !phraseMatchedRef.current &&
          !alarmTimerActiveRef.current &&
          !emergencyActiveRef.current
        ) {
          triggerAlarmTimer(false, true);
        }
      };

      recognition.onerror = (event) => {
        if (recognitionRef.current !== recognition) return;
        isStartingRef.current = false;

        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          console.warn('Speech recognition permission denied:', event.error);
          intentionalStopRef.current = true;
          permissionDeniedRef.current = true;
          isListeningRef.current = false;
          clearPractice();
          setPermissionDenied(true);
          setIsListening(false);
        } else if (event.error !== 'no-speech' && event.error !== 'aborted') {
          console.warn('Speech recognition error:', event.error);
          retryCountRef.current = Math.min(retryCountRef.current + 1, 5);
        }
      };

      recognition.onend = () => {
        if (recognitionRef.current !== recognition) return;
        isStartingRef.current = false;
        isListeningRef.current = false;

        const shouldKeepListening =
          !intentionalStopRef.current &&
          (handsFreeActiveRef.current || practiceRef.current) &&
          !alarmTimerActiveRef.current &&
          !emergencyActiveRef.current &&
          !phraseMatchedRef.current &&
          !permissionDeniedRef.current &&
          !document.hidden;

        if (!shouldKeepListening) {
          setIsListening(false);
          return;
        }

        // Keep UI indicator steady during routine seamless restarts
        if (gracefulUiTimeoutRef.current) clearTimeout(gracefulUiTimeoutRef.current);
        gracefulUiTimeoutRef.current = setTimeout(() => {
          if (!isListeningRef.current && !isStartingRef.current) {
            setIsListening(false);
          }
        }, 2000);

        const backoffMs =
          retryCountRef.current > 0
            ? Math.min(8000, 1000 * Math.pow(2, retryCountRef.current - 1))
            : 350;

        if (restartTimeoutRef.current) clearTimeout(restartTimeoutRef.current);
        restartTimeoutRef.current = setTimeout(() => {
          recognitionRef.current = null;
          if (
            !intentionalStopRef.current &&
            (handsFreeActiveRef.current || practiceRef.current) &&
            !alarmTimerActiveRef.current &&
            !emergencyActiveRef.current &&
            !phraseMatchedRef.current &&
            !permissionDeniedRef.current &&
            !document.hidden
          ) {
            startListening();
          }
        }, backoffMs);
      };

      recognition.start();
      return true;
    } catch (err) {
      isStartingRef.current = false;
      console.error('Failed to start speech recognition:', err);
      return false;
    }
  }, [triggerAlarmTimer]);

  // Ends the voice test and, if hands-free is on, brings the real voice SOS back with a
  // fresh recogniser so the practised phrase is not heard again as a real one.
  const stopPractice = useCallback(() => {
    if (!practiceRef.current) return;
    stopListening();
    if (handsFreeActiveRef.current) {
      setTimeout(() => {
        if (handsFreeActiveRef.current && !practiceRef.current) startListening();
      }, 500);
    }
  }, [startListening, stopListening]);

  const startPractice = useCallback(() => {
    setPracticeMatched(false);
    if (!ownPhrase(userRef.current)) return false;
    // Set first: a phrase heard from here on is only practice.
    practiceRef.current = true;
    if (!startListening()) {
      practiceRef.current = false;
      return false;
    }
    setPracticeActive(true);
    if (practiceTimeoutRef.current) clearTimeout(practiceTimeoutRef.current);
    practiceTimeoutRef.current = setTimeout(stopPractice, PRACTICE_TIMEOUT_MS);
    return true;
  }, [startListening, stopPractice]);

  // Auto-activate voice listening on mount / entry to website & handle tab visibility
  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    if (!isVoiceOn) {
      stopListening();
    } else {
      // Attempt immediate auto-start
      startListening();

      // Browser policy: some browsers require an initial user gesture (click or keypress)
      // to permit audio recording. This global fallback listener activates mic on first user interaction!
      const handleFirstInteraction = () => {
        if (
          handsFreeActiveRef.current &&
          !isListeningRef.current &&
          !isStartingRef.current &&
          !alarmTimerActiveRef.current &&
          !permissionDeniedRef.current
        ) {
          startListening();
        }
      };

      const handleVisibilityChange = () => {
        if (document.hidden) {
          clearPractice();
          if (recognitionRef.current) {
            intentionalStopRef.current = true;
            isStartingRef.current = false;
            isListeningRef.current = false;
            const current = recognitionRef.current;
            recognitionRef.current = null;
            try {
              current.abort();
            } catch (e) {}
            setIsListening(false);
          }
        } else if (
          handsFreeActiveRef.current &&
          !isListeningRef.current &&
          !isStartingRef.current &&
          !alarmTimerActiveRef.current &&
          !emergencyActiveRef.current &&
          !permissionDeniedRef.current
        ) {
          startListening();
        }
      };

      window.addEventListener('click', handleFirstInteraction, { once: true });
      window.addEventListener('touchstart', handleFirstInteraction, { once: true });
      window.addEventListener('keydown', handleFirstInteraction, { once: true });
      document.addEventListener('visibilitychange', handleVisibilityChange);

      return () => {
        window.removeEventListener('click', handleFirstInteraction);
        window.removeEventListener('touchstart', handleFirstInteraction);
        window.removeEventListener('keydown', handleFirstInteraction);
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      };
    }
  }, [isVoiceOn, startListening, stopListening]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      intentionalStopRef.current = true;
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
      if (practiceTimeoutRef.current) clearTimeout(practiceTimeoutRef.current);
      if (restartTimeoutRef.current) clearTimeout(restartTimeoutRef.current);
      if (gracefulUiTimeoutRef.current) clearTimeout(gracefulUiTimeoutRef.current);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch (e) {}
      }
    };
  }, []);

  return (
    <VoiceContext.Provider
      value={{
        isListening,
        transcript,
        keywordMatched,
        setKeywordMatched,
        savingPhrase,
        saveSettings,
        startListening,
        stopListening,
        sosStatus,
        sosResult,
        retrySos,
        practiceActive,
        practiceMatched,
        startPractice,
        stopPractice,
        handsFreeActive,
        setHandsFreeActive,
        permissionDenied,
        // Alarm Timer State & Actions
        alarmTimerActive,
        graceCountdown,
        triggerAlarmTimer,
        cancelAlarmTimer,
        triggerAlarmNow,
        emergencyActive,
        setEmergencyActive,
        isQuietAlarm,
        showFullAlarm,
        activeEmergencyId,
        deactivateAlarm,
        deactivatingAlarm,
        isSpeechSupported: !!(typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)),
      }}
    >
      {children}
    </VoiceContext.Provider>
  );
};

export default VoiceProvider;
