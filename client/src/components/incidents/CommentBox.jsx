import React, { useEffect, useRef, useState } from 'react';
import { Loader2, SendHorizontal, X } from 'lucide-react';
import { cn } from '../../utils/cn';
import { CONNECTION_MESSAGES, getFailureKind } from '../../utils/requestError';
import { fieldClass } from '../common/Input';
import PhotoField from '../common/PhotoField';
import { getAuthor } from './CommentCard';

const PRESS = 'cursor-pointer transition-transform duration-quick ease-settle active:scale-[0.96]';
const TALLEST = 132; // about five lines, then the field scrolls

const describe = ({ comment, reply, isEdit } = {}, userId) => {
  if (isEdit) return { title: reply ? 'Editing a reply' : 'Editing a comment', label: reply ? 'Reply' : 'Comment', button: 'Save' };
  if (comment) return { title: `Replying to ${getAuthor(comment).id === userId ? 'your comment' : getAuthor(comment).name}`, label: 'Write a reply', button: 'Send reply' };
  return { label: 'Write a comment', button: 'Send comment' };
};

/**
 * The one place to write: a new comment, a reply, or a change to either.
 * target: null for a new comment, { comment } to reply, { comment, reply?, isEdit: true } to change one.
 * Each keeps its own draft, so an unfinished comment is still there after a reply.
 */
export const CommentBox = ({ target, userId, onSend, onCancel }) => {
  const [drafts, setDrafts] = useState({});
  const [isPhotoBusy, setIsPhotoBusy] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState('');
  const isBusy = useRef(false); // stops a second tap before the button is off
  const field = useRef(null);

  const key = target ? `${target.isEdit ? 'edit' : 'reply'} ${target.reply?._id || target.comment._id}` : 'new';
  const old = target?.isEdit ? target.reply || target.comment : null;
  const { text, imageUrl } = drafts[key] || { text: old?.text || '', imageUrl: old?.imageUrl || '' };
  const change = (part) => setDrafts((all) => ({ ...all, [key]: { ...(all[key] || { text, imageUrl }), ...part } }));
  const { title, label, button } = describe(target || undefined, userId);
  const hasPhoto = !target || (target.isEdit && !target.reply); // the server keeps no photo with a reply
  const isReady = Boolean(text.trim()) && !isPhotoBusy;

  useEffect(() => {
    setError('');
    setIsPhotoBusy(false);
    if (target) field.current.focus();
  }, [key]);

  useEffect(() => {
    field.current.style.height = 'auto';
    field.current.style.height = `${Math.min(field.current.scrollHeight + 2, TALLEST)}px`;
  }, [text, key]);

  const drop = () => setDrafts(({ [key]: done, ...rest }) => rest);

  const send = async (event) => {
    event.preventDefault();
    if (!isReady || isBusy.current) return;
    isBusy.current = true;
    setIsSending(true);
    setError('');
    try {
      await onSend({ text: text.trim(), ...(hasPhoto && { imageUrl }) });
      drop();
    } catch (problem) {
      console.error('Comment was not saved:', problem);
      const reason = CONNECTION_MESSAGES[problem.isGone ? '' : getFailureKind(problem)] || (problem.isGone ? 'It was removed by someone.' : 'Try again.');
      setError(`Not ${target?.isEdit ? 'saved' : 'sent'}. ${reason}`);
    } finally {
      isBusy.current = false;
      setIsSending(false);
    }
  };

  return (
    <form onSubmit={send} className="rounded-sheet bg-surface p-2 shadow-float">
      {title && (
        <div className="flex items-center pl-2">
          <p className="min-w-0 flex-1 truncate text-small font-bold">{title}</p>
          <button
            type="button"
            aria-label="Cancel"
            disabled={isSending}
            onClick={() => {
              drop();
              onCancel();
            }}
            className={cn('grid h-11 w-11 place-items-center rounded-full', PRESS)}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      )}
      {error && <p role="alert" className="px-2 pb-2 text-small font-medium text-danger">{error}</p>}
      <div className="flex flex-wrap items-end gap-1">
        {hasPhoto && <PhotoField key={key} isSmall url={imageUrl} onChange={(url) => change({ imageUrl: url })} onBusy={setIsPhotoBusy} label="Add a photo" alt="Your photo" withoutIt="send without it" />}
        <textarea
          ref={field}
          rows={1}
          value={text}
          readOnly={isSending}
          onChange={(event) => change({ text: event.target.value })}
          aria-label={label}
          placeholder={label}
          className={cn(fieldClass, 'min-w-0 flex-1 resize-none !min-h-[48px] !py-[11px]')}
        />
        <button
          type="submit"
          aria-label={isSending ? 'Sending' : button}
          disabled={!isReady || isSending}
          className={cn('ml-1 grid h-12 w-12 shrink-0 place-items-center rounded-full bg-primary text-primary-on disabled:cursor-default disabled:bg-tint disabled:text-muted disabled:active:scale-100', PRESS)}
        >
          {isSending ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <SendHorizontal className="h-5 w-5" aria-hidden="true" />}
        </button>
      </div>
    </form>
  );
};

export default CommentBox;
