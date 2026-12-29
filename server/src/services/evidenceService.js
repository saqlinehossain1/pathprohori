import cloudinary from '../config/cloudinary.js';

// Photos and sound of an alarm. They are stored locked: the only way to see one is a signed link
// that is made for a person who may see it, and that ends.

const LINK_LIFETIME_SECONDS = 60 * 60;

const PHOTO = { folder: 'pathprohori_evidence/photos', resource_type: 'image' };
const SOUND = { folder: 'pathprohori_evidence/audio', resource_type: 'video' };

const upload = async (data, kind) => {
  const { public_id, format, bytes } = await cloudinary.uploader.upload(data, { ...kind, type: 'authenticated' });
  return { public_id, format, delivery: 'authenticated', capturedAt: new Date(), sizeBytes: bytes || 0 };
};

export const uploadPhoto = (data) => upload(data, PHOTO);
export const uploadSound = (data) => upload(data, SOUND);

const formatOf = ({ format, url }) => format || url?.match(/\.(\w+)$/)?.[1];

const signedLink = (file, { resource_type }) =>
  cloudinary.utils.private_download_url(file.public_id, formatOf(file), {
    resource_type,
    type: file.delivery || 'upload',
    expires_at: Math.floor(Date.now() / 1000) + LINK_LIFETIME_SECONDS,
  });

/** The evidence as a guardian, operator or admin may get it. Never send the stored one. */
export const toWatcherEvidence = (evidence) => ({
  captureStatus: evidence?.captureStatus || 'PENDING',
  totalSizeBytes: evidence?.totalSizeBytes || 0,
  photos: (evidence?.photos || []).map((photo) => ({
    url: signedLink(photo, PHOTO),
    capturedAt: photo.capturedAt,
    sequenceIndex: photo.sequenceIndex,
  })),
  audioClips: (evidence?.audioClips || []).map((clip) => ({
    url: signedLink(clip, SOUND),
    capturedAt: clip.capturedAt,
    durationSec: clip.durationSec,
  })),
});

const removeFile = async (file, { resource_type }) => {
  if (!file?.public_id) return;
  try {
    await cloudinary.uploader.destroy(file.public_id, { resource_type, type: file.delivery || 'upload', invalidate: true });
  } catch (error) {
    console.error('[Evidence] A file was not deleted:', error.message);
  }
};

export const deleteEvidenceFiles = async (evidence) => {
  for (const photo of evidence?.photos || []) await removeFile(photo, PHOTO);
  for (const clip of evidence?.audioClips || []) await removeFile(clip, SOUND);
};
