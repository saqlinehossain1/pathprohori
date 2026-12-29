import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { uploadLimit } from '../middleware/limits.js';
import { uploadImage, deleteImage } from '../controllers/uploadController.js';

const router = express.Router();

router.post('/', protect, uploadLimit, uploadImage);
router.post('/delete', protect, uploadLimit, deleteImage);

export default router;
