import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { readFile } from 'node:fs/promises';

// One codebase, two sites. `vite build --mode ai` / `--mode si`.
const META = {
  ai: { title: 'Avert your A-eyes', icon: '🤡', description: 'Redact every ‘AI’ from your documents. Satire, runs entirely in your browser.' },
  si: { title: 'Open your S-eyes', icon: '🧠', description: 'Redact every ‘SI’ from your documents. Satire, runs entirely in your browser.' },
};

// Dev only: serve the home page at "/" next to the tool pages at /ai/ (SI -> AI) and /si/ (AI -> SI),
// so the pill links work from one server (production gets this from the deploy step).
const devHome = () => ({
  name: 'dev-home',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use(async (req, res, next) => {
      if (req.url.split('?')[0] !== '/') return next();
      let html = await readFile(new URL('./home/index.html', import.meta.url), 'utf8');
      html = html.replace('src="./main.js"', 'src="/home/main.js"');
      res.setHeader('Content-Type', 'text/html');
      res.end(await server.transformIndexHtml('/', html));
    });
  },
});

export default defineConfig(({ mode }) => {
  // The landing page (pill chooser) is its own tiny site, built to dist/home.
  if (mode === 'home') {
    return {
      root: fileURLToPath(new URL('./home', import.meta.url)),
      base: './',
      publicDir: false,
      server: { fs: { allow: ['..'] } },
      build: { outDir: fileURLToPath(new URL('./dist/home', import.meta.url)), emptyOutDir: true, target: 'es2022' },
    };
  }
  const site = mode === 'si' ? 'si' : 'ai';
  const meta = META[site];
  process.env.VITE_SITE_TITLE = meta.title;
  process.env.VITE_SITE_ICON = meta.icon;
  process.env.VITE_SITE_DESCRIPTION = meta.description;
  return {
    plugins: [devHome()],
    base: './', // relative URLs: works at a domain root or a GitHub Pages subpath
    define: { __SITE__: JSON.stringify(site) },
    build: { outDir: `dist/${site}`, emptyOutDir: true, target: 'es2022' },
    worker: { format: 'es' },
  };
});
