import { createHash } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));

/** Writes sw.js with the exact list of built files, so the app opens with no signal. */
function offlineWorker(): Plugin {
  return {
    name: 'offline-worker',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const files = ['./', ...Object.keys(bundle), ...readdirSync(here('./public'))]
        .filter((f) => f !== 'index.html' && !f.startsWith('.'));
      files.push('./');
      const list = [...new Set(files)];
      const hash = createHash('sha256');
      for (const item of Object.values(bundle)) {
        hash.update(item.fileName);
        hash.update(item.type === 'asset' ? item.source : item.code);
      }
      const version = hash.digest('hex').slice(0, 12);
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: `const CACHE = 'ipl-courtside-${version}';
const FILES = ${JSON.stringify(list)};
// Hosts often send "Vary: Origin", which would otherwise hide cached scripts and fonts.
const LOOSE = { ignoreVary: true };
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((k) => k.startsWith('ipl-courtside-') && k !== CACHE)
        .map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (e.request.mode === 'navigate') {
    // Newest page when online, cached page when not.
    e.respondWith(fetch(e.request).catch(() => caches.match('./', LOOSE)));
    return;
  }
  e.respondWith(caches.match(e.request, LOOSE).then((hit) => hit || fetch(e.request)));
});
`,
      });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), offlineWorker()],
  // League data, types and the stats engine are imported from the web app's ../src.
  resolve: { dedupe: ['react', 'react-dom', '@supabase/supabase-js'] },
  server: { host: true, port: 5180, fs: { allow: [here('..')] } },
  preview: { port: 5181 },
});
