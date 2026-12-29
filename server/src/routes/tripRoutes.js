import express from 'express';
import { protect, protectFromHeaderOrBody } from '../middleware/authMiddleware.js';
import { sosLimit } from '../middleware/limits.js';
import {
  createTrip,
  getActiveTrip,
  sendHeartbeat,
  completeTrip,
  triggerPanic,
  cancelPanic,
  deactivateAlarm,
  getUserTripHistory,
  handleBatteryCriticalEmergency,
  addCoordinateBatch,
  respondToSafetyCheck,
  getPublicTrackingData,
  updateSafetyStatus,
} from '../controllers/tripController.js';
import {
  getEmergencyEvidence,
  updateEvidenceStatus,
  uploadEmergencyAudio,
  uploadEmergencyPhoto,
} from '../controllers/emergencyController.js';

const router = express.Router();

// Public Guardian Tracking Route (the link works while the ride goes on, no sign-in needed)
router.get('/track/:token', getPublicTrackingData);

router.post('/', protect, createTrip);
router.get('/active', protect, getActiveTrip);
router.get('/history', protect, getUserTripHistory);
router.patch('/:id/safety-status', protect, updateSafetyStatus);
router.post('/:id/heartbeat', protect, sendHeartbeat);
router.put('/:id/complete', protect, completeTrip);
router.post('/:id/trigger-panic', protect, sosLimit, triggerPanic);
router.put('/:id/cancel-panic', protect, cancelPanic);
router.post('/:id/deactivate-alarm', protect, deactivateAlarm);

// Route Deviation & Unexpected Stop Detection: commuter confirms "I'm Safe" in response
// to an automatic safety check before it escalates to guardians.
router.post('/:id/safety-check/respond', protect, respondToSafetyCheck);

// sendBeacon() cannot set an Authorization header, so this route accepts the JWT
// from the body instead (see protectFromHeaderOrBody).
router.post('/:id/battery-emergency', protectFromHeaderOrBody, handleBatteryCriticalEmergency);
router.post('/:id/coordinates/batch', protect, addCoordinateBatch);

// Evidence Locker Endpoints
router.post('/:id/evidence/photo', protect, uploadEmergencyPhoto);
router.post('/:id/evidence/audio', protect, uploadEmergencyAudio);
router.get('/:id/evidence', protect, getEmergencyEvidence);
router.put('/:id/evidence/status', protect, updateEvidenceStatus);

export default router;
