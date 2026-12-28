const readPosition = (options) =>
  new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          locationAt: new Date(pos.timestamp || Date.now()).toISOString(),
        }),
      () => resolve(null),
      options
    );
  });

/**
 * Best real position for an SOS: a fresh fix if one arrives within 5 seconds, otherwise the
 * last one this phone remembers (locationAt tells the server how old it is). Returns {} when
 * there is none. Never substitute a default place here: guardians would go to it.
 */
export const getSosCoords = async () => {
  if (typeof navigator === 'undefined' || !navigator.geolocation) return {};
  const remembered = readPosition({ enableHighAccuracy: false, timeout: 5000, maximumAge: Infinity });
  const fresh = await readPosition({ enableHighAccuracy: true, timeout: 5000, maximumAge: 10000 });
  return fresh || (await remembered) || {};
};
