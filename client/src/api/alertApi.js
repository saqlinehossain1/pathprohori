import API from './axiosConfig';

const isSavedId = (id) => /^[a-f\d]{24}$/i.test(String(id));

/** Some warnings arrive live with a made-up id. The saved copy has the real one. */
const findSavedId = async ({ id, title, user }) => {
  if (isSavedId(id)) return id;
  const { data } = await API.get('/notifications', { params: { limit: 50 } });
  const saved = data.find((item) => item.title === title && String(item.senderId) === String(user?.id) && !item.resolvedAt);
  return saved?._id;
};

/** Saves that these warnings were read. Alarms are shared by everyone who got them, so they have no such mark. */
export const saveRead = async (alerts) => {
  const ids = alerts.filter(({ type, id }) => type === 'WARNING' && isSavedId(id)).map(({ id }) => String(id));
  if (ids.length) await API.patch('/notifications/read', { ids });
};

/** Ends an alarm for everyone who got it, or a warning on this person's list only. */
export const endAlert = async (raw) => {
  if (raw.type !== 'WARNING') return API.put(`/emergency/${raw.emergencyId || raw.id}/resolve`);
  const id = await findSavedId(raw);
  // Nothing saved is open any more, so there is nothing left to end.
  return id ? API.patch(`/notifications/${id}/resolve`) : null;
};
