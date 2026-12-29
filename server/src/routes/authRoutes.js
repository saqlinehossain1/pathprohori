import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { searchLimit, signInLimits, signUpLimit } from '../middleware/limits.js';
import {
  registerUser,
  loginUser,
  getProfile,
  updateProfile,
  searchUsers,
  subscribePush,
  unsubscribePush,
  changePassword,
  getPushKey,
  updateUserSafetyStatus,
} from '../controllers/authController.js';

const router = express.Router();

router.post('/register', signUpLimit, registerUser);
router.post('/login', signInLimits, loginUser);
router.get('/me', protect, getProfile);
router.get('/search-users', protect, searchLimit, searchUsers);
router.put('/profile', protect, updateProfile);
router.post('/password', protect, changePassword);
router.get('/push-key', protect, getPushKey);
router.post('/subscribe-push', protect, subscribePush);
router.post('/unsubscribe-push', protect, unsubscribePush);
router.post('/safety-status', protect, updateUserSafetyStatus);

export default router;
