// node scripts/variant.mjs notice, then node scripts/check-notice.mjs: the notice bar one minute before and after its first and last day in Germany,
// for a visitor in Berlin and one in New York. The bar runs from 1 to 12 February 2027
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';
const server = spawn(process.execPath, ['scripts/serve.mjs', '.scratch/notice/dist', '4390']);
await new Promise((r) => setTimeout(r, 500));
const browser = await chromium.launch();
let bad = 0;
for (const timezoneId of ['Europe/Berlin', 'America/New_York'])
  for (const [time, wanted] of [['2027-01-31T23:59:00+01:00', false], ['2027-02-01T00:01:00+01:00', true], ['2027-02-12T23:59:00+01:00', true], ['2027-02-13T00:01:00+01:00', false]]) {
    const page = await browser.newPage({ timezoneId });
    await page.clock.setFixedTime(new Date(time));
    await page.goto('http://localhost:4390/editor-demo/');
    const shown = await page.locator('#hinweis').isVisible();
    if (shown !== wanted) bad++;
    console.log(shown === wanted ? 'ok  ' : 'BAD ', timezoneId, time, shown ? 'shown' : 'hidden');
    await page.close();
  }
await browser.close();
server.kill();
process.exitCode = bad ? 1 : 0;
