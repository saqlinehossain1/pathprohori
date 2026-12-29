import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { guardianLinkLimit, guardianRequestLimit } from '../middleware/limits.js';
import {
  answerGuardianLink,
  answerGuardianRequest,
  getGuardianLink,
  getGuardianRequests,
  removeGuardianRequest,
  sendGuardianRequest,
  stopBeingGuardian,
} from '../controllers/guardianController.js';

const router = express.Router();

// Without an account: only the secret in the link opens these.
router.get('/link/:token', guardianLinkLimit, getGuardianLink);
router.post('/link/:token', guardianLinkLimit, answerGuardianLink);

router.get('/', protect, getGuardianRequests);
router.post('/requests', protect, guardianRequestLimit, sendGuardianRequest);
router.post('/requests/:id/answer', protect, answerGuardianRequest);
router.delete('/requests/:id', protect, removeGuardianRequest);
router.delete('/watching/:id', protect, stopBeingGuardian);

export default router;
