import React, { useEffect } from 'react';
import { Copy, Share2 } from 'lucide-react';
import { useToast } from '../../context/FeedbackContext';
import { useGuardians } from '../../context/GuardianContext';
import { cn } from '../../utils/cn';
import Button from '../common/Button';
import Skeleton from '../common/Skeleton';
import { Face } from '../home/HomeParts';
import { CARD, PRESS, Problem } from './formParts';

export const REQUEST_WORDS = { waiting: 'Waiting', refused: 'Said no', stopped: 'Stopped' };
const linkOf = (id) => `${window.location.origin}/guardian/${id}`;

/** The commuter sends the link, in whatever app they talk to this person. */
const LinkButtons = ({ name, id }) => {
  const toast = useToast();
  const link = linkOf(id);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      toast('Link copied');
    } catch {
      toast('Could not copy. Hold the link to copy it.', 'error');
    }
  };
  const share = async () => {
    try {
      await navigator.share({ text: 'আমি চাই আপনি আমার guardian হন। এই link খুলে হ্যাঁ বলুন।\nI want you as my guardian. Open this link and say yes.', url: link });
    } catch (error) {
      if (error.name !== 'AbortError') copy();
    }
  };
  return (
    <div className="space-y-3">
      {navigator.share && (
        <Button className="w-full" onClick={share}>
          <Share2 className="h-5 w-5" aria-hidden="true" />
          Send the link
        </Button>
      )}
      <Button variant={navigator.share ? 'secondary' : 'primary'} className="w-full" onClick={copy}>
        <Copy className="h-5 w-5" aria-hidden="true" />
        Copy the link
      </Button>
      <p className="select-all break-all rounded-control bg-tint p-3 text-small">{link}</p>
      <p className="text-pretty text-small text-muted">Send it only to {name}. Whoever opens it can answer.</p>
    </div>
  );
};

const describe = ({ status, isLink, name }) => {
  if (status === 'refused') return `${name} said no and does not get your alarm. Ask someone else.`;
  if (status === 'stopped') return `${name} does not want your alarm any more. Ask someone else.`;
  return isLink ? `${name} gets your alarm after opening your link and saying yes.` : `${name} got your request and gets your alarm only after saying yes.`;
};

/** One request that is not a yes. */
export const GuardianRequest = ({ panel, id, save, isSaving, problem }) => {
  const { sent, remove, isLoaded } = useGuardians();
  const request = sent.find((one) => one._id === id);
  // Also when the yes comes in while this is open.
  const isGone = isLoaded && !request;
  useEffect(() => {
    if (isGone) panel.close();
  }, [isGone]);
  if (!request) return isGone ? null : <Skeleton className="h-52 rounded-sheet" />;
  const { name, avatarUrl, status, isLink, phone } = request;
  const isWaiting = status === 'waiting';
  return (
    <>
      <div className={cn(CARD, 'p-5')}>
        <div className="flex items-center gap-4 pb-4">
          <Face name={name} photo={avatarUrl} className="h-16 w-16 text-title" />
          <div className="min-w-0">
            <h3 className="line-clamp-2 break-words text-lead font-bold">{name}</h3>
            <p className="text-small font-semibold text-muted">{[REQUEST_WORDS[status], phone].filter(Boolean).join(', ')}</p>
          </div>
        </div>
        <p className="text-pretty pb-4">{describe(request)}</p>
        <Problem>{problem}</Problem>
        {isWaiting && isLink && <LinkButtons name={name} id={id} />}
        {!isWaiting && (
          <Button className="w-full" onClick={() => panel.swap('add')}>
            Ask someone else
          </Button>
        )}
      </div>
      <button type="button" disabled={isSaving} onClick={() => save(() => remove(id), isWaiting ? 'Request taken back' : 'Removed from the list')} className={cn('mx-auto mt-4 flex min-h-touch items-center px-4 font-bold text-danger', PRESS)}>
        {isWaiting ? 'Take back the request' : 'Remove from the list'}
      </button>
    </>
  );
};

export default GuardianRequest;
