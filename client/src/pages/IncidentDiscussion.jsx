import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Map as MapIcon, MapPin, MessageCircle, Pencil, Trash2, Users } from 'lucide-react';
import Button from '../components/common/Button';
import EmptyState from '../components/common/EmptyState';
import ErrorBoundary from '../components/common/ErrorBoundary';
import ErrorState from '../components/common/ErrorState';
import Skeleton from '../components/common/Skeleton';
import { Face } from '../components/home/HomeParts';
import HomeMap from '../components/home/HomeMap';
import CommentBox from '../components/incidents/CommentBox';
import CommentCard from '../components/incidents/CommentCard';
import DangerForm from '../components/incidents/DangerForm';
import { dangerPin, DangerSign, LEVELS } from '../components/incidents/dangerKinds';
import { timeLeft, Tool, Votes } from '../components/incidents/DangerRow';
import { isResponder } from '../components/layout/navigation';
import { AuthContext } from '../context/AuthContext';
import { useConfirm, useToast } from '../context/FeedbackContext';
import { idOf } from '../hooks/useIncidents';
import { useIncidentThread } from '../hooks/useIncidentThread';
import { ago } from '../utils/ago';
import { cn } from '../utils/cn';
import { formatDistance } from '../utils/format';
import { CONNECTION_MESSAGES, getFailureKind } from '../utils/requestError';

const PRESS = 'cursor-pointer transition-transform duration-quick ease-settle active:scale-[0.96]';
const CARD = 'rounded-sheet bg-surface shadow-raise';
const FEED = '/live-danger-feed';
const COMMENTS_AT_ONCE = 20;

/** The report itself: what, where, and whether it is still there. */
const Report = ({ report, now, position, onVote, onEdit, onDelete }) => {
  const [isPhotoBroken, setIsPhotoBroken] = useState(false);
  const [isMapOpen, setIsMapOpen] = useState(false);
  const { title, level, metres, at, locationName, description, imageUrl, expiresAt, reportedBy } = report;
  const isOver = expiresAt && new Date(expiresAt) < now;
  const pins = useMemo(() => (at ? [{ id: 'danger', at, icon: dangerPin(level, true), name: `${LEVELS[level]}: ${title}`, onOpen: () => {} }] : []), [at?.[0], at?.[1], level, title]);

  const map = useRef(null);
  useEffect(() => {
    if (isMapOpen) map.current?.scrollIntoView({ block: 'nearest' });
  }, [isMapOpen]);
  const spots = useMemo(() => pins.map((pin) => pin.at), [pins]);

  return (
    <>
      <section className="surface-deep streets overflow-hidden rounded-sheet p-5 shadow-float">
        <div className="flex items-start gap-4">
          <DangerSign level={level} title={title} className="h-14 w-14 shrink-0" />
          <div className="min-w-0 flex-1">
            <h2 className="break-words text-title">{title}</h2>
            <p className="mt-1 text-deep-muted">
              <b className="text-deep-on">{LEVELS[level]}</b>
              {metres !== null && <> · <span className="whitespace-nowrap tabular-nums">{formatDistance(metres)}</span></>}
              {' · '}
              <span className="whitespace-nowrap tabular-nums">{ago(report.createdAt, now)}</span>
              {report.isEdited && ' · edited'}
            </p>
          </div>
        </div>
        <p className="mt-3 flex gap-2">
          <MapPin className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <span className="min-w-0 break-words">{locationName}</span>
        </p>
      </section>

      <div className={cn(CARD, 'mt-3 space-y-3 p-4')}>
        {description?.trim() && <p className="whitespace-pre-line text-pretty break-words">{description.trim()}</p>}
        {imageUrl && !isPhotoBroken && (
          <a href={imageUrl} target="_blank" rel="noreferrer" aria-label="Open the photo" className="block">
            <img src={imageUrl} alt="" onError={() => setIsPhotoBroken(true)} className="h-52 w-full rounded-control bg-tint object-cover" />
          </a>
        )}
        {reportedBy?.name && (
          <p className="flex items-center gap-2.5 text-small text-muted">
            <Face name={reportedBy.name} photo={reportedBy.avatarUrl} className="h-8 w-8 text-small" />
            <span className="min-w-0 break-words">Reported by {report.isMine ? 'you' : reportedBy.name}</span>
          </p>
        )}
        {report.isConfirmed && (
          <p className="flex items-center gap-1.5 text-small font-semibold text-primary">
            <Users className="h-[18px] w-[18px]" aria-hidden="true" />
            Confirmed by many people
          </p>
        )}
        {expiresAt && <p className="text-small text-muted">{isOver ? 'This report is old. It is no longer in the list.' : `Goes away in ${timeLeft(expiresAt, now)}`}</p>}
        <Votes danger={report} onVote={onVote} />
        <div className="flex flex-wrap gap-x-6">
          {at && <Tool icon={MapIcon} aria-expanded={isMapOpen} onClick={() => setIsMapOpen(!isMapOpen)}>{isMapOpen ? 'Hide the map' : 'See it on the map'}</Tool>}
          {onEdit && <Tool icon={Pencil} onClick={onEdit}>Edit report</Tool>}
          {onDelete && <Tool icon={Trash2} onClick={onDelete}>Delete report</Tool>}
        </div>
        {isMapOpen && at && (
          <div ref={map} className="h-60 scroll-m-4 overflow-hidden rounded-control">
            <HomeMap you={position} pins={pins} fitTo={spots} focus={spots[0]} />
          </div>
        )}
      </div>
    </>
  );
};

/** One danger report and what people say about it. The place to write stays at the bottom, beside SOS. */
const Discussion = () => {
  const { id } = useParams();
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const { hash, key: visit } = useLocation();
  const toast = useToast();
  const confirm = useConfirm();
  const thread = useIncidentThread(id);
  const { report, status, now, userId } = thread;
  const [target, setTarget] = useState(null); // what the box writes, see CommentBox
  const [isEditing, setIsEditing] = useState(false);
  const [limit, setLimit] = useState(COMMENTS_AT_ONCE);
  const [seen, setSeen] = useState(null); // the comment just sent, to bring into view
  const talk = useRef(null);
  const canManageAll = isResponder(user);
  const isReady = status === 'ready' && Boolean(report);

  // From "3 comments" straight to the comments.
  useEffect(() => {
    if (isReady && hash === '#comments') talk.current?.scrollIntoView({ block: 'start' });
  }, [isReady]);

  useEffect(() => {
    if (seen) document.getElementById(`said-${seen}`)?.scrollIntoView({ block: 'nearest' });
  }, [seen]);

  // What is being answered or changed stays in view above the box.
  useEffect(() => {
    const on = target?.reply || target?.comment;
    if (on) document.getElementById(`said-${on._id}`)?.scrollIntoView({ block: 'nearest' });
  }, [target]);

  const back = () => (visit === 'default' ? navigate(FEED, { replace: true }) : navigate(-1));

  // Someone else may have removed the comment or the whole report. Loading again shows which.
  const checkGone = (error) => {
    if (error.response?.status !== 404) return false;
    thread.load(true);
    return true;
  };
  const tellFailure = (error, what) => {
    console.error(what, error);
    if (checkGone(error)) toast('This was removed by someone.', 'error');
    else toast(`${what} ${CONNECTION_MESSAGES[getFailureKind(error)] || 'Try again.'}`, 'error');
  };

  const send = async (fields) => {
    const { comment, reply, isEdit } = target || {};
    try {
      if (reply) await thread.updateReply(comment._id, reply._id, fields.text);
      else if (isEdit) await thread.updateComment(comment._id, fields);
      else if (comment) {
        const saved = await thread.addReply(comment._id, fields.text);
        setSeen(saved.comments.find((item) => item._id === comment._id)?.replies.at(-1)?._id);
      } else {
        const saved = await thread.addComment(fields);
        setSeen(saved.comments[0]?._id);
      }
      setTarget(null);
    } catch (error) {
      if (checkGone(error)) error.isGone = true;
      throw error;
    }
  };

  const removeSaid = async (comment, reply) => {
    const what = reply ? 'reply' : 'comment';
    const message = !reply && comment.replies?.length ? 'Its replies will be deleted too. This cannot be undone.' : 'This cannot be undone.';
    if (!(await confirm({ title: `Delete this ${what}?`, message, confirmLabel: `Delete ${what}`, danger: true }))) return;
    try {
      await (reply ? thread.deleteReply(comment._id, reply._id) : thread.deleteComment(comment._id));
      if (target && (target.reply?._id === reply?._id || !reply) && target.comment._id === comment._id) setTarget(null);
      toast(`${reply ? 'Reply' : 'Comment'} deleted`);
    } catch (error) {
      tellFailure(error, `The ${what} was not deleted.`);
    }
  };

  const removeReport = async () => {
    if (!(await confirm({ title: 'Delete this report?', message: `“${report.title}” and its comments will be gone for everyone. This cannot be undone.`, confirmLabel: 'Delete report', danger: true }))) return;
    try {
      await thread.remove();
      toast('Report deleted');
      navigate(FEED, { replace: true });
    } catch (error) {
      tellFailure(error, 'The report was not deleted.');
    }
  };

  const comments = report?.comments || [];
  const canManage = report?.isMine || canManageAll;

  return (
    <div className="relative h-full">
      {/* inert: what the form covers cannot be reached by keyboard or screen reader. */}
      <div {...(isEditing ? { inert: '' } : {})} className="mx-auto flex h-full w-full max-w-xl flex-col">
        <div className="flex shrink-0 items-center gap-1 px-4">
          <button type="button" aria-label="Back" onClick={back} className={cn('-ml-2 grid h-12 w-12 shrink-0 place-items-center rounded-full', PRESS)}>
            <ArrowLeft className="h-6 w-6" aria-hidden="true" />
          </button>
          <h1 className="text-title">Danger report</h1>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-5 pt-1">
          {status === 'loading' && (
            <div role="status" className="space-y-3">
              <span className="sr-only">Loading the report</span>
              <Skeleton className="h-36 rounded-sheet" />
              <Skeleton className="h-48 rounded-sheet" />
              <Skeleton className="h-28 rounded-sheet" />
            </div>
          )}
          {status === 'failed' && <div className={CARD}><ErrorState title="Could not load this report" onRetry={() => thread.load()} /></div>}
          {status === 'gone' && (
            <div className={CARD}>
              <EmptyState icon={MessageCircle} title="This report is gone" message="It was deleted, or its time ran out." action={<Button variant="secondary" onClick={() => navigate(FEED, { replace: true })}>See other dangers</Button>} />
            </div>
          )}
          {isReady && (
            <>
              <Report
                report={report}
                now={now}
                position={thread.position}
                onVote={(type) => thread.vote(type).catch((error) => tellFailure(error, 'Your answer was not saved.'))}
                onEdit={canManage ? () => setIsEditing(true) : undefined}
                onDelete={canManage ? removeReport : undefined}
              />
              <h2 ref={talk} className="scroll-mt-2 pb-2 pt-6 text-title">
                Comments {comments.length > 0 && <span className="tabular-nums text-muted">{comments.length}</span>}
              </h2>
              {comments.length ? (
                <ul className="space-y-3">
                  {comments.slice(0, limit).map((comment) => (
                    <CommentCard
                      key={comment._id}
                      comment={comment}
                      userId={userId}
                      reporterId={idOf(report.reportedBy)}
                      canManageAll={canManageAll}
                      now={now}
                      onVote={(commentId, type) => thread.voteComment(commentId, type).catch((error) => tellFailure(error, 'Your answer was not saved.'))}
                      onReply={(to) => setTarget({ comment: to })}
                      onEdit={(on, reply) => setTarget({ comment: on, reply, isEdit: true })}
                      onDelete={removeSaid}
                    />
                  ))}
                </ul>
              ) : (
                <div className={CARD}><EmptyState icon={MessageCircle} title="No comments yet" message="Have you been there? Tell others what you saw." /></div>
              )}
              {comments.length > limit && (
                <Button variant="secondary" className="mt-3 w-full" onClick={() => setLimit(limit + COMMENTS_AT_ONCE)}>
                  Show {Math.min(COMMENTS_AT_ONCE, comments.length - limit)} more
                </Button>
              )}
            </>
          )}
        </div>
        {isReady && (
          <div data-foot className="relative z-20 shrink-0 px-4 pb-2">
            <div className="pointer-events-none absolute inset-x-0 bottom-full h-5 bg-gradient-to-t from-page to-transparent" aria-hidden="true" />
            <CommentBox target={target} userId={userId} onSend={send} onCancel={() => setTarget(null)} />
          </div>
        )}
      </div>
      {isEditing && report && (
        <DangerForm
          incident={report}
          here={null}
          onClose={() => setIsEditing(false)}
          onSave={async (fields) => {
            await thread.update(fields);
            setIsEditing(false);
            toast('Report saved');
          }}
        />
      )}
    </div>
  );
};

export const IncidentDiscussion = () => {
  const { id } = useParams();
  return (
    <ErrorBoundary>
      <Discussion key={id} />
    </ErrorBoundary>
  );
};

export default IncidentDiscussion;
