const sameId = (a, b) => Boolean(a) && Boolean(b) && String(a) === String(b);

// One person can have two alarms running, so only the alarm that ended may close. An alarm without an
// id of its own is known by its ride or its person.
export const isResolvedAlert = (resolved, alert) => {
  if (!resolved || !alert) return false;
  const resolvedIds = [...(resolved.emergencyIds || []), resolved.emergencyId];
  const alertIds = [alert.emergencyId, alert._id, alert.id];
  if (alertIds.some(Boolean)) return resolvedIds.some((id) => alertIds.some((alertId) => sameId(id, alertId)));
  return sameId(resolved.tripId, alert.tripId) || sameId(resolved.userId, alert.commuterId);
};

export const isResolvedTrip = (resolved, tripId) => sameId(resolved?.tripId, tripId);
