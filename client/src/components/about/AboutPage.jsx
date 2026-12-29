import React, { Suspense, lazy } from 'react';
import { Link } from 'react-router-dom';
import ErrorState from '../common/ErrorState';
import LoadingSpinner from '../common/LoadingSpinner';
import Logo from '../common/Logo';

const NotLoaded = () => (
  <ErrorState title="This page did not load" message="Check your connection and try again." onRetry={() => window.location.reload()} />
);

// Read once or twice by a person, so it is not part of what every start has to load.
const About = lazy(() => import('../../pages/About').catch(() => ({ default: NotLoaded })));

export const AboutPage = (props) => (
  <Suspense fallback={<div className="grid min-h-[50vh] place-items-center"><LoadingSpinner label="Opening" /></div>}>
    <About {...props} />
  </Suspense>
);

/** The same page before signing in, without the bar and SOS. */
export const PublicAboutPage = () => (
  <div className="page-light min-h-[100dvh] px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))] text-ink">
    <div className="mx-auto flex max-w-xl items-center justify-between gap-3 pb-3 lg:max-w-3xl">
      <Link to="/login" aria-label="Path Prohori, sign in" className="flex min-h-touch min-w-0 items-center rounded-control">
        <Logo />
      </Link>
      <Link to="/login" className="inline-flex min-h-touch shrink-0 items-center px-2 font-semibold text-primary underline underline-offset-4">
        Sign in
      </Link>
    </div>
    <main>
      <AboutPage />
    </main>
  </div>
);

export default AboutPage;
