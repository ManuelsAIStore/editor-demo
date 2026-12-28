// node scripts/shots.mjs <address> <name> [chromium|webkit]: whole page at 390, 768 and 1440 px, into qa-output/<name>/. Reports anything wider than the window
import { mkdirSync } from 'node:fs';
import { chromium, webkit } from '@playwright/test';
const [, , url, name, only] = process.argv;
mkdirSync(`qa-output/${name}`, { recursive: true });
await Promise.all(Object.entries({ chromium, webkit }).filter(([n]) => !only || n === only).map(async ([engine, type]) => {
  const browser = await type.launch();
  await Promise.all([390, 768, 1440].map(async (width) => {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce', locale: 'de-DE' });
    await page.goto(url);
    await page.evaluate(async () => {
      document.querySelectorAll('.services details, .qs details').forEach((d) => { d.removeAttribute('name'); d.open = true; });
      const pictures = [...document.images];
      pictures.forEach((i) => (i.loading = 'eager'));
      await Promise.all(pictures.map((i) => i.decode().catch(() => {})));
    });
    await page.screenshot({ path: `qa-output/${name}/${engine}-${width}.png`, fullPage: true });
    console.log(engine, width, await page.evaluate(() => [document.documentElement.scrollWidth <= innerWidth ? 'fits' : 'TOO WIDE', document.documentElement.scrollHeight].join(' ')));
  }));
  await browser.close();
}));
