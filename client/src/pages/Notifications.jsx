import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { AlertRow, Facts, MainAction, MoreActions } from '../components/alerts/AlertParts';
import { GuardianRequests, WatchedPeople } from '../components/alerts/GuardianAnswers';
import { AlertSign, facePin, KINDS } from '../components/alerts/alertKinds';
import Button from '../components/common/Button';
import EmptyState from '../components/common/EmptyState';
import ErrorBoundary from '../components/common/ErrorBoundary';
import ErrorState from '../components/common/ErrorState';
import Skeleton from '../components/common/Skeleton';
import HomeMap from '../components/home/HomeMap';
import { isResponder } from '../components/layout/navigation';
import { AuthContext } from '../context/AuthContext';
import { useConfirm, useToast } from '../context/FeedbackContext';
import { isAlarm, useAlerts } from '../hooks/useAlerts';
import { ago } from '../utils/ago';
import { cn } from '../utils/cn';
import { CONNECTION_MESSAGES, getFailureKind } from '../utils/requestError';

const CARD = 'rounded-sheet bg-surface shadow-raise';
const ROWS_AT_ONCE = 12;
const DAY_MS = 24 * 60 * 60 * 1000;

const startOfDay = (time) => new Date(time).setHours(0, 0, 0, 0);
const dayOf = (time, now) => {
  const days = Math.round((startOfDay(now) - startOfDay(time)) / DAY_MS);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return new Date(time).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' });
};

const byDay = (alerts, now) => {
  const days = [];
  alerts.forEach((alert) => {
    const day = dayOf(alert.time, now);
    if (days.at(-1)?.day !== day) days.push({ day, items: [] });
    days.at(-1).items.push(alert);
  });
  return days;
};

/** Everybody who needs someone now, as faces on the map. */
const PeopleMap = ({ people, chosenId, focusId, onChoose }) => {
  // Kept while nothing on the map changes, so the clock does not rebuild the pins.
  const key = JSON.stringify(people.map(({ id, name, photo, main }) => [id, name, photo, main.at, main.kind]));
  const pins = useMemo(
    () =>
      people
        .filter(({ main }) => main.at)
        .map((person) => {
          const isChosen = person.id === chosenId;
          return {
            id: person.id,
            at: person.main.at,
            isFront: isChosen,
            icon: facePin({ ...person, isAlarm: isAlarm(person.main), isChosen }),
            name: `${person.name} ${KINDS[person.main.kind].says}`,
            onOpen: () => onChoose(person.id),
          };
        }),
    [key, chosenId]
  );
  if (!pins.length) return null;
  return (
    <div className="h-[30dvh] min-h-[150px]">
      <HomeMap pins={pins} topInset={36} bottomInset={48} focus={pins.find(({ id }) => id === focusId)?.at} />
    </div>
  );
};

/** Who to look at, when more than one person needs someone. */
const People = ({ people, chosenId, onChoose }) => (
  <div role="group" aria-label="People with an active alert" className="flex gap-2 overflow-x-auto p-3 pb-0 [scrollbar-width:none]">
    {people.map(({ id, name, main }) => (
      <button
        key={id}
        type="button"
        aria-pressed={id === chosenId}
        aria-label={`${name} ${KINDS[main.kind].says}`}
        onClick={() => onChoose(id)}
        className={cn(
          'flex min-h-[52px] max-w-[190px] shrink-0 cursor-pointer items-center gap-2 rounded-full py-1 pl-1.5 pr-4 transition-transform duration-quick ease-settle active:scale-[0.96]',
          id === chosenId ? 'bg-tint font-bold shadow-[inset_0_0_0_2px_rgb(var(--c-primary))]' : 'bg-tint/60 font-semibold'
        )}
      >
        <AlertSign alert={main} className="h-10 w-10" />
        <span className="truncate">{name.split(' ')[0]}</span>
      </button>
    ))}
  </div>
);

const PersonCard = ({ person, now, isAlone, onFinish, isFinishing }) => {
  const { main, others } = person;
  return (
    <div className="space-y-2.5 p-4 pb-2 pt-3">
      <div className="flex items-center gap-3">
        {isAlone && <AlertSign alert={main} className="h-14 w-14" />}
        <div className="min-w-0">
          <h2 className="text-title leading-snug">
            {/* The name may be cut short. What is wrong never is. */}
            <span className="line-clamp-2 break-words pt-1">{person.name}</span> {KINDS[main.kind].says}
          </h2>
          <p className="mt-1 text-small text-muted">{isAlarm(main) ? 'Alarm' : 'Warning'} · {ago(main.time, now)}</p>
        </div>
      </div>
      {main.kind === 'forced' && (
        <p className="rounded-control bg-hazard p-3 text-small font-semibold text-hazard-on">
          Someone may be forcing them to look safe. Do not call or text this phone.
        </p>
      )}
      <MainAction alert={main} />
      <Facts alert={main} now={now} />
      <MoreActions alert={main} onFinish={onFinish} isFinishing={isFinishing} />
      {others.length > 0 && (
        <ul className="space-y-1 !mb-2 rounded-control bg-tint px-3 py-2 text-small">
          {others.slice(0, 3).map((alert) => (
            <li key={alert.id} className="break-words">Also {KINDS[alert.kind].says}{alert.subject && `: ${alert.subject}`} · {ago(alert.time, now)}</li>
          ))}
          {others.length > 3 && <li>And {others.length - 3} more</li>}
        </ul>
      )}
    </div>
  );
};

const Earlier = ({ alerts, now, onRead }) => {
  const [openId, setOpenId] = useState(null);
  const [limit, setLimit] = useState(ROWS_AT_ONCE);
  if (!alerts.length) return null;
  const toggle = ({ id, isNew }) => {
    setOpenId(openId === id ? null : id);
    if (isNew) onRead([id]);
  };
  const unread = alerts.filter(({ isNew }) => isNew);
  return (
    <section>
      <div className="flex min-h-touch items-center justify-between gap-3 pt-3">
        <h2 className="text-title">Earlier</h2>
        {unread.length > 0 && (
          <button type="button" onClick={() => onRead(unread.map(({ id }) => id))} className="flex min-h-touch cursor-pointer items-center gap-2 font-bold text-primary transition-transform duration-quick ease-settle active:scale-[0.96]">
            <CheckCheck className="h-5 w-5" aria-hidden="true" />
            Mark all read
          </button>
        )}
      </div>
      {byDay(alerts.slice(0, limit), now).map(({ day, items }) => (
        <div key={day}>
          <h3 className="pb-2 pt-3 text-small font-bold text-muted">{day}</h3>
          <ul className={cn(CARD, 'divide-y divide-line overflow-hidden')}>
            {items.map((alert) => <AlertRow key={alert.id} alert={alert} now={now} isOpen={openId === alert.id} onToggle={() => toggle(alert)} />)}
          </ul>
        </div>
      ))}
      {alerts.length > limit && (
        <Button variant="secondary" className="mt-3 w-full" onClick={() => setLimit(limit + ROWS_AT_ONCE)}>
          Show {Math.min(ROWS_AT_ONCE, alerts.length - limit)} more
        </Button>
      )}
    </section>
  );
};

/** Says what this list knows, never that everyone is safe. */
const Nobody = ({ status, latest, now, onRetry, canSeeAll }) => {
  if (latest && status === 'ready') {
    return (
      <section className="surface-deep streets overflow-hidden rounded-sheet p-5 shadow-float">
        <h2 className="text-title">No active alerts</h2>
        <p className="mt-0.5 break-words text-deep-muted">The last one came {ago(latest.time, now)}, from {latest.person.name}.</p>
      </section>
    );
  }
  if (status === 'loading') {
    return (
      <div role="status" className="space-y-3">
        <span className="sr-only">Loading alerts</span>
        <Skeleton className="h-44 rounded-sheet" />
        <Skeleton className="h-20 rounded-sheet" />
        <Skeleton className="h-20 rounded-sheet" />
      </div>
    );
  }
  if (status === 'failed') {
    return <div className={CARD}><ErrorState title="Alerts did not load" message="Someone may need help and we cannot show it. Call them if you are worried." onRetry={onRetry} /></div>;
  }
  return (
    <div className={CARD}>
      <EmptyState icon={Bell} title="No alerts yet" message={`When ${canSeeAll ? 'someone' : 'someone you look after'} sends an alarm or feels unsafe, it shows up here.`} />
    </div>
  );
};

/** Where they are first: faces on the map, and one card for the person chosen there. */
const Alerts = () => {
  const { user } = useContext(AuthContext);
  const confirm = useConfirm();
  const toast = useToast();
  const { people, earlier, status, reload, now, markAsRead, finish } = useAlerts();
  const [chosenId, setChosenId] = useState(null);
  const [focusId, setFocusId] = useState(null);
  const [finishingId, setFinishingId] = useState(null);
  const page = useRef(null);

  const chosen = people.find(({ id }) => id === chosenId) || people[0];

  // Stay with the person on screen when somebody else's alarm comes in. Their face and name appear beside them.
  useEffect(() => {
    if (chosen && chosen.id !== chosenId) setChosenId(chosen.id);
  }, [chosen?.id, chosenId]);

  // What is on screen has been seen.
  const unseen = chosen ? [chosen.main, ...chosen.others].filter(({ isNew }) => isNew).map(({ id }) => id).join() : '';
  useEffect(() => {
    if (unseen) markAsRead(unseen.split(','));
  }, [unseen]);

  const choose = (id) => {
    setChosenId(id);
    setFocusId(id);
    page.current?.scrollTo(0, 0);
  };

  const end = async (person) => {
    const ok = await confirm({
      title: `Is it over for ${person.name}?`,
      message: `Only say yes if you have spoken to them or are with them.${isAlarm(person.main) ? ' This ends the alarm for everyone who got it.' : ''}`,
      confirmLabel: 'Yes, it is over',
    });
    if (!ok) return;
    setFinishingId(person.id);
    try {
      await finish(person);
      setFocusId(null);
      toast('Moved to Earlier');
    } catch (error) {
      console.error('Could not end the alert:', error);
      toast(`It is still active. ${CONNECTION_MESSAGES[getFailureKind(error)] || 'You may not be allowed to end it.'}`, 'error');
    } finally {
      setFinishingId(null);
    }
  };

  const hasMap = people.some(({ main }) => main.at);

  return (
    <div ref={page} className="mx-auto h-full w-full max-w-xl overflow-y-auto overscroll-contain pb-8">
      <h1 className={people.length ? 'sr-only' : 'px-4 pb-3 pt-1 text-title'}>Alerts</h1>
      {chosen && <PeopleMap people={people} chosenId={chosen.id} focusId={focusId} onChoose={choose} />}
      <div className={cn('relative z-10 px-4', hasMap ? '-mt-2' : 'pt-1')}>
        {chosen ? (
          <section className="overflow-hidden rounded-sheet bg-surface shadow-float">
            {people.length > 1 && <People people={people} chosenId={chosen.id} onChoose={choose} />}
            <PersonCard key={chosen.id} person={chosen} now={now} isAlone={people.length === 1} onFinish={() => end(chosen)} isFinishing={finishingId === chosen.id} />
          </section>
        ) : (
          <Nobody status={status} latest={earlier[0]} now={now} onRetry={reload} canSeeAll={isResponder(user)} />
        )}
        {status === 'failed' && chosen && (
          <div className={cn(CARD, 'mt-3 flex items-center gap-3 py-2 pl-4 pr-2')}>
            <p role="alert" className="min-w-0 flex-1 text-small">Other alerts did not load.</p>
            <Button variant="ghost" size="sm" onClick={reload}>Try again</Button>
          </div>
        )}
        <GuardianRequests />
        <Earlier alerts={earlier} now={now} onRead={markAsRead} />
        <WatchedPeople />
      </div>
    </div>
  );
};

export const Notifications = () => (
  <ErrorBoundary>
    <Alerts />
  </ErrorBoundary>
);

export default Notifications;
