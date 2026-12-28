// node scripts/check-editor.mjs [address of the editor] [--saves]: uses the real editor on a copy inside the test browser and prints
// what it says about wrong entries and what it writes. Nothing in this repository or on GitHub changes.
import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { schemas } from '../src/lib/schema.ts';
import { openEditor } from '../tests/editor-kit.mjs';

const url = process.argv.slice(2).find((a) => a.startsWith('http')) ?? 'http://localhost:4330/admin/';
const OUT = 'qa-output/editor';
mkdirSync(OUT, { recursive: true });

// A photo like from a phone: about 5 MB, 12 megapixels, turned by its camera data, with a place in it
const photo = `${OUT}/IMG 2031 Büro.jpg`;
const noise = await sharp({ create: { width: 4032, height: 3024, channels: 3, noise: { type: 'gaussian', mean: 128, sigma: 34 } } }).png().toBuffer();
await sharp('src/assets/photos/see-mit-bergen.webp').resize(4032, 3024, { fit: 'cover' }).composite([{ input: noise, blend: 'soft-light' }])
  .withExif({ IFD0: { Make: 'Phone' }, IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '48/1 0/1 0/1' } }).withMetadata({ orientation: 6 }).jpeg({ quality: 90 }).toFile(photo);
console.log('Photo:', (statSync(photo).size / 1e6).toFixed(1), 'MB');

const { browser, page, read, bytes } = await openEditor(url);
await page.getByRole('button', { name: /lokal/i }).first().click();
await page.getByText('Hinweisleiste').first().waitFor();
page.setDefaultTimeout(8000);
const open = async (name) => {
  await page.goto(`${url}#/collections/website`);
  await page.waitForTimeout(400);
  await page.goto(`${url}#/collections/website/entries/${name}`);
  await page.getByRole('button', { name: 'Speichern', exact: true }).waitFor();
  await page.waitForTimeout(600);
};
const save = async () => { await page.getByRole('button', { name: 'Speichern', exact: true }).click(); await page.waitForTimeout(1500); };
// The note after a save: there when something was saved, and only then
const note = () => page.locator('#bald-online').innerText({ timeout: 500 }).then((t) => t.replace(/\s+/g, ' '), () => 'none');
/** What the editor says after a save that must not work, then leave without saving */
async function refused(what, name, change) {
  await open(name);
  const before = await read(`content/${name}.json`);
  await change();
  await save();
  const texts = await page.locator('[role=alert], .validation, [aria-live], dialog[open], [role=alertdialog]').evaluateAll((l) => [...new Set(l.map((e) => e.innerText?.trim().replace(/\s+/g, ' ')).filter(Boolean))]);
  await page.screenshot({ path: `${OUT}/${what.replace(/\W+/g, '-')}.png` });
  console.log(`\n${what}: ${(await read(`content/${name}.json`)) === before ? 'not saved' : 'SAVED'}\n  ${texts.join('\n  ').slice(0, 600)}`);
  console.log('  note:', await note());
  await page.reload();
  await page.waitForTimeout(1200);
  const again = page.getByRole('button', { name: /lokal/i }).first();
  if (await again.isVisible().catch(() => false)) await again.click();
  await page.waitForTimeout(800);
  const drop = page.getByRole('button', { name: /verwerfen/i }).first();
  if (await drop.isVisible().catch(() => false)) await drop.click();
}
const text = () => page.locator('input[type=text]').last();
const dates = () => page.locator('input[type=date]');
if (!process.argv.includes('--saves')) {
await refused('long dash', 'hinweis', () => text().fill('Geschlossen vom 8. \u2013 12. Februar'));
await refused('empty text', 'hinweis', () => text().fill(''));
await refused('text too long', 'hinweis', () => text().fill('x'.repeat(121)));
await refused('no date', 'hinweis', () => dates().first().fill(''));
await refused('ends before it starts', 'hinweis', () => dates().last().fill('2027-01-05'));
}

// A save that must work: switch and dates
await open('hinweis');
await page.getByRole('switch').first().click();
await dates().first().fill('2026-12-20');
await save();
console.log('\nnotice saved:', await read('content/hinweis.json'), '\nnote:', await note());
await page.screenshot({ path: `${OUT}/note.png` });

// A new photo in a fixed place
await open('bilder');
await page.getByRole('button', { name: 'Ersetzen' }).nth(1).click();
await page.waitForTimeout(1200);
await page.screenshot({ path: `${OUT}/photo-1.png` });
const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: /Hochladen/ }).click()]);
await chooser.setFiles(photo);
await page.waitForTimeout(3000);
await page.getByRole('option', { name: /img-2031/ }).first().click();
await page.getByRole('button', { name: 'Einfügen' }).click();
await page.waitForTimeout(800);
await page.screenshot({ path: `${OUT}/photo-2.png` });
await save();
const saved = JSON.parse(await read('content/bilder.json'));
console.log('\nonly this place changed:', saved.titelbild.datei.endsWith('see-mit-bergen.webp') && saved.raum2.datei.endsWith('besprechungsraum.webp'));
const small = await bytes(saved.raum1.datei.slice(1));
writeFileSync(`${OUT}/saved.webp`, small);
const info = await sharp(small).metadata();
console.log(`\nphoto saved as ${saved.raum1.datei}: ${info.width} x ${info.height}, ${Math.round(small.length / 1000)} kB, camera data: ${info.exif ? 'STILL THERE' : 'gone'}`);

// A changed price
await open('pakete');
await page.getByRole('button', { name: 'Alle aufklappen' }).click();
await page.waitForTimeout(400);
await page.screenshot({ path: `${OUT}/price.png` });
const price = page.locator('input').filter({ visible: true }).nth(1);
console.log('\nprice field shows:', await price.inputValue());
await price.fill('95,5');
await save();
const packs = JSON.parse(await read('content/pakete.json'));
console.log('price saved:', packs.eintraege[0].preis, schemas.pakete.safeParse(packs).success ? 'passes the build check' : 'REFUSED by the build check');

// A news item without a picture
await open('neuigkeiten');
await page.getByRole('button').filter({ hasText: 'hinzufügen' }).first().click();
await page.waitForTimeout(600);
await page.screenshot({ path: `${OUT}/news.png` });
await page.getByRole('button', { name: 'Heute' }).first().click();
await page.locator('input[type=text]').filter({ visible: true }).first().fill('Neue Kollegin im Team');
await page.locator('textarea').filter({ visible: true }).first().fill('Seit Januar begrüßt Sie Frau Beispiel am Empfang.');
await save();
const news = JSON.parse(await read('content/neuigkeiten.json'));
const verdict = schemas.neuigkeiten.safeParse(news);
console.log('news saved:', JSON.stringify(news.eintraege[0]), verdict.success ? 'passes the build check' : `REFUSED by the build check: ${verdict.error.issues.map((x) => x.path.join('.') + ' ' + x.message)}`);
await browser.close();
