// node scripts/lighthouse.mjs <address> <phone|computer>: scores, median of 3 runs. One at a time, or they slow each other down
import { execSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
const [, , url, device = 'phone'] = process.argv;
// The full Chromium can't be started this way on Windows, its headless version can
const SHELL = chromium.executablePath().replace(/chromium-(\d+)/, 'chromium_headless_shell-$1').replace('chrome-win64', 'chrome-headless-shell-win64').replace('chrome.exe', 'chrome-headless-shell.exe');
mkdirSync('qa-output/lighthouse', { recursive: true });
const runs = [1, 2, 3].map((i) => {
  const out = `qa-output/lighthouse/${device}-${i}.json`;
  try {
    execSync(`npx --yes lighthouse@13.9.1 ${url} --quiet ${device === 'computer' ? '--preset=desktop' : ''} --output=json --output-path=${out} --chrome-flags="--headless=new"`, { stdio: 'pipe', env: { ...process.env, CHROME_PATH: SHELL } });
  } catch (e) { if (!String(e.stderr).includes('EPERM')) throw e; }
  return JSON.parse(readFileSync(out, 'utf8'));
});
const median = (get) => runs.map(get).sort((a, b) => a - b)[1];
console.log(device, ['performance', 'accessibility', 'best-practices', 'seo'].map((c) => `${c} ${Math.round(median((r) => r.categories[c].score) * 100)}`).join(', '));
console.log(' ', ['first-contentful-paint', 'largest-contentful-paint', 'total-blocking-time', 'cumulative-layout-shift', 'total-byte-weight'].map((a) => `${a} ${Math.round(median((r) => r.audits[a].numericValue) * 1000) / 1000}`).join(', '));
for (const a of Object.values(runs[2].audits)) if (a.score !== null && a.score < 0.9 && !['informative', 'manual'].includes(a.scoreDisplayMode)) console.log('  -', a.id, a.score, a.displayValue ?? '');
