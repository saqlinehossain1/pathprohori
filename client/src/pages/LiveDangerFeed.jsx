import React, { lazy, Suspense, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Check, FileText, LocateOff, Map as MapIcon, Megaphone, Plus, Search, X } from 'lucide-react';
import incidentApi from '../api/incidentApi';
import Button from '../components/common/Button';
import EmptyState from '../components/common/EmptyState';
import ErrorBoundary from '../components/common/ErrorBoundary';
import ErrorState from '../components/common/ErrorState';
import Skeleton from '../components/common/Skeleton';
import HomeMap from '../components/home/HomeMap';
import DangerFilters from '../components/incidents/DangerFilters';
import DangerForm from '../components/incidents/DangerForm';
import { dangerPin, LEVELS } from '../components/incidents/dangerKinds';
import DangerRow from '../components/incidents/DangerRow';
import { isResponder } from '../components/layout/navigation';
import { AuthContext } from '../context/AuthContext';
import { useConfirm, useToast } from '../context/FeedbackContext';
import { FILTERS, useIncidents } from '../hooks/useIncidents';
import { cn } from '../utils/cn';
import { CONNECTION_MESSAGES, getFailureKind } from '../utils/requestError';

// Only operators and admins need it.
const AdminPdfExportModal = lazy(() => import('../components/admin/AdminPdfExportModal'));

const PRESS = 'cursor-pointer transition-transform duration-quick ease-settle active:scale-[0.96]';
const CARD = 'rounded-sheet bg-surface shadow-raise';
const MARKS_KM = [1, 5, 20];
const ROWS_AT_ONCE = 30;
const MAP_METRES = 5000;
const isGone = (error) => error.response?.status === 404;
const count = (number, one, many) => `${number} ${number === 1 ? one : many}`;

const getSummary = ({ status, all, position }) => {
  if (status === 'loading') return 'Looking for dangers';
  if (status === 'failed') return 'Dangers did not load';
  if (!all.length) return 'Nothing reported yet';
  if (!position) return count(all.length, 'danger reported', 'dangers reported');
  const near = all.filter(({ metres }) => metres !== null && metres <= 1000).length;
  return near ? `${count(near, 'danger', 'dangers')} within 1 km` : 'None within 1 km';
};

/** Why there is nothing in the list, and the way on. */
const Nothing = ({ feed, onShowAll }) => {
  if (feed.status === 'loading') {
    return (
      <div role="status" className="space-y-3">
        <span className="sr-only">Loading dangers</span>
        {[0, 1, 2].map((row) => <Skeleton key={row} className="h-20 rounded-sheet" />)}
      </div>
    );
  }
  if (feed.status === 'failed') {
    return <div className={CARD}><ErrorState title="Could not load dangers" message="There may be dangers near you that we cannot show." onRetry={feed.load} /></div>;
  }
  if (!feed.all.length) {
    return <div className={CARD}><EmptyState icon={Megaphone} title="Be the first to report" message="No one has reported a danger yet. If you see one, tell others." /></div>;
  }
  const name = feed.text.trim() ? `“${feed.text.trim()}”` : FILTERS[feed.filter].label;
  return (
    <div className={CARD}>
      <EmptyState
        icon={Search}
        title={<span className="break-words">Nothing under {name}</span>}
        message={`${count(feed.all.length, 'other danger is', 'other dangers are')} hidden.`}
        action={<Button variant="secondary" onClick={onShowAll}>Show all</Button>}
      />
    </div>
  );
};

/** Dangers along a road that starts where the person is. It needs no map, so it opens at once on a weak connection. */
const DangerFeed = () => {
  const { user } = useContext(AuthContext);
  const toast = useToast();
  const confirm = useConfirm();
  const feed = useIncidents();
  const { all, shown, position, status } = feed;
  const [openId, setOpenId] = useState(null);
  const [focusId, setFocusId] = useState(null);
  const [isMapOpen, setIsMapOpen] = useState(false);
  const [form, setForm] = useState(null); // {} to report, { incident } to edit
  const [isSent, setIsSent] = useState(false);
  const [limit, setLimit] = useState(ROWS_AT_ONCE);
  const [isPdfOpen, setIsPdfOpen] = useState(false);
  const page = useRef(null);
  const map = useRef(null);
  const reportButton = useRef(null);
  const canManageAll = isResponder(user);
  const isOff = feed.locationStatus === 'off' && !position;

  const here = useMemo(() => position && { lat: position[0], lng: position[1] }, [position]);
  const pins = useMemo(
    () =>
      shown
        .filter(({ at }) => at)
        .map(({ _id: id, at, level, title, metres }) => ({
          id, at, metres, icon: dangerPin(level, id === openId), name: `${LEVELS[level]}: ${title}`, onOpen: () => open(id),
        })),
    [shown, openId]
  );
  const near = pins.filter(({ metres }) => metres !== null && metres <= MAP_METRES);
  const hasMap = Boolean(position || pins.length);
  const showMap = isMapOpen && hasMap;

  function open(id) {
    const index = shown.findIndex((danger) => danger._id === id);
    setLimit((now) => Math.max(now, index + 1));
    setOpenId(id);
    setFocusId(id);
  }

  const showOnMap = (id) => {
    setFocusId(id);
    setIsMapOpen(true);
    requestAnimationFrame(() => map.current?.scrollIntoView({ block: 'nearest' }));
  };

  const showAll = () => {
    feed.setFilter('all');
    feed.setText('');
  };

  // What a failed request says. A report that somebody removed also leaves the list.
  const tellFailure = (error, id, what) => {
    console.error(what, error);
    if (isGone(error)) {
      feed.forget(id);
      toast('This report was removed by someone.', 'error');
      return;
    }
    toast(`${what} ${CONNECTION_MESSAGES[getFailureKind(error)] || 'Try again.'}`, 'error');
  };

  const vote = (id, type) => feed.vote(id, type).catch((error) => tellFailure(error, id, 'Your answer was not saved.'));

  const remove = async (id, title) => {
    if (!(await confirm({ title: 'Delete this report?', message: `“${title}” and its comments will be gone for everyone. This cannot be undone.`, confirmLabel: 'Delete report', danger: true }))) return;
    try {
      await feed.remove(id);
      toast('Report deleted');
    } catch (error) {
      tellFailure(error, id, 'The report was not deleted.');
    }
  };

  const savePdf = async (id) => {
    try {
      const url = URL.createObjectURL(await incidentApi.exportIncidentPdf(id));
      const link = document.createElement('a');
      link.href = url;
      link.download = `pathprohori-incident-${id}.pdf`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      tellFailure(error, id, 'The PDF was not made.');
    }
  };

  const save = async (fields) => {
    if (form.incident) {
      await feed.update(form.incident._id, fields);
      toast('Report saved');
    } else {
      await feed.create(fields);
      showAll();
      setOpenId(null);
      setFocusId(null);
      setIsSent(true);
      page.current?.scrollTo(0, 0);
    }
    setForm(null);
  };

  const wasFormOpen = useRef(false);
  useEffect(() => {
    if (wasFormOpen.current && !form) reportButton.current?.focus({ preventScroll: true });
    wasFormOpen.current = Boolean(form);
  }, [form]);

  // The road, with a mark each time it passes a round distance.
  const road = [];
  let passed = 0;
  shown.slice(0, limit).forEach((danger) => {
    const { _id: id, metres, title } = danger;
    const mark = metres !== null && MARKS_KM.filter((km) => metres > km * 1000).pop();
    if (mark && mark > passed) {
      passed = mark;
      road.push(
        <li key={`${mark} km`} className="relative flex h-9 items-center pl-[68px] text-small font-bold text-muted">
          <span className="absolute left-2 grid w-14 place-items-center rounded-full bg-primary py-0.5 tabular-nums text-primary-on">{mark} km</span>
          Further than this
        </li>
      );
    }
    const canManage = danger.isMine || canManageAll;
    road.push(
      <DangerRow
        key={id}
        danger={danger}
        now={feed.now}
        isOpen={openId === id}
        onToggle={() => (openId === id ? setOpenId(null) : open(id))}
        onVote={(type) => vote(id, type)}
        onShowMap={() => showOnMap(id)}
        onEdit={canManage ? () => setForm({ incident: danger }) : undefined}
        onDelete={canManage ? () => remove(id, title) : undefined}
        onPdf={canManageAll ? () => savePdf(id) : undefined}
      />
    );
  });

  const deepButton = cn('flex min-h-[48px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-control bg-deep-on/15 px-3 font-bold', PRESS);

  return (
    <div className="relative h-full">
      {/* inert: what the form covers cannot be reached by keyboard or screen reader. */}
      <div {...(form ? { inert: '' } : {})} className="mx-auto flex h-full w-full max-w-xl flex-col">
        <div ref={page} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-5 pt-1">
          <section className="surface-deep streets relative overflow-hidden rounded-sheet p-5 shadow-float">
            <h1 className="text-title"><span className="sr-only">Dangers. </span>{getSummary(feed)}</h1>
            <p className="mt-0.5 truncate text-deep-muted">
              {isOff ? 'Location is off' : !position ? 'Finding where you are' : feed.area ? `You are at ${feed.area}` : 'Nearest first'}
            </p>
            {(hasMap || canManageAll) && (
              <div className="mt-4 flex flex-wrap gap-2.5">
                {hasMap && (
                  <button
                    type="button"
                    aria-expanded={showMap}
                    onClick={() => {
                      setIsMapOpen(!showMap);
                      setFocusId(openId);
                    }}
                    className={deepButton}
                  >
                    <MapIcon className="h-5 w-5" aria-hidden="true" />
                    {showMap ? 'Hide the map' : 'Show the map'}
                  </button>
                )}
                {canManageAll && all.length > 0 && (
                  <button type="button" onClick={() => setIsPdfOpen(true)} className={deepButton}>
                    <FileText className="h-5 w-5" aria-hidden="true" />
                    PDF for police
                  </button>
                )}
              </div>
            )}
          </section>

          {showMap && (
            <div ref={map} className="mt-3 h-[38dvh] min-h-[220px] scroll-m-2 overflow-hidden rounded-sheet shadow-float">
              <HomeMap you={position} pins={pins} fitTo={(near.length || position ? near : pins).map(({ at }) => at)} focus={pins.find(({ id }) => id === focusId)?.at} />
            </div>
          )}

          <div className="mt-3 space-y-3">
            {isSent && (
              <div role="status" className="animate-rise flex items-center gap-3 rounded-sheet bg-tint p-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary text-primary-on">
                  <Check className="h-6 w-6" strokeWidth={3} aria-hidden="true" />
                </span>
                <p className="min-w-0 flex-1">
                  <b className="block">Report sent</b>
                  <span className="text-small text-muted">Others can see it in this list now.</span>
                </p>
                <button type="button" aria-label="Close" onClick={() => setIsSent(false)} className="grid h-11 w-11 cursor-pointer place-items-center rounded-full">
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            )}
            {isOff && status === 'ready' && all.length > 0 && (
              <div className={cn(CARD, 'flex items-center gap-3 py-2 pl-4 pr-2')}>
                <LocateOff className="h-6 w-6 shrink-0 text-muted" aria-hidden="true" />
                <p className="min-w-0 flex-1 text-small">Location is off, so the newest come first.</p>
                <Button variant="ghost" size="sm" onClick={feed.askForLocation}>Turn on</Button>
              </div>
            )}
            {status === 'ready' && all.length > 0 && (
              <DangerFilters
                filter={feed.filter}
                setFilter={(key) => {
                  feed.setFilter(key);
                  setOpenId(null);
                  setFocusId(null);
                }}
                text={feed.text}
                setText={feed.setText}
                hasLocation={Boolean(position)}
              />
            )}
          </div>

          {status === 'ready' && road.length > 0 ? (
            <div className="relative mt-2">
              <span aria-hidden="true" className="absolute -top-2 bottom-0 left-[22px] w-7 rounded-b-full bg-muted/30">
                <span className="absolute inset-y-3 left-1/2 -translate-x-1/2 border-l-[3px] border-dashed border-surface" />
              </span>
              <ul className="arrive space-y-3 pt-2">{road}</ul>
              {shown.length > limit && (
                <div className="pl-[68px] pt-3">
                  <Button variant="secondary" className="w-full" onClick={() => setLimit(limit + ROWS_AT_ONCE)}>
                    Show {Math.min(ROWS_AT_ONCE, shown.length - limit)} more
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <div className="mt-3"><Nothing feed={feed} onShowAll={showAll} /></div>
          )}
        </div>

        <div data-foot className="relative z-20 shrink-0 px-4 pb-2">
          <div className="pointer-events-none absolute inset-x-0 bottom-full h-5 bg-gradient-to-t from-page to-transparent" aria-hidden="true" />
          <Button ref={reportButton} size="lg" className="w-full !shadow-float" onClick={() => { setIsSent(false); setForm({}); }}>
            <Plus className="h-6 w-6" aria-hidden="true" />
            Report a danger
          </Button>
        </div>
      </div>

      {form && <DangerForm key={form.incident?._id || 'new'} incident={form.incident} here={here} area={feed.area} onSave={save} onClose={() => setForm(null)} />}

      {isPdfOpen && (
        <Suspense fallback={null}>
          <AdminPdfExportModal
            dangers={all}
            madeBy={user}
            onClose={() => setIsPdfOpen(false)}
            onSaved={() => {
              setIsPdfOpen(false);
              toast('PDF saved');
            }}
          />
        </Suspense>
      )}
    </div>
  );
};

export const LiveDangerFeed = () => (
  <ErrorBoundary>
    <DangerFeed />
  </ErrorBoundary>
);

export default LiveDangerFeed;
