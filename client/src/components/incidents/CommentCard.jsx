import React, { useState } from 'react';
import { Pencil, Reply, ThumbsDown, ThumbsUp, Trash2 } from 'lucide-react';
import { idOf } from '../../hooks/useIncidents';
import { ago } from '../../utils/ago';
import { cn } from '../../utils/cn';
import { Face } from '../home/HomeParts';

const PRESS = 'cursor-pointer transition-transform duration-quick ease-settle active:scale-[0.96]';
const ROLES = { guardian: 'Guardian', operator: 'Operator', admin: 'Admin' };
const REPLIES_AT_ONCE = 3;

/** The name now, or the one saved with the comment when the account is gone. */
export const getAuthor = (item) => ({
  id: idOf(item.author),
  name: item.author?.name || item.authorName || 'Someone',
  photo: item.author?.avatarUrl || item.authorAvatar || '',
  role: ROLES[item.author?.role],
});

const IconButton = ({ icon: Icon, label, onClick }) => (
  <button type="button" aria-label={label} onClick={onClick} className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-full text-muted', PRESS)}>
    <Icon className="h-5 w-5" aria-hidden="true" />
  </button>
);

/** What a comment and a reply share: who, when, the text, and changing one's own. */
const Said = ({ item, kind, userId, reporterId, canManageAll, now, onEdit, onDelete, children }) => {
  const { id, name, photo, role } = getAuthor(item);
  const isMine = Boolean(userId) && id === userId;
  const tag = [id && id === reporterId && 'Reported this', role].filter(Boolean).join(' · ');
  return (
    <div id={`said-${item._id}`} className="flex scroll-m-4 gap-3">
      <Face name={name} photo={photo} className={kind === 'reply' ? 'h-8 w-8 text-small' : ''} />
      <div className="min-w-0 flex-1">
        <div className="flex items-start">
          <p className="min-w-0 flex-1 leading-snug">
            <b className="break-words">{isMine ? 'You' : name}</b>
            <span className="block text-small text-muted">
              {tag && `${tag} · `}
              <span className="whitespace-nowrap">{ago(item.createdAt, now)}</span>
              {item.isEdited && ' · edited'}
            </span>
          </p>
          {(isMine || canManageAll) && (
            <span className="-my-1 -mr-2 flex">
              <IconButton icon={Pencil} label={`Edit ${isMine ? 'your' : `${name}'s`} ${kind}`} onClick={onEdit} />
              <IconButton icon={Trash2} label={`Delete ${isMine ? 'your' : `${name}'s`} ${kind}`} onClick={onDelete} />
            </span>
          )}
        </div>
        <p className="mt-1 whitespace-pre-line text-pretty break-words">{item.text}</p>
        {children}
      </div>
    </div>
  );
};

/** One comment with its replies. */
export const CommentCard = ({ comment, onVote, onReply, onEdit, onDelete, ...shared }) => {
  const [isPhotoBroken, setIsPhotoBroken] = useState(false);
  const [isAllShown, setIsAllShown] = useState(false);
  const { likes = [], dislikes = [], replies = [], imageUrl } = comment;
  const { userId } = shared;
  // The newest replies stay in view, so a reply just sent is always seen.
  const shown = isAllShown || replies.length <= REPLIES_AT_ONCE ? replies : replies.slice(1 - REPLIES_AT_ONCE);

  return (
    <li className="rounded-sheet bg-surface p-4 pb-2 shadow-raise">
      <Said item={comment} kind="comment" onEdit={() => onEdit(comment)} onDelete={() => onDelete(comment)} {...shared}>
        {imageUrl && !isPhotoBroken && (
          <a href={imageUrl} target="_blank" rel="noreferrer" aria-label="Open the photo" className="mt-2 block">
            <img src={imageUrl} alt="" loading="lazy" onError={() => setIsPhotoBroken(true)} className="h-44 w-full rounded-control bg-tint object-cover" />
          </a>
        )}
      </Said>
      <div className="mt-1 flex items-center gap-1">
        {[['like', 'Helpful', likes, ThumbsUp], ['dislike', 'Not helpful', dislikes, ThumbsDown]].map(([type, label, voters, Icon]) => {
          const isOn = voters.some((voter) => idOf(voter) === userId);
          return (
            <button
              key={type}
              type="button"
              aria-pressed={isOn}
              aria-label={`${label}, ${voters.length}`}
              onClick={() => onVote(comment._id, type)}
              className={cn('flex min-h-touch min-w-[56px] items-center justify-center gap-1.5 rounded-full px-3 text-small font-bold tabular-nums', PRESS, isOn ? 'bg-primary text-primary-on' : 'text-muted')}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              {voters.length}
            </button>
          );
        })}
        <button type="button" onClick={() => onReply(comment)} className={cn('ml-auto flex min-h-touch items-center gap-1.5 rounded-full px-3 font-bold text-primary', PRESS)}>
          <Reply className="h-5 w-5" aria-hidden="true" />
          Reply
        </button>
      </div>
      {replies.length > 0 && (
        <div className="mb-2 space-y-4 border-t border-line pl-3 pt-3">
          {shown.length < replies.length && (
            <button type="button" onClick={() => setIsAllShown(true)} className={cn('-my-1 flex min-h-touch items-center font-bold text-primary', PRESS)}>
              Show all {replies.length} replies
            </button>
          )}
          {shown.map((reply) => (
            <Said key={reply._id} item={reply} kind="reply" onEdit={() => onEdit(comment, reply)} onDelete={() => onDelete(comment, reply)} {...shared} />
          ))}
        </div>
      )}
    </li>
  );
};

export default CommentCard;
