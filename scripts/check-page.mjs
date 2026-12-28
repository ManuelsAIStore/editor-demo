// node scripts/check-page.mjs [address]: accessibility (axe), menu, jump targets, mouse and finger looks, requests to other servers, cookies.
// Chromium and WebKit, 390 and 1440 px
import { AxeBuilder } from '@axe-core/playwright';
import { chromium, webkit } from '@playwright/test';
const url = process.argv[2] ?? 'http://localhost:4330/editor-demo/';
let bad = 0;
const say = (where, ok, what) => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'BAD '} ${where}: ${what}`); };
await Promise.all([chromium, webkit].map(async (type) => {
  const browser = await type.launch();
  for (const width of [390, 1440]) {
    const where = `${type.name()} ${width}`;
    const context = await browser.newContext({ viewport: { width, height: 850 }, hasTouch: width === 390, reducedMotion: 'reduce', locale: 'de-DE' });
    const page = await context.newPage();
    const others = [], errors = [];
    page.on('request', (r) => new URL(r.url()).origin !== new URL(url).origin && others.push(r.url()));
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.goto(url, { waitUntil: 'networkidle' });
    const links = await page.locator(width === 390 ? '#menu a' : '.nav a').evaluateAll((l) => l.map((a) => a.hash));
    const places = [];
    for (const hash of links) {
      if (width === 390) await page.locator('#burger').click();
      await page.locator(width === 390 ? '#menu a' : '.nav a').and(page.locator(`[href="${hash}"]`)).click();
      await page.waitForTimeout(150);
      places.push(await page.evaluate((h) => [h, Math.round(document.querySelector(h).getBoundingClientRect().top - document.querySelector('.header').getBoundingClientRect().bottom), document.getElementById('menu').hidden, Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight], hash));
    }
    say(where, places.every(([, y, shut, end]) => shut && (end || (y >= -2 && y <= 40))), `jumps ${places.map(([h, y, , end]) => h + ' ' + y + (end ? ' (page end)' : '')).join(', ')}`);
    if (width === 390) {
      await page.locator('#burger').click();
      const menu = await new AxeBuilder({ page }).analyze();
      say(where, !menu.violations.length, `axe with open menu ${menu.violations.map((v) => v.id)}`);
      await page.keyboard.press('Escape');
    }
    await page.evaluate(() => document.querySelectorAll('main details').forEach((d) => { d.removeAttribute('name'); d.open = true; }));
    const { violations } = await new AxeBuilder({ page }).analyze();
    say(where, !violations.length, `axe ${violations.map((v) => `${v.id} (${v.impact}) ${v.nodes.map((n) => n.target).slice(0, 3)}`).join('; ') || 'no findings'}`);
    const small = await page.evaluate(() => [...document.querySelectorAll('a, button, summary')].filter((e) => e.getClientRects().length && !e.closest('p') && !e.matches('.skip')).map((e) => [e.textContent.trim().slice(0, 20), e.getBoundingClientRect().height]).filter(([, h]) => h < 44));
    say(where, !small.length, `tap targets of 44 px and more ${small.join(' ')}`);
    say(where, !others.length && !(await context.cookies()).length, `nothing from other servers, no cookies ${others}`);
    say(where, !errors.length, `no errors ${errors}`);
    if (type === chromium) {
      // The look under a mouse and under a finger is the same, and differs from the look at rest
      const cdp = await context.newCDPSession(page);
      await cdp.send('DOM.enable'); await cdp.send('CSS.enable');
      const { root } = await cdp.send('DOM.getDocument', { depth: -1 });
      const { nodeIds } = await cdp.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: 'a:not(.skip), button, summary' });
      await page.addStyleTag({ content: '* { transition: none !important; }' });
      const missing = [];
      for (const nodeId of nodeIds) {
        const { object } = await cdp.send('DOM.resolveNode', { nodeId });
        const look = async (mouse, forcedPseudoClasses) => {
          await page.evaluate((m) => document.documentElement.classList.toggle('mouse', m), mouse);
          await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses });
          return (await cdp.send('Runtime.callFunctionOn', { objectId: object.objectId, returnByValue: true, functionDeclaration: 'function () { const s = getComputedStyle(this), b = getComputedStyle(this.querySelector("b") ?? this); return [s.color, s.backgroundColor, s.borderColor, b.textDecorationLine, b.textDecorationThickness, this.offsetWidth, this.offsetHeight, this.textContent.trim().slice(0, 20)].join("|"); }' })).result.value;
        };
        const rest = await look(false, []), finger = await look(false, ['active']), mouse = await look(true, ['hover']);
        if (finger !== mouse || rest === finger) missing.push(rest.split('|').at(-1) || 'menu');
      }
      say(where, !missing.length, `${nodeIds.length} links and buttons react to mouse and finger ${missing}`);
    }
    await context.close();
  }
  await browser.close();
}));
process.exitCode = bad ? 1 : 0;
