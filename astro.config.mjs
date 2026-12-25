import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';

// Dev server headers mirror dist/_headers minus CSP (dev needs inline HMR scripts). `npm run preview` is
// scripts/serve.mjs, which applies the built dist/_headers (CSP included) like Cloudflare.
const base = { 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Resource-Policy': 'same-origin' };
const coep = process.env.COEP ? { 'Cross-Origin-Embedder-Policy': 'require-corp' } : {};
const headers = (extra = {}) => (server) => {
  server.middlewares.use((_req, res, next) => { for (const [k, v] of Object.entries({ ...base, ...coep, ...extra })) res.setHeader(k, v); next(); });
};

export default defineConfig({
  site: 'https://useconvy.com',
  output: 'static',
  trailingSlash: 'always',
  i18n: { defaultLocale: 'en', locales: ['en', 'tr'], routing: { prefixDefaultLocale: false } },
  integrations: [svelte()],
  build: { format: 'directory', inlineStylesheets: 'never' },
  vite: {
    // ADA-BUTCE-ONERI 2026-12-18 · D: no modulepreload map in the client build (Astro overrides build.modulePreload, so it is set per
    // environment). Lazy chunks (jobs, DevicePanel) are warmed when idle anyway; first-load JS budget −138 B br.
    // ZIL-SESI 2026-12-22: a second island with import() splits Vite's preload helper out of the shared chunk (+179 B br on the home
    // island). Grouping it with the Svelte runtime, which every island already loads, keeps it out of a new file: home 37 964 -> 37 929 B.
    // COKLU-PDF 2026-12-25: the lazy one-PDF views share modules with the home island; without a group each sharing set becomes its own file
    // and brotli loses the repetition between them. 'home' keeps those modules in one file.
    plugins: [{ name: 'convy-headers', configureServer: headers() }, { name: 'convy-no-preload', configEnvironment: (name) => (name === 'client' ? { build: { modulePreload: false, rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'client', test: /[\\/]svelte[\\/]src[\\/]|preload-helper/ }, { name: 'home', test: /[\\/]src[\\/](components[\\/](Icon|Fname)|lib[\\/](queue|view|motion|fmt)|engines[\\/](index|formats|limits|load-wasm))\./ }] } } } } } : undefined) }],
    optimizeDeps: { exclude: ['@ffmpeg/ffmpeg'] },
    worker: { format: 'es' },
  },
});
