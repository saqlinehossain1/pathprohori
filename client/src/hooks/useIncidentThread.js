import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import incidentApi from '../api/incidentApi';
import { AuthContext } from '../context/AuthContext';
import { idOf, readIncident, withAnswer } from './useIncidents';
import { useNearby } from './useNearby';

/**
 * One danger report and its comments.
 * status: 'loading' | 'ready' | 'failed' | 'gone'. The actions throw when they fail.
 */
export const useIncidentThread = (id) => {
  const { user } = useContext(AuthContext);
  const userId = idOf(user);
  const { position } = useNearby({ withDangers: false });
  const [raw, setRaw] = useState(null);
  const [status, setStatus] = useState('loading');
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  // An answer for a report that was left meanwhile must not replace the one on screen.
  const current = useRef(id);
  current.current = id;
  const show = useCallback((saved) => {
    if (saved?._id !== current.current) return;
    setNow(Date.now());
    setRaw(saved);
  }, []);

  /** isQuiet keeps what is on screen while it loads. */
  const load = useCallback(async (isQuiet) => {
    if (!isQuiet) setStatus('loading');
    try {
      const data = await incidentApi.getIncidentById(id);
      if (id !== current.current) return;
      show(data);
      setStatus(data ? 'ready' : 'gone');
    } catch (error) {
      if (id !== current.current) return;
      console.error('Could not load the report:', error);
      if (error.response?.status === 404) setStatus('gone');
      else if (!isQuiet) setStatus('failed');
    }
  }, [id, show]);

  useEffect(() => {
    setRaw(null);
    load();
  }, [load]);

  // Answers show at once and are taken back if they fail. One at a time for each thing, or a quick second tap undoes the first.
  const answering = useRef(new Set());
  const answer = async (key, change, undo, send) => {
    if (answering.current.has(key)) return;
    answering.current.add(key);
    setRaw(change);
    try {
      show(await send());
    } catch (error) {
      setRaw(undo);
      throw error;
    } finally {
      answering.current.delete(key);
    }
  };

  const vote = (type) => {
    const { upvotes, downvotes } = raw;
    const [mine, other] = type === 'up' ? ['upvotes', 'downvotes'] : ['downvotes', 'upvotes'];
    return answer('report', (item) => withAnswer(item, mine, other, userId), (item) => ({ ...item, upvotes, downvotes }), () => incidentApi.voteIncident(id, type));
  };

  const voteComment = (commentId, type) => {
    const { likes, dislikes } = raw.comments.find((comment) => comment._id === commentId);
    const [mine, other] = type === 'like' ? ['likes', 'dislikes'] : ['dislikes', 'likes'];
    const onComment = (change) => (item) => ({ ...item, comments: item.comments.map((comment) => (comment._id === commentId ? change(comment) : comment)) });
    return answer(
      commentId,
      onComment((comment) => withAnswer(comment, mine, other, userId)),
      onComment((comment) => ({ ...comment, likes, dislikes })),
      () => incidentApi.voteComment(id, commentId, type)
    );
  };

  /** Sends one change, shows the report as the server saved it, and gives it back. */
  const save = async (request) => {
    const saved = await request;
    show(saved);
    return saved;
  };

  const report = useMemo(() => raw && readIncident(raw, userId, position), [raw, userId, position]);

  return {
    report, status, now, userId, position, load, vote, voteComment,
    addComment: (fields) => save(incidentApi.addComment(id, fields)),
    updateComment: (commentId, fields) => save(incidentApi.updateComment(id, commentId, fields)),
    deleteComment: (commentId) => save(incidentApi.deleteComment(id, commentId)),
    addReply: (commentId, text) => save(incidentApi.addCommentReply(id, commentId, text)),
    updateReply: (commentId, replyId, text) => save(incidentApi.updateCommentReply(id, commentId, replyId, text)),
    deleteReply: (commentId, replyId) => save(incidentApi.deleteCommentReply(id, commentId, replyId)),
    update: (fields) => save(incidentApi.updateIncident(id, fields)),
    remove: () => incidentApi.deleteIncident(id),
  };
};

export default useIncidentThread;
