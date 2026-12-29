import { useCallback, useContext, useState } from 'react';
import authApi from '../api/authApi';
import { AuthContext } from '../context/AuthContext';
import { getChecks } from '../utils/safetySetup';
import { usePermission } from './usePermission';
import { useVoice } from './useVoice';

const FROM_BROWSER = { granted: 'allowed', denied: 'blocked' };

/** The person's own details, and what is still missing before an alarm can do its work. */
export const useSafetySetup = () => {
  const { user, setUser } = useContext(AuthContext);
  const { isListening, isSpeechSupported, permissionDenied, handsFreeActive, setHandsFreeActive } = useVoice();
  const [micPermission] = usePermission('microphone');
  const [placePermission, setPlacePermission] = usePermission('geolocation');

  let mic = isListening ? 'allowed' : FROM_BROWSER[micPermission] || 'ask';
  if (!isSpeechSupported) mic = 'none';
  else if (permissionDenied) mic = 'blocked';
  else if (mic === 'allowed' && !handsFreeActive) mic = 'off';
  const place = FROM_BROWSER[placePermission] || 'ask';

  // Only what changed is sent, so one form can never undo another.
  const saveProfile = useCallback(
    async (changes) => {
      const saved = await authApi.updateProfile(changes);
      setUser((now) => ({ ...now, ...saved }));
    },
    [setUser]
  );

  const askLocation = useCallback(
    () =>
      navigator.geolocation?.getCurrentPosition(
        () => setPlacePermission('granted'),
        (error) => {
          if (error.code === error.PERMISSION_DENIED) setPlacePermission('denied');
        },
        { timeout: 15000 }
      ),
    [setPlacePermission]
  );

  return {
    user,
    guardians: user.guardians || [],
    checks: getChecks({ user, mic, place }),
    mic,
    place,
    saveProfile,
    askLocation,
    askMic: () => setHandsFreeActive(true),
  };
};

export default useSafetySetup;
