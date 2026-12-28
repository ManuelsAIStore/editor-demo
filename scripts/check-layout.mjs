// node scripts/check-layout.mjs <copy from variant.mjs> ...: every copy at 390, 768 and 1440 px in Chromium and WebKit.
// Finds what is wider than its box, what leaves the window, what overlaps and pictures that did not load. Pictures of the pages: qa-output/layout/
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { chromium, webkit } from '@playwright/test';
mkdirSync('qa-output/layout', { recursive: true });
const names = process.argv.slice(2);
const servers = names.map((n, i) => spawn(process.execPath, ['scripts/serve.mjs', `.scratch/${n}/dist`, String(4400 + i)]));
await new Promise((r) => setTimeout(r, 600));
let bad = 0;
await Promise.all([chromium, webkit].map(async (type) => {
  const browser = await type.launch();
  for (const [i, name] of names.entries())
    await Promise.all([390, 768, 1440].map(async (width) => {
      const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce', locale: 'de-DE' });
      await page.goto(`http://localhost:${4400 + i}/editor-demo/`);
      const found = await page.evaluate(async () => {
        document.querySelectorAll('main details').forEach((d) => { d.removeAttribute('name'); d.open = true; });
        const pictures = [...document.images];
        pictures.forEach((p) => (p.loading = 'eager'));
        await Promise.all(pictures.map((p) => p.decode().catch(() => {})));
        const out = [];
        const say = (e, what) => out.push(`${e.tagName}.${e.className} ${what}: "${(e.textContent || e.alt || '').trim().slice(0, 30)}"`);
        if (document.documentElement.scrollWidth > innerWidth) out.push(`page ${document.documentElement.scrollWidth} wide`);
        for (const p of pictures) if (!p.naturalWidth) say(p, 'did not load');
        const shown = [...document.querySelectorAll('body *')].filter((e) => !e.closest('svg, .skip, script') && e.getClientRects().length);
        for (const e of shown) {
          const r = e.getBoundingClientRect();
          if (r.right > innerWidth + 1 || r.left < -1) say(e, 'leaves the window');
          if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline' && !e.matches('.pic, img')) say(e, `is ${e.scrollWidth - e.clientWidth} px wider than its box`);
          const next = [...e.children].filter((c) => c.getClientRects().length && !c.matches('script, .skip, .menu, .header')).map((c) => [c, c.getBoundingClientRect()]);
          for (let a = 0; a < next.length; a++) for (let b = a + 1; b < next.length; b++) {
            const [x, y] = [next[a][1], next[b][1]];
            if (Math.min(x.right, y.right) - Math.max(x.left, y.left) > 1 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 1) say(next[b][0], `overlaps ${next[a][0].tagName}`);
          }
        }
        return [...new Set(out)];
      });
      await page.evaluate(() => scrollTo(0, 0));
      // Browsers can't take pictures higher than 32767 px
      const height = Math.min(30000, await page.evaluate(() => document.documentElement.scrollHeight));
      await page.screenshot({ path: `qa-output/layout/${name}-${type.name()}-${width}.png`, fullPage: true, clip: { x: 0, y: 0, width, height } });
      bad += found.length;
      console.log(`${name} ${type.name()} ${width}: ${found.length ? '\n  ' + found.slice(0, 12).join('\n  ') : 'fine'}`);
      await page.close();
    }));
  await browser.close();
}));
servers.forEach((s) => s.kill());
process.exitCode = bad ? 1 : 0;
