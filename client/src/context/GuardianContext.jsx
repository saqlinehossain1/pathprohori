import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import authApi from '../api/authApi';
import guardianApi from '../api/guardianApi';
import { socket } from '../services/socket';
import { AuthContext } from './AuthContext';

// isLoaded: false until the server answered once, so an empty list is not taken for the truth.
const NOTHING = { sent: [], received: [], watching: [], isLoaded: false };
const GuardianContext = createContext({ ...NOTHING });

/** Requests to be a guardian: whom I asked, who asked me, and whose alarm I get. Who already is my guardian is in `user`. */
export const GuardianProvider = ({ children }) => {
  const { user, setUser } = useContext(AuthContext);
  const userId = user?._id;
  const [lists, setLists] = useState(NOTHING);
  const keep = useCallback(({ sent = [], received = [], watching = [], ...more }) => {
    setLists({ sent, received, watching, isLoaded: true });
    return more;
  }, []);

  useEffect(() => {
    setLists(NOTHING);
    if (!userId) return undefined;
    let isOld = false;
    const load = async (withMe) => {
      try {
        const [saved, me] = await Promise.all([guardianApi.list(), withMe && authApi.getCurrentUser()]);
        if (isOld) return;
        keep(saved);
        if (me) setUser((now) => (now?._id === me._id ? { ...now, guardians: me.guardians } : now));
      } catch (error) {
        // What was known stays. The next change or connection tries again.
        console.error('Guardian requests did not load:', error);
      }
    };
    load();
    const again = () => load(true);
    const whenSeen = () => document.visibilityState === 'visible' && load(true);
    socket.on('GUARDIANS_CHANGED', again);
    socket.on('connect', again);
    document.addEventListener('visibilitychange', whenSeen);
    return () => {
      isOld = true;
      socket.off('GUARDIANS_CHANGED', again);
      socket.off('connect', again);
      document.removeEventListener('visibilitychange', whenSeen);
    };
  }, [userId, keep, setUser]);

  const value = useMemo(
    () => ({
      ...lists,
      ask: async (person) => keep(await guardianApi.ask(person)),
      answer: async (id, accept) => keep(await guardianApi.answer(id, accept)),
      remove: async (id) => keep(await guardianApi.remove(id)),
      stopWatching: async (id) => keep(await guardianApi.stopWatching(id)),
    }),
    [lists, keep]
  );
  return <GuardianContext.Provider value={value}>{children}</GuardianContext.Provider>;
};

export const useGuardians = () => useContext(GuardianContext);
