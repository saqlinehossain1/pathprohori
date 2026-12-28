const sameId = (a, b) => Boolean(a) && Boolean(b) && String(a) === String(b);

// EMERGENCY_RESOLVED goes to every client, so check whose emergency it was.
export const isResolvedAlert = (resolved, alert) => {
  if (!resolved || !alert) return false;
  const resolvedIds = [...(resolved.emergencyIds || []), resolved.emergencyId];
  const alertIds = [alert.emergencyId, alert._id, alert.id];
  return (
    resolvedIds.some((id) => alertIds.some((alertId) => sameId(id, alertId))) ||
    sameId(resolved.tripId, alert.tripId) ||
    sameId(resolved.userId, alert.commuterId)
  );
};

export const isResolvedTrip = (resolved, tripId) => sameId(resolved?.tripId, tripId);
