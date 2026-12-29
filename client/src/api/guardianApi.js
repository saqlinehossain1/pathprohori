import API from './axiosConfig';

// Every answer about one's own requests is the whole new list: { sent, received, watching }.
const get = (request) => request.then(({ data }) => data);

export const guardianApi = {
  list: () => get(API.get('/guardians')),
  /** { userId, relationship } or, for someone without an account, { name, phone, relationship }: the answer then also has linkId. */
  ask: (person) => get(API.post('/guardians/requests', person)),
  answer: (id, accept) => get(API.post(`/guardians/requests/${id}/answer`, { accept })),
  remove: (id) => get(API.delete(`/guardians/requests/${id}`)),
  stopWatching: (userId) => get(API.delete(`/guardians/watching/${userId}`)),

  readLink: (token) => get(API.get(`/guardians/link/${encodeURIComponent(token)}`)),
  answerLink: (token, accept) => get(API.post(`/guardians/link/${encodeURIComponent(token)}`, { accept })),
};

export default guardianApi;
