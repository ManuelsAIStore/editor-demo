import { defineConfig } from 'astro/config';

// Where the site is published. Default: GitHub Pages. For another server: SITE_URL=https://demo.example.de/ npm run build
const address = new URL(process.env.SITE_URL ?? 'https://manuelsaistore.github.io/editor-demo/');

export default defineConfig({
  site: address.origin,
  base: address.pathname,
  output: 'static',
  build: { inlineStylesheets: 'never', format: 'file' },
  vite: { build: { assetsInlineLimit: 0 } },
  devToolbar: { enabled: false },
});
