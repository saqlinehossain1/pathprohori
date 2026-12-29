import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { assistantLimit } from '../middleware/limits.js';
import { chatWithAssistant } from '../controllers/chatController.js';

const router = express.Router();

router.post('/', protect, assistantLimit, chatWithAssistant);

export default router;
