import React, { createContext, useState, useEffect } from 'react';
import authApi from '../api/authApi';
import { whenSignInEnds } from '../api/axiosConfig';
import { joinUserRoom } from '../services/socket';
import { forgetPhone } from '../utils/forgetPhone';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionError, setSessionError] = useState(false);
  // The server no longer accepts this sign-in. App decides when to leave, so an open alarm stays on the screen. Sign in then says why it is there.
  const [signInEnded, setSignInEnded] = useState(false);

  const leave = () => {
    localStorage.removeItem('pathprohori_token');
    setUser(null);
  };

  const restoreSession = async () => {
    setLoading(true);
    setSessionError(false);
    if (localStorage.getItem('pathprohori_token')) {
      try {
        setUser(await authApi.getCurrentUser());
      } catch (error) {
        console.error('Failed to load user session token:', error);
        // Only the server saying no ends the session. A weak connection must not sign people out.
        if (error.response?.status === 401) {
          leave();
        } else {
          setSessionError(true);
        }
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    whenSignInEnds(() => setSignInEnded(true));
    restoreSession();
  }, []);

  const login = async (email, password) => {
    const data = await authApi.login({ email, password });
    localStorage.setItem('pathprohori_token', data.token);
    setSignInEnded(false);
    setUser(data);
    return data;
  };

  const register = async (userData) => {
    const data = await authApi.register(userData);
    localStorage.setItem('pathprohori_token', data.token);
    setSignInEnded(false);
    setUser(data);
    return data;
  };

  const logout = async () => {
    await forgetPhone();
    setSignInEnded(false);
    leave();
  };

  /** After the other phones were signed out, this one goes on with a new token. */
  const renewSignIn = (token) => {
    localStorage.setItem('pathprohori_token', token);
    setSignInEnded(false);
    joinUserRoom();
  };

  const updateUserProfile = (updatedData) => {
    setUser((prev) => ({ ...prev, ...updatedData }));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        sessionError,
        restoreSession,
        login,
        register,
        logout,
        renewSignIn,
        signInEnded,
        leave,
        updateUserProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export default AuthProvider;
