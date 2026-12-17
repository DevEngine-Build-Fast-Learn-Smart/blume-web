import { copyFileSync } from 'node:fs';
import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

/** GitHub Pages only serves real files, so each main address gets its own copy of the page. 404.html catches the rest. */
function pages(): Plugin {
  let out = '';
  return {
    name: 'pages',
    apply: 'build',
    configResolved: (c) => { out = resolve(c.root, c.build.outDir); },
    closeBundle: () => ['404', 'admin', 'privacy', 'terms', 'data-deletion', 'usage', 'community'].forEach((p) => copyFileSync(resolve(out, 'index.html'), resolve(out, `${p}.html`))),
  };
}

export default defineConfig({
  // The deploy sets this to "/blume-web/".
  base: process.env.BASE_PATH || '/',
  plugins: [react(), pages()],
  build: { chunkSizeWarningLimit: 900 },
});
