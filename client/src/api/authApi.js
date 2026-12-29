import API from './axiosConfig';

export const authApi = {
  login: async (credentials) => {
    const { data } = await API.post('/auth/login', credentials);
    return data;
  },

  register: async (userData) => {
    const { data } = await API.post('/auth/register', userData);
    return data;
  },

  getCurrentUser: async () => {
    const { data } = await API.get('/auth/me');
    return data;
  },

  updateProfile: async (profileData) => {
    const { data } = await API.put('/auth/profile', profileData);
    return data;
  },

  searchUsers: async (query) => {
    const { data } = await API.get(`/auth/search-users?q=${encodeURIComponent(query)}`);
    return data;
  },

  /** Without newPassword only the other phones are signed out. This phone gets a new token. */
  changePassword: async (passwords) => {
    const { data } = await API.post('/auth/password', passwords);
    return data;
  },

  getPushKey: async () => {
    const { data } = await API.get('/auth/push-key');
    return data.key;
  },
  subscribePush: async (subscription) => {
    const { data } = await API.post('/auth/subscribe-push', { subscription });
    return data;
  },
  unsubscribePush: async (endpoint) => {
    const { data } = await API.post('/auth/unsubscribe-push', { endpoint });
    return data;
  },
};

export default authApi;
