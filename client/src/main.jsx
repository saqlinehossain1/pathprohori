import React from 'react';
import ReactDOM from 'react-dom/client';
import ErrorState from './components/common/ErrorState';
import { initTheme } from './utils/theme';
import 'leaflet/dist/leaflet.css';
import './index.css';

initTheme();

const isSharedLink = /^\/(track|guardian)\//.test(window.location.pathname);
const root = ReactDOM.createRoot(document.getElementById('root'));

(isSharedLink ? import('./TrackingApp') : import('./FullApp'))
  .then(({ default: Start }) =>
    root.render(
      <React.StrictMode>
        <Start />
      </React.StrictMode>
    )
  )
  .catch((error) => {
    console.error('Path Prohori could not start:', error);
    root.render(
      <div className="grid min-h-[100dvh] place-content-center justify-items-center">
        <ErrorState title="Could not open Path Prohori" message="Check your connection and try again." onRetry={() => window.location.reload()} />
        <a href="tel:999" className="inline-flex min-h-touch items-center font-bold text-danger underline">
          In danger? Call 999
        </a>
      </div>
    );
  });
