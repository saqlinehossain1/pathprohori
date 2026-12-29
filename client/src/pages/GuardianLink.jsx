import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { MessageSquare, Phone } from 'lucide-react';
import guardianApi from '../api/guardianApi';
import Button from '../components/common/Button';
import ErrorState from '../components/common/ErrorState';
import Skeleton from '../components/common/Skeleton';
import { Face } from '../components/home/HomeParts';
import { BIG_TITLE, CARD, TrackingHeader } from '../components/tracking/TrackingParts';
import { cn } from '../utils/cn';
import { CONNECTION_MESSAGES, getFailureKind } from '../utils/requestError';
import { tabTitle } from '../utils/tabTitle';

// Bangla first, as in the messages to guardians: this may be a parent who has never seen the app.
const TITLES = {
  waiting: (name) => [`আপনি কি ${name}\u00a0এর guardian হবেন?`, `Will you be the guardian of ${name}?`],
  accepted: (name) => [`আপনি এখন ${name}\u00a0এর guardian`, `You are a guardian of ${name} now`],
  refused: (name) => [`আপনি ${name}\u00a0কে না বলেছেন`, `You said no to ${name}`],
  stopped: (name) => [`আপনি আর ${name}\u00a0এর guardian নন`, `You are no longer a guardian of ${name}`],
  over: (name) => [`${name} আপনাকে তালিকা থেকে সরিয়েছেন`, `${name} took you off the list`],
};

const Tells = ({ first, phoneEnd }) => (
  <section className={cn(CARD, 'p-5')}>
    <h2 className="font-bold">{first} বিপদে পড়লে আপনি পাবেন</h2>
    <p className="text-small text-muted">When {first} is in danger, you get</p>
    <ul className="grid grid-cols-2 gap-2 py-4">
      {[[MessageSquare, 'SMS'], [Phone, 'ফোন / Call']].map(([Icon, name]) => (
        <li key={name} className="rounded-control bg-tint py-3 text-center font-semibold">
          <Icon className="mx-auto mb-1 h-5 w-5 text-primary" aria-hidden="true" />
          {name}
        </li>
      ))}
    </ul>
    <p>যে নম্বরের শেষে {phoneEnd}, সেখানে আসবে।</p>
    <p className="text-small text-muted">They come to the number that ends in {phoneEnd}.</p>
  </section>
);

/** Someone without an account says yes or no here, and can change their mind with the same link. */
export const GuardianLink = () => {
  const { token } = useParams();
  const [page, setPage] = useState(null);
  const [failure, setFailure] = useState('');
  const [sending, setSending] = useState(null);
  const [problem, setProblem] = useState('');

  const load = useCallback(async () => {
    setFailure('');
    try {
      setPage(await guardianApi.readLink(token));
    } catch (error) {
      setFailure(error.response?.status === 404 ? 'wrong' : 'failed');
    }
  }, [token]);
  useEffect(() => {
    document.title = tabTitle('Guardian request');
    load();
  }, [load]);

  const say = async (accept) => {
    setSending(accept);
    setProblem('');
    try {
      setPage(await guardianApi.answerLink(token, accept));
    } catch (error) {
      const { status, data } = error.response || {};
      if (status === 404) setFailure('wrong');
      else setProblem(status === 409 ? data?.message : CONNECTION_MESSAGES[getFailureKind(error)] || 'Your answer was not saved. Try again.');
    } finally {
      setSending(null);
    }
  };

  const { status, commuter, phoneEnd } = page || {};
  const [bn, en] = page ? TITLES[status](commuter.name) : [];
  const first = commuter?.name.split(' ')[0];
  const yes = (label) => <Button size="lg" className="w-full" disabled={sending !== null} loading={sending === true} onClick={() => say(true)}>{label}</Button>;
  const no = (label) => <Button variant="secondary" className="w-full" disabled={sending !== null} loading={sending === false} onClick={() => say(false)}>{label}</Button>;

  return (
    <div className="page-light flex min-h-[100dvh] flex-col font-sans text-ink">
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col pt-[env(safe-area-inset-top)]">
        <TrackingHeader />
        <main className="flex flex-1 flex-col space-y-3 px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-1">
          {failure && (
            <div className="grid flex-1 place-content-center text-center">
              <h1 className="sr-only">Guardian request</h1>
              {failure === 'wrong' ? (
                <ErrorState title="এই link আর কাজ করে না" message="This link does not work any more. Ask the person who sent it for a new one." />
              ) : (
                <ErrorState title="Could not load the request" message="ইন্টারনেট দেখে আবার চেষ্টা করুন। Check your connection and try again." onRetry={load} />
              )}
            </div>
          )}
          {!page && !failure && (
            <div role="status" className="space-y-3">
              <span className="sr-only">Loading</span>
              <Skeleton className="h-60 rounded-sheet" />
              <Skeleton className="h-52 rounded-sheet" />
            </div>
          )}
          {page && !failure && (
            <>
              <section aria-live="polite" className="surface-deep streets flex flex-col items-center overflow-hidden rounded-sheet p-5 text-center shadow-float">
                <Face name={commuter.name} photo={commuter.avatarUrl} className="h-24 w-24 border-4 text-alert" />
                <h1 className={cn('w-full text-balance break-words pt-3', BIG_TITLE)}>{bn}</h1>
                <p className="w-full break-words pt-1 text-deep-muted">{en}</p>
              </section>
              {['waiting', 'accepted'].includes(status) && <Tells first={first} phoneEnd={phoneEnd} />}
              {problem && <p role="alert" className="font-medium text-danger">{problem}</p>}
              {status === 'waiting' && <>{yes('হ্যাঁ, হব / Yes, I will')}{no('না / No')}</>}
              {status === 'accepted' && no('আর চাই না / Stop')}
              {['refused', 'stopped'].includes(status) && yes('মত বদলেছি, হব / Yes after all')}
              {status !== 'over' && (
                <p className="text-pretty px-2 text-center text-small text-muted">
                  মত বদলাতে এই link আবার খুলুন।
                  <br />
                  Open this link again to change your answer.
                </p>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
};

export default GuardianLink;
