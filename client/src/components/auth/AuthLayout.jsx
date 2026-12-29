import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Phone } from 'lucide-react';
import Logo from '../common/Logo';
import AuthMap from './AuthMap';

const WIDE = '(min-width: 1024px)';

/** Phones never load the map here: it would only cost data and time. */
const useIsWide = () => {
  const [isWide, setIsWide] = useState(() => window.matchMedia(WIDE).matches);
  useEffect(() => {
    const query = window.matchMedia(WIDE);
    const update = () => setIsWide(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return isWide;
};

/** A road that ends at the pin from the logo. Decoration only. */
export const RouteArt = () => (
  <svg viewBox="0 0 200 170" fill="none" aria-hidden="true" className="absolute bottom-0 right-2 -z-10 hidden h-[109px] w-[128px] min-[350px]:block min-[380px]:h-[150px] min-[380px]:w-[176px]">
    <path d="M12 142C62 150 72 116 98 106S148 100 154 70" stroke="rgb(var(--c-deep-low))" strokeWidth="14" strokeLinecap="round" />
    <path
      pathLength="1"
      d="M12 142C62 150 72 116 98 106S148 100 154 70"
      stroke="rgb(var(--c-on-deep))"
      strokeWidth="5"
      strokeLinecap="round"
      className="draw-route"
    />
    <circle cx="12" cy="142" r="9" fill="rgb(var(--c-on-deep))" />
    <circle cx="12" cy="142" r="4" fill="rgb(var(--c-deep))" />
    <path d="M154 74C149 64 130 48 130 31a24 24 0 0 1 48 0c0 17-19 33-24 43Z" fill="rgb(var(--c-petal))" />
    <circle cx="154" cy="31" r="9" fill="rgb(var(--c-wine))" />
  </svg>
);

/** Page around the sign-in and create-account forms. */
export const AuthLayout = ({ title, intro, children }) => {
  const isWide = useIsWide();

  return (
    <div className="page-light flex min-h-[100dvh] text-ink">
      <main className="flex w-full flex-col px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))] lg:w-[540px] lg:shrink-0 lg:px-8 lg:pt-6">
        <div className="mx-auto flex w-full max-w-[460px] flex-1 flex-col">
          <Logo large className="mb-1 mt-2" />

          <div className="surface-deep streets mt-2 flex min-h-[150px] flex-col justify-end overflow-hidden rounded-sheet p-5 shadow-float">
            <RouteArt />
            <h1 className="max-w-[72%] min-[380px]:max-w-[62%] text-balance text-alert">{title}</h1>
            {intro && <p className="mt-1 max-w-[62%] text-small text-deep-muted">{intro}</p>}
          </div>

          <div className="flex-1 animate-rise py-6">{children}</div>
          <footer className="flex flex-wrap items-center justify-between gap-x-4">
            <a
              href="tel:999"
              className="flex min-h-touch items-center gap-2 rounded-control text-body font-semibold text-danger underline underline-offset-4"
            >
              <Phone className="h-[22px] w-[22px]" aria-hidden="true" />
              In danger? Call 999
            </a>
            <Link to="/about" className="flex min-h-touch items-center rounded-control text-body font-semibold text-primary underline underline-offset-4">
              About the platform
            </Link>
          </footer>
        </div>
      </main>

      {isWide && (
        <div className="sticky top-0 h-[100dvh] min-w-0 flex-1 p-4">
          <div className="relative isolate h-full overflow-hidden rounded-sheet bg-tint shadow-raise">
            <AuthMap />
            <p className="glass absolute bottom-5 left-5 z-[1000] max-w-[340px] rounded-control px-5 py-4 text-lead shadow-float">
              Start a ride, and your guardians can follow it on the map.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

/** Trouble with the whole form, not one field. Always in the page so screen readers announce it. */
export const FormError = ({ children }) => (
  <div role="alert">
    {children && (
      <p className="mb-5 flex items-start gap-3 rounded-control border-[1.5px] border-danger px-4 py-3 text-body">
        <AlertCircle className="mt-px h-[22px] w-[22px] shrink-0 text-danger" aria-hidden="true" />
        <span className="min-w-0 break-words">{children}</span>
      </p>
    )}
  </div>
);

/** Says that a slow request is still running. */
export const SlowNotice = ({ active }) => {
  const [isSlow, setIsSlow] = useState(false);
  useEffect(() => {
    setIsSlow(false);
    if (!active) return undefined;
    const timer = setTimeout(() => setIsSlow(true), 8000);
    return () => clearTimeout(timer);
  }, [active]);

  return (
    <p role="status" className="mt-3 text-small text-muted empty:hidden">
      {active && isSlow ? 'This is taking longer than usual. Still trying.' : ''}
    </p>
  );
};

export default AuthLayout;
