import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Chat apps need the full address of the preview picture. Netlify gives the site's address as URL while it builds.
const shareImageAddress = () => ({
  name: 'share-image-address',
  transformIndexHtml: (html) => html.replace('content="/brand/', `content="${process.env.URL || ''}/brand/`),
});

// main.jsx decides which app to load, so the phone only learns the names of its files after main.jsx has run.
// This names them in the page itself: everything comes at once, one round trip earlier.
const earlyFiles = () => ({
  name: 'early-files',
  transformIndexHtml: {
    order: 'post',
    handler: (html, { bundle }) => {
      if (!bundle) return html;
      const filesOf = (name) => {
        const start = Object.values(bundle).find((file) => file.moduleIds?.some((id) => id.endsWith(`/src/${name}.jsx`)));
        if (!start) throw new Error(`early-files: ${name}.jsx has no file of its own`);
        const found = new Set();
        const add = (file) => {
          if (found.has(file) || bundle[file]?.isEntry) return;
          found.add(file);
          bundle[file]?.imports.forEach(add);
        };
        add(start.fileName);
        return [...found];
      };
      const script = `(location.pathname.startsWith('/track/')?${JSON.stringify(filesOf('TrackingApp'))}:${JSON.stringify(filesOf('FullApp'))}).forEach(function(f){var l=document.createElement('link');l.rel='modulepreload';l.href='/'+f;document.head.append(l)})`;
      return html.replace('<script type="module"', `<script>${script}</script>\n    <script type="module"`);
    },
  },
});

export default defineConfig(({ command }) => ({
  // An error can carry names, places and the sign-in token. The published app writes nothing to the browser's console.
  esbuild: command === 'build' ? { drop: ['console', 'debugger'] } : undefined,
  plugins: [react(), shareImageAddress(), earlyFiles()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
        secure: false,
        configure: (proxy, _options) => {
          proxy.on('error', (err, _req, res) => {
            console.warn('[Vite Proxy Warning]', err.message);
            if (res && !res.headersSent) {
              res.writeHead(502, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ error: 'Backend server connection refused. Is server running on port 5000?' }));
            }
          });
        },
      },
    },
  },
}));
