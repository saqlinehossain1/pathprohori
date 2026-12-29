import { useCallback, useEffect, useRef, useState } from 'react';
import API from '../api/axiosConfig';
import { soundsLikeDanger } from '../utils/dangerWords';
import { getFailureKind } from '../utils/requestError';

const TIMEOUT = 30000;
const SLOW_AFTER = 8000;
const LOCATION_WAIT = 2500;
// The server reads this many earlier messages.
const HISTORY = 8;

const readLocation = () =>
  new Promise((resolve) => {
    if (!('geolocation' in navigator)) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ lat: coords.latitude, lng: coords.longitude }),
      () => resolve(null),
      { timeout: 4000, maximumAge: 60000 }
    );
    return undefined;
  });

// The answers sometimes carry marks for bold text and headings, which are not drawn here.
const plainText = (text) => String(text || '').replace(/\*\*|^#{1,6}\s+/gm, '').trim();

/**
 * The talk with the assistant, kept while the app is open.
 * An exchange: { id, question, danger, status, answer, actions, placeUnknown, failure }.
 * status: 'waiting' | 'slow' | 'answered' | 'failed'. danger is known at once, before any answer.
 */
export const useAssistant = (isOpen) => {
  const [exchanges, setExchanges] = useState([]);
  const place = useRef(Promise.resolve(null));
  const nextId = useRef(1);
  const request = useRef(null);

  useEffect(() => {
    if (isOpen) place.current = readLocation();
  }, [isOpen]);

  const stop = useCallback(() => {
    clearTimeout(request.current?.timer);
    request.current?.abort.abort();
    request.current = null;
  }, []);
  useEffect(() => stop, [stop]);

  const run = async (exchange, earlier) => {
    stop();
    const change = (fields) => setExchanges((list) => list.map((item) => (item.id === exchange.id ? { ...item, ...fields } : item)));
    const mine = { abort: new AbortController(), timer: setTimeout(() => change({ status: 'slow' }), SLOW_AFTER) };
    request.current = mine;
    try {
      const spot = await Promise.race([place.current, new Promise((resolve) => setTimeout(resolve, LOCATION_WAIT, null))]);
      if (request.current !== mine) return;
      const history = earlier
        .filter(({ status }) => status === 'answered')
        .flatMap(({ question, answer }) => [{ role: 'user', text: question }, { role: 'model', text: answer }])
        .slice(-HISTORY);
      const { data } = await API.post(
        '/chat',
        { message: exchange.question, history, lat: spot?.lat ?? null, lng: spot?.lng ?? null },
        { signal: mine.abort.signal, timeout: TIMEOUT }
      );
      if (request.current !== mine) return;
      const answer = plainText(data?.reply);
      if (!answer) throw new Error('The assistant sent an empty answer.');
      change({ status: 'answered', answer, actions: Array.isArray(data.suggestedActions) ? data.suggestedActions : [], placeUnknown: !spot });
    } catch (error) {
      if (request.current !== mine) return;
      console.error('The assistant did not answer:', error);
      change({ status: 'failed', failure: getFailureKind(error) });
    }
    clearTimeout(mine.timer);
    request.current = null;
  };

  const isWaiting = ['waiting', 'slow'].includes(exchanges.at(-1)?.status);

  /** reply: an answer known without asking the server, such as a question back. */
  const ask = (text, { reply, about } = {}) => {
    const question = text.trim();
    if (!question || isWaiting) return;
    const exchange = { id: nextId.current++, question, about, danger: soundsLikeDanger(question), status: reply ? 'answered' : 'waiting', answer: reply, actions: [] };
    setExchanges([...exchanges, exchange]);
    if (!reply) run(exchange, exchanges);
  };

  const retry = () => {
    const last = exchanges.at(-1);
    if (last?.status !== 'failed') return;
    const again = { ...last, status: 'waiting', failure: undefined };
    setExchanges([...exchanges.slice(0, -1), again]);
    run(again, exchanges.slice(0, -1));
  };

  const restart = () => {
    stop();
    setExchanges([]);
  };

  return { exchanges, isWaiting, ask, retry, restart };
};

export default useAssistant;
