import { v2 as cloudinary } from 'cloudinary';
import './env.js';

const { CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;

// Without these only photos and sound fail. An alarm must still go out, so the server starts anyway.
if (!CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
  console.error('[Settings] CLOUD_NAME, CLOUDINARY_API_KEY or CLOUDINARY_API_SECRET is missing. Photos and sound will not be saved.');
}

cloudinary.config({
  cloud_name: CLOUD_NAME,
  api_key: CLOUDINARY_API_KEY,
  api_secret: CLOUDINARY_API_SECRET,
});

export const deleteCloudinaryImage = async (url) => {
  if (!url || typeof url !== 'string' || !url.includes('cloudinary.com')) return;
  try {
    // Extract public_id from Cloudinary URL:
    // e.g. "https://res.cloudinary.com/<cloud name>/image/upload/v1723654321/pathprohori_incidents/xyz123.jpg"
    // A sound is ".../video/upload/...": it is only deleted when its kind is named.
    const resource_type = url.match(/\/(image|video|raw)\/upload\//)?.[1] || 'image';
    const parts = url.split('/upload/');
    if (parts.length < 2) return;
    const pathAfterUpload = parts[1];
    const pathWithoutVersion = pathAfterUpload.replace(/^v\d+\//, '');
    const publicId = pathWithoutVersion.substring(0, pathWithoutVersion.lastIndexOf('.'));

    if (publicId) {
      const res = await cloudinary.uploader.destroy(publicId, { resource_type, invalidate: true });
      console.log(`[Cloudinary Destroy] Asset '${publicId}' deleted:`, res);
    }
  } catch (err) {
    console.error('[Cloudinary Destroy Error]', err.message);
  }
};

export default cloudinary;
