import API from './axiosConfig';
import { recordSignal } from '../utils/lastSignal';

export const tripApi = {
  createTrip: async (tripData) => {
    const { data } = await API.post('/trips', tripData);
    return data;
  },

  getActiveTrip: async () => {
    const { data } = await API.get('/trips/active');
    return data;
  },

  sendHeartbeat: async (tripId, locationData) => {
    const { data } = await API.post(`/trips/${tripId}/heartbeat`, locationData);
    recordSignal(tripId);
    return data;
  },

  updateSafetyStatus: async (tripId, payload) => {
    const { data } = await API.patch(`/trips/${tripId}/safety-status`, payload);
    return data;
  },

  // Route Deviation & Unexpected Stop Detection: commuter confirms "I'm Safe" in response
  // to an automatic safety check before it escalates to guardians.
  respondToSafetyCheck: async (tripId) => {
    const { data } = await API.post(`/trips/${tripId}/safety-check/respond`);
    return data;
  },

  completeTrip: async (tripId) => {
    const { data } = await API.put(`/trips/${tripId}/complete`);
    return data;
  },

  triggerPanic: async (tripId, isDuress = false, coords = {}) => {
    const { data } = await API.post(`/trips/${tripId}/trigger-panic`, { isDuress, ...coords }, { timeout: 30000 });
    return data;
  },

  cancelPanic: async (tripId, pinCode = '') => {
    const { data } = await API.put(`/trips/${tripId}/cancel-panic`, { pinCode });
    return data;
  },

  deactivateAlarm: async (tripId, payload) => {
    const { data } = await API.post(`/trips/${tripId}/deactivate-alarm`, payload);
    return data;
  },

  getTripHistory: async () => {
    const { data } = await API.get('/trips/history');
    return data;
  },

  // Offline Memory Storage Queue: flush the whole IndexedDB queue in one batch
  sendCoordinateBatch: async (tripId, points) => {
    const { data } = await API.post(`/trips/${tripId}/coordinates/batch`, { points });
    return data;
  },

  // Dead-Battery Final Emergency Blast: navigator.sendBeacon() (not axios/fetch) so the
  // request reliably completes even as the page unloads.
  sendBatteryEmergencyBeacon: (tripId, payload) => {
    try {
      const token = localStorage.getItem('pathprohori_token');
      const body = JSON.stringify({ ...payload, token });
      const blob = new Blob([body], { type: 'application/json' });
      const rawApiUrl = import.meta.env.VITE_API_URL || '';
      const apiPrefix = rawApiUrl ? `${rawApiUrl.replace(/\/$/, '')}/api` : '/api';
      return navigator.sendBeacon(`${apiPrefix}/trips/${tripId}/battery-emergency`, blob);
    } catch (err) {
      console.error('[Battery Emergency] sendBeacon threw an error:', err);
      return false;
    }
  },

  // Self-Destructing Public Tracking Link (No JWT needed)
  getPublicTracking: async (trackingToken) => {
    const { data } = await API.get(`/trips/track/${encodeURIComponent(trackingToken)}`, { timeout: 15000 });
    return data;
  },
};

export default tripApi;
