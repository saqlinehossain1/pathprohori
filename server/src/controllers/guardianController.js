import { answer, answerLink, askByLink, askPerson, listFor, readLink, removeRequest, stopWatching } from '../services/guardianRequestService.js';

const textOf = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

/** Runs the work and answers with what it returns. A refusal from the service goes back as it is. */
const reply = (work) => async (req, res, next) => {
  try {
    res.json(await work(req));
  } catch (error) {
    if (error.refusal) return res.status(error.refusal.status).json(error.refusal.body);
    next(error);
  }
};
const thenList = (work) =>
  reply(async (req) => {
    const made = await work(req);
    return { ...(await listFor(req.user)), ...made };
  });

// @desc    Whom I asked, who asked me, and whose alarm I get
// @route   GET /api/guardians
export const getGuardianRequests = reply((req) => listFor(req.user));

// @desc    Ask someone: { userId } with an account, or { name, phone } to get a link for them
// @route   POST /api/guardians/requests
export const sendGuardianRequest = thenList(async ({ user, body }) => {
  const relationship = textOf(body.relationship, 40) || 'Guardian';
  if (body.userId) return void (await askPerson(user._id, textOf(body.userId, 40), relationship));
  return { linkId: await askByLink(user._id, { name: textOf(body.name, 80), phone: textOf(body.phone, 20), relationship }) };
});

// @desc    Say yes or no: { accept }
// @route   POST /api/guardians/requests/:id/answer
export const answerGuardianRequest = thenList(({ user, params, body }) => answer(user, params.id, body.accept === true));

// @desc    Take a request back, or put away a no
// @route   DELETE /api/guardians/requests/:id
export const removeGuardianRequest = thenList(({ user, params }) => removeRequest(user._id, params.id));

// @desc    Stop being someone's guardian
// @route   DELETE /api/guardians/watching/:id
export const stopBeingGuardian = thenList(({ user, params }) => stopWatching(user, params.id));

// @desc    The page behind a link, for someone without an account
// @route   GET and POST /api/guardians/link/:token
export const getGuardianLink = reply(({ params }) => readLink(params.token));
export const answerGuardianLink = reply(({ params, body }) => answerLink(params.token, body.accept === true));
