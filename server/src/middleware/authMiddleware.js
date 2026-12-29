import { findSignedIn } from '../services/signInService.js';

const fromHeader = (req) => (/^Bearer (.+)$/.exec(req.headers.authorization || '') || [])[1];

const protectWith = (getToken) => async (req, res, next) => {
  try {
    const token = getToken(req);
    req.user = typeof token === 'string' ? await findSignedIn(token) : null;
  } catch (error) {
    console.error('[Sign-in] Could not check a token:', error.message);
    return res.status(503).json({ message: 'Path Prohori is not working right now. Try again.' });
  }
  if (!req.user) return res.status(401).json({ code: 'SIGNED_OUT', message: 'Sign in again.' });
  return next();
};

export const protect = protectWith(fromHeader);

// navigator.sendBeacon() sends the low battery alarm while the page closes, and cannot set a header.
// Only that route also takes the token from the body.
export const protectFromHeaderOrBody = protectWith((req) => fromHeader(req) || req.body?.token);

export const authorize = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({ message: 'Your account cannot do this.' });
