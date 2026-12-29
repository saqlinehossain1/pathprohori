import React, { useEffect, useId, useRef, useState } from 'react';
import { Camera, Loader2, Trash2 } from 'lucide-react';
import uploadApi from '../../api/uploadApi';
import { cn } from '../../utils/cn';

const PRESS = 'cursor-pointer transition-transform duration-quick ease-settle active:scale-[0.96]';

/**
 * Uploads at once, so sending the form itself is quick.
 * alt: what the picture shows. withoutIt: the way on when it fails, such as "send without it".
 * isSmall: only a camera button until there is a photo, for a row that wraps (flex-wrap).
 * onBusy tells the form that a photo is still on its way.
 */
export const PhotoField = ({ url, onChange, label, alt, withoutIt, onBusy, isSmall }) => {
  const id = useId();
  const [status, setStatus] = useState('idle'); // 'idle' | 'sending' | 'failed'
  // A photo that arrives after Cancel is not wanted any more.
  const turn = useRef(0);
  useEffect(() => onBusy?.(status === 'sending'), [status]);

  const add = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const mine = ++turn.current;
    setStatus('sending');
    try {
      const sent = await uploadApi.uploadImage(file);
      if (mine !== turn.current) return;
      setStatus('idle');
      onChange(sent);
    } catch (error) {
      if (mine !== turn.current) return;
      console.error('Photo failed:', error);
      setStatus('failed');
    }
  };

  const drop = () => {
    turn.current += 1;
    setStatus('idle');
    onChange('');
  };

  if (url || status === 'sending') {
    return (
      <div className={cn('flex min-h-[72px] items-center gap-3', isSmall && 'order-first w-full')}>
        {url ? (
          <img src={url} alt={alt} width="72" height="72" className="h-[72px] w-[72px] shrink-0 rounded-control object-cover" />
        ) : (
          <span className="grid h-[72px] w-[72px] shrink-0 place-items-center rounded-control bg-tint text-primary">
            <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
          </span>
        )}
        <p role="status" className="min-w-0 flex-1 font-semibold">{url ? 'Photo added' : 'Adding the photo'}</p>
        <button type="button" onClick={drop} aria-label={url ? 'Remove the photo' : 'Cancel the photo'} className={cn('grid h-12 w-12 place-items-center rounded-full bg-tint', PRESS)}>
          <Trash2 className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
    );
  }
  if (isSmall) {
    return (
      <>
        <input id={id} type="file" accept="image/*" onChange={add} aria-label={label} className="peer sr-only" />
        <label htmlFor={id} title={label} className={cn('grid h-12 w-12 shrink-0 place-items-center rounded-full text-primary peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-primary', PRESS)}>
          <Camera className="h-6 w-6" aria-hidden="true" />
        </label>
        {status === 'failed' && <p role="alert" className="order-first w-full px-2 text-small font-medium text-danger">The photo was not added. Try again, or {withoutIt}.</p>}
      </>
    );
  }
  return (
    <div>
      <input id={id} type="file" accept="image/*" onChange={add} className="peer sr-only" />
      <label htmlFor={id} className={cn('flex min-h-control w-full items-center justify-center gap-2 rounded-control border border-line bg-surface px-5 font-semibold shadow-raise peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary', PRESS)}>
        <Camera className="h-5 w-5" aria-hidden="true" />
        {label}
      </label>
      {status === 'failed' && <p role="alert" className="mt-1.5 text-small font-medium text-danger">The photo was not added. Try again, or {withoutIt}.</p>}
    </div>
  );
};

export default PhotoField;
