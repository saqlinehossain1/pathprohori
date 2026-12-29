import React, { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { getEmergencyEvidence } from '../../services/evidenceLockerService';
import Button from '../common/Button';

const RENEW_AFTER_MS = 60 * 1000;

/** Photos and sound that the phone recorded during an alarm. */
export const EvidenceLockerViewer = ({ emergencyId, initialEvidence = null, isLive = false, onEvidenceUpdated = null }) => {
  const [evidence, setEvidence] = useState(initialEvidence);
  const [loading, setLoading] = useState(!initialEvidence && Boolean(emergencyId));
  const [hasFailed, setHasFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const askedAt = useRef(0);

  // The links end after an hour. Ask for new ones, but not again and again when a file itself is broken.
  const renewLinks = () => {
    if (Date.now() - askedAt.current > RENEW_AFTER_MS) setAttempt((count) => count + 1);
  };

  useEffect(() => {
    if (!emergencyId) return undefined;
    let isMounted = true;
    askedAt.current = Date.now();
    setLoading(true);
    setHasFailed(false);
    getEmergencyEvidence(emergencyId)
      .then((data) => {
        if (!isMounted || !data?.evidence) return;
        setEvidence(data.evidence);
        onEvidenceUpdated?.(data.evidence);
      })
      .catch((error) => {
        console.warn('[EvidenceLockerViewer] Error loading evidence:', error);
        if (isMounted) setHasFailed(true);
      })
      .finally(() => isMounted && setLoading(false));
    return () => {
      isMounted = false;
    };
  }, [emergencyId, attempt]);

  // New photos and clips arrive over the live connection.
  useEffect(() => {
    if (initialEvidence) setEvidence(initialEvidence);
  }, [initialEvidence]);

  const photos = evidence?.photos || [];
  const clips = evidence?.audioClips || [];
  const isEmpty = !photos.length && !clips.length;

  if (isEmpty && loading) {
    return (
      <p role="status" className="flex items-center justify-center gap-2 py-6 text-muted">
        <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
        Loading photos and sound
      </p>
    );
  }
  if (isEmpty && hasFailed) {
    return (
      <div className="py-4 text-center">
        <p className="mb-3 text-muted">Could not load photos and sound.</p>
        <Button variant="secondary" size="sm" onClick={() => setAttempt((count) => count + 1)}>
          Try again
        </Button>
      </div>
    );
  }
  if (isEmpty) {
    return <p className="py-6 text-center text-muted">{isLive ? 'Nothing recorded yet. New photos and sound show up here.' : 'No photos or sound were recorded.'}</p>;
  }

  return (
    <div className="space-y-5">
      {photos.length > 0 && (
        <section>
          <h3 className="mb-2 font-bold">Photos</h3>
          <div className="grid grid-cols-2 gap-2">
            {photos.map((photo, index) => (
              <a key={photo.public_id || index} href={photo.url} target="_blank" rel="noopener noreferrer" aria-label={`Open photo ${index + 1}`}>
                <img src={photo.url} alt="" loading="lazy" onError={renewLinks} className="aspect-[4/3] w-full rounded-control bg-tint object-cover outline outline-1 -outline-offset-1 outline-black/10" />
              </a>
            ))}
          </div>
        </section>
      )}
      {clips.length > 0 && (
        <section>
          <h3 className="mb-2 font-bold">Sound</h3>
          <div className="space-y-2">
            {clips.map((clip, index) => (
              <audio key={clip.public_id || index} controls preload="none" src={clip.url} onError={renewLinks} aria-label={`Sound clip ${index + 1}`} className="w-full" />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default EvidenceLockerViewer;
