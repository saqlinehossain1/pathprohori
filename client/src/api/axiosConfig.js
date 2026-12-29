import axios from 'axios';

const rawApiUrl = import.meta.env.VITE_API_URL || '';
const API_BASE = rawApiUrl ? `${rawApiUrl.replace(/\/$/, '')}/api` : '/api';

const API = axios.create({
  baseURL: API_BASE,
});

API.interceptors.request.use((config) => {
  const token = localStorage.getItem('pathprohori_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let onSignInEnded = () => {};
export const whenSignInEnds = (tell) => {
  onSignInEnded = tell;
};

API.interceptors.response.use(undefined, (error) => {
  const token = localStorage.getItem('pathprohori_token');
  // An answer to an older token says nothing about the sign-in there is now.
  if (error.response?.status === 401 && token && error.config?.headers?.Authorization === `Bearer ${token}`) onSignInEnded();
  return Promise.reject(error);
});

export default API;
