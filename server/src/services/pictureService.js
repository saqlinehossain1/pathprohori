import crypto from 'crypto';

const ROOT = 'pathprohori';
// Each person has a folder of their own. Its name cannot be worked out from the account's id.
const folderKey = (userId) => crypto.createHmac('sha256', process.env.JWT_SECRET).update(`pictures:${userId}`).digest('hex').slice(0, 20);

export const pictureFolder = (userId) => `${ROOT}/${folderKey(userId)}`;

/** True for a picture that this person sent to our own store. */
export const isOwnPicture = (userId, url) => {
  if (typeof url !== 'string') return false;
  const [, path] = url.match(new RegExp(`^https://res\\.cloudinary\\.com/${process.env.CLOUD_NAME}/image/upload/(?:v\\d+/)?([^?#]+)$`)) || [];
  return Boolean(path?.startsWith(`${pictureFolder(userId)}/`));
};

/**
 * The picture to save. Deleting a report also deletes its picture, so nobody may attach another person's.
 * `current` is what is saved now and may stay.
 */
export const ownPicture = (userId, url, current = '') => (url && (url === current || isOwnPicture(userId, url)) ? url : '');
