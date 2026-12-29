// Several sites can be written in CLIENT_URL, with commas between them.
const originOf = (address) => {
  try {
    return new URL(address.trim()).origin;
  } catch {
    return null;
  }
};
const isLocal = (origin) => /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(origin);
// A phone on the same Wi-Fi, while the app is being built.
const isHomeNetwork = (origin) => /^http:\/\/(192\.168|10|172\.(1[6-9]|2\d|3[01]))\.[\d.]+(:\d+)?$/.test(origin);

const OUR_SITES = (process.env.CLIENT_URL || '').split(',').map(originOf).filter((origin) => origin && !isLocal(origin));
if (process.env.RENDER && !OUR_SITES.length) {
  console.error('[Settings] CLIENT_URL does not name the published site, so every website may call this server.');
}

/** Only our own site may call the server from a browser. A forgotten setting must not stop an alarm, so then all may. */
export const isAllowedOrigin = (origin) => {
  if (!origin || isLocal(origin) || OUR_SITES.includes(origin)) return true;
  if (!process.env.RENDER) return isHomeNetwork(origin);
  return !OUR_SITES.length;
};

export const corsOptions = {
  origin: (origin, done) => done(null, isAllowedOrigin(origin)),
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  maxAge: 600,
};
