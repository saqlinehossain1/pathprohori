import cloudinary, { deleteCloudinaryImage } from '../config/cloudinary.js';
import { isOwnPicture, pictureFolder } from '../services/pictureService.js';

const PICTURE = /^data:image\/(jpe?g|png|webp|gif|heic|heif|avif);base64,[A-Za-z0-9+/=\s]+$/i;
// About 10 MB, more than a phone's photo. Written as text it is a third longer.
const MAX_TEXT_LENGTH = Math.ceil((10 * 1024 * 1024 * 4) / 3) + 100;
const LONGEST_SIDE = 1600;

// @desc    Upload one picture
// @route   POST /api/upload
export const uploadImage = async (req, res) => {
  const image = req.body?.image;
  if (typeof image !== 'string' || !image.startsWith('data:')) return res.status(400).json({ message: 'Choose a photo first.' });
  if (image.length > MAX_TEXT_LENGTH) return res.status(413).json({ message: 'This photo is too large. Choose one under 10 MB.' });
  if (!PICTURE.test(image)) return res.status(400).json({ message: 'This file is not a photo.' });

  try {
    // Saved as a new, smaller JPG: this also takes out the place that phones write into a photo.
    const saved = await cloudinary.uploader.upload(image, {
      folder: pictureFolder(req.user._id),
      resource_type: 'image',
      format: 'jpg',
      transformation: { width: LONGEST_SIDE, height: LONGEST_SIDE, crop: 'limit', quality: 'auto' },
    });
    return res.status(200).json({ url: saved.secure_url, public_id: saved.public_id });
  } catch (error) {
    console.error('[Upload] The photo was not saved:', error.message);
    return res.status(502).json({ message: 'The photo was not saved. Try again.' });
  }
};

// @desc    Delete a picture that this person uploaded
// @route   POST /api/upload/delete
export const deleteImage = async (req, res) => {
  const url = req.body?.url;
  if (!isOwnPicture(req.user._id, url)) return res.status(403).json({ message: 'You can only delete your own photo.' });
  await deleteCloudinaryImage(url);
  return res.status(200).json({ message: 'Photo deleted' });
};
