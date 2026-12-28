// Copies of the site with other content, to test it: node scripts/variant.mjs <name> ...  They live in .scratch/<name>/dist, nothing here changes.
// longest | shortest | one | ten | notice | none | photo <picture file>
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import sharp from 'sharp';
import { LIMITS as L } from '../src/lib/limits.ts';

const [, , name, file] = process.argv;
const dir = path.resolve('.scratch', name);
rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });
for (const part of ['src', 'public', 'scripts', 'package.json', 'astro.config.ts', 'tsconfig.json']) cpSync(part, path.join(dir, part), { recursive: true });
cpSync('scripts/demo-start', path.join(dir, 'content'), { recursive: true, filter: (f) => !f.includes('photos') });
symlinkSync(path.resolve('node_modules'), path.join(dir, 'node_modules'), 'junction');
const change = (part, make) => { const f = path.join(dir, 'content', `${part}.json`); writeFileSync(f, JSON.stringify(make(JSON.parse(readFileSync(f, 'utf8'))), null, 2)); };
const words = 'Selbstverständlich besprechen wir Schwangerschaftsvorsorgeuntersuchungen, Verhütungsmethoden und Wechseljahresbeschwerden in aller Ruhe miteinander. ';
/** Exactly so many characters, with the long words German has */
const long = (n) => words.repeat(9).slice(0, n).replace(/[ ,.]$/, 'n');
/** One word without a gap: the hardest case for a narrow box */
const word = (n) => 'Schwangerschaftsvorsorgeuntersuchungstermin'.repeat(3).slice(0, n);
const pic = (f) => ({ datei: `/src/assets/photos/${f}`, beschreibung: long(L.alt) });
const times = (n, make) => Array.from({ length: n }, (_, i) => make(i));

if (['longest', 'ten', 'one', 'shortest'].includes(name)) {
  const photos = path.join(dir, 'src/assets/photos');
  await sharp(path.join(photos, 'see-mit-bergen.webp')).resize(400, 3000, { fit: 'cover' }).toFile(path.join(photos, 'hoch.webp'));
  await sharp(path.join(photos, 'see-mit-bergen.webp')).resize(3000, 400, { fit: 'cover' }).toFile(path.join(photos, 'breit.webp'));
  const count = { longest: 4, ten: 10, one: 1, shortest: 2 }[name];
  const short = name === 'shortest';
  const t = (n, i) => (short ? 'A' : i % 2 ? word(Math.min(n, 60)) : long(n));
  const p = (i) => pic(i % 2 ? 'breit.webp' : 'hoch.webp');
  const parts = (n) => times(n, (i) => ({ ueberschrift: t(L.ueberschrift, i), text: short ? 'A' : long(L.abschnitt) }));
  change('hinweis', () => ({ an: true, text: short ? 'A' : long(L.hinweis), von: '2020-01-01', bis: '2099-12-31' }));
  change('sprechzeiten', () => ({ zeiten: times(count, (i) => ({ tag: t(L.tag, i), zeiten: t(L.zeiten, i) })), zusatz: short ? '' : long(L.zusatz) }));
  change('neuigkeiten', () => ({ eintraege: times(count, (i) => ({ datum: `2026-12-0${(i % 9) + 1}`, titel: t(L.newsTitel, i), text: short ? 'A' : long(L.newsText), ...(i % 3 !== 2 && { bild: p(i) }) })) }));
  change('leistungen', () => ({ eintraege: times(count, (i) => ({ sichtbar: true, name: t(L.name, i), kurztext: short ? 'A' : long(L.kurztext), bild: p(i), abschnitte: parts(short || count === 1 ? 1 : 3) })) }));
  change('pakete', () => ({ eintraege: times(count, (i) => ({ name: t(L.name, i), preis: short ? 0 : i % 2 ? 9999 : 1234.5, punkte: times(short ? 3 : 5, (k) => t(L.punkt, k)) })) }));
  change('fragen', () => ({ eintraege: times(count, (i) => ({ frage: t(L.frage, i), antwort: short ? 'A' : long(L.antwort) })) }));
  change('ueber-mich', () => ({ bild: p(count === 10 ? 1 : 0), einleitung: short ? 'A' : long(L.einleitung), abschnitte: parts(count === 10 ? 10 : 2) }));
  change('bilder', () => ({ titelbild: p(count === 10 ? 0 : 1), raum1: p(0), raum2: p(1) }));
} else if (name === 'none') for (const part of ['neuigkeiten', 'leistungen', 'pakete', 'fragen']) change(part, () => ({ eintraege: [] }));
else if (name === 'notice') change('hinweis', (h) => ({ ...h, an: true, von: '2027-02-01', bis: '2027-02-12' }));
else if (name === 'photo') {
  if (!existsSync(file)) throw new Error('Which picture?');
  cpSync(file, path.join(dir, 'src/assets/photos/phone.webp'));
  change('bilder', (b) => ({ ...b, titelbild: pic('phone.webp') }));
}
for (const command of [['scripts/prepare.ts'], ['node_modules/astro/bin/astro.mjs', 'build'], ['scripts/check-build.ts']]) execFileSync(process.execPath, command, { cwd: dir, stdio: 'pipe' });
console.log(`${name}: ready`);
