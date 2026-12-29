export const notFoundHandler = (req, res) => res.status(404).json({ message: 'Not found' });

/** Tells people what they can change, and nothing about the server itself. The details go to the server's own log. */
const describe = (error) => {
  if (error.type === 'entity.too.large') return [413, 'This is too large to send.'];
  if (error.type === 'entity.parse.failed') return [400, 'The request was not readable.'];
  if (error.name === 'ValidationError') return [400, Object.values(error.errors || {})[0]?.message || 'Check what you typed.'];
  if (error.name === 'CastError') return [400, 'Something in the request has the wrong form.'];
  return [500, 'Path Prohori is not working right now. Try again.'];
};

// Express knows an error handler by its four parameters.
// eslint-disable-next-line no-unused-vars
export const errorHandler = (error, req, res, next) => {
  const [status, message] = describe(error);
  if (status === 500) console.error(`[Error] ${req.method} ${req.path}:`, error);
  if (res.headersSent) return res.end();
  return res.status(status).json({ message });
};

export const protectiveHeaders = (req, res, next) => {
  res.removeHeader('X-Powered-By');
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Strict-Transport-Security': 'max-age=31536000',
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
    // Answers hold alarms and places. No phone or network between may keep them.
    'Cache-Control': 'no-store',
  });
  next();
};
