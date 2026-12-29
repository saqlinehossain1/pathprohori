/** Why a request failed: 'offline', 'unreachable' (no answer), 'server' (broken on our side) or 'refused'. */
export const getFailureKind = (error) => {
  if (!error?.response) return navigator.onLine === false ? 'offline' : 'unreachable';
  const { status } = error.response;
  // 404 here means the address of the server is wrong, which people cannot fix either.
  return status >= 500 || status === 404 ? 'server' : 'refused';
};

/** What to tell people when the request never got a proper answer. Undefined for 'refused'. */
export const CONNECTION_MESSAGES = {
  offline: 'You are offline. Turn on Wi-Fi or mobile data, then try again.',
  unreachable: 'Could not reach Path Prohori. Check your connection and try again.',
  server: 'Path Prohori is not working right now. The problem is on our side. Try again in a few minutes.',
};
