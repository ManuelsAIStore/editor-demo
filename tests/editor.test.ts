// The editor's limits and the build's limits must be the same, and every field needs a label and a hint.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parse } from 'yaml';
import { LIMITS as L } from '../src/lib/limits.ts';
import { schemas, type ContentName } from '../src/lib/schema.ts';

interface Field { name: string; widget?: string; required?: boolean; label?: string; hint?: string; maxlength?: number; pattern?: string[]; min?: number; max?: number; fields?: Field[]; field?: Field }
const config = parse(readFileSync('public/admin/config.yml', 'utf8'));
const files: { name: string; file: string; fields: Field[] }[] = config.collections[0].files;
const names = Object.keys(schemas) as ContentName[];
const read = (name: string, dir = 'scripts/demo-start') => JSON.parse(readFileSync(`${dir}/${name}.json`, 'utf8'));

const limits: Record<string, number> = {
  'hinweis.text': L.hinweis,
  'sprechzeiten.zeiten.tag': L.tag,
  'sprechzeiten.zeiten.zeiten': L.zeiten,
  'sprechzeiten.zusatz': L.zusatz,
  'neuigkeiten.eintraege.titel': L.newsTitel,
  'neuigkeiten.eintraege.text': L.newsText,
  'leistungen.eintraege.name': L.name,
  'leistungen.eintraege.kurztext': L.kurztext,
  'leistungen.eintraege.abschnitte.ueberschrift': L.ueberschrift,
  'leistungen.eintraege.abschnitte.text': L.abschnitt,
  'pakete.eintraege.name': L.name,
  'pakete.eintraege.punkte.punkt': L.punkt,
  'fragen.eintraege.frage': L.frage,
  'fragen.eintraege.antwort': L.antwort,
  'ueber-mich.einleitung': L.einleitung,
  'ueber-mich.abschnitte.ueberschrift': L.ueberschrift,
  'ueber-mich.abschnitte.text': L.abschnitt,
};
for (const place of ['neuigkeiten.eintraege.bild', 'leistungen.eintraege.bild', 'ueber-mich.bild', 'bilder.titelbild', 'bilder.raum1', 'bilder.raum2']) limits[`${place}.beschreibung`] = L.alt;

test('the editor has every content file and nothing else', () => {
  assert.deepEqual(files.map((f) => f.name).sort(), [...names].sort());
  for (const f of files) assert.equal(f.file, `content/${f.name}.json`);
});

test('every field has a label, a hint and the same limit as the build, every text refuses a long dash', () => {
  const found: Record<string, number> = {};
  const walk = (fields: Field[], at: string) => {
    for (const f of fields) {
      const key = `${at}.${f.name}`;
      assert.ok(f.label && f.hint, `${key} has no label or hint`);
      if (f.maxlength) found[key] = f.maxlength;
      if (f.widget === 'string' || f.widget === 'text') {
        assert.ok(f.maxlength, `${key} has no limit`);
        const pattern = new RegExp(f.pattern![0]!);
        assert.ok(pattern.test('Montag bis\nFreitag') && !pattern.test('8 \u2013 12') && !pattern.test('8\u201412') && !pattern.test('  '), key);
      }
      walk(f.fields ?? (f.field ? [f.field] : []), key);
    }
  };
  for (const f of files) walk(f.fields, f.name);
  assert.deepEqual(found, limits);
});

test('the start state and the content as it is now pass', () => {
  for (const name of names) for (const dir of ['content', 'scripts/demo-start']) assert.ok(schemas[name].safeParse(read(name, dir)).success, `${dir} ${name}`);
});

const broken: [ContentName, string, (c: any) => void][] = [
  ['hinweis', 'no text', (c) => (c.text = '')],
  ['hinweis', 'no first day', (c) => (c.von = '')],
  ['hinweis', 'ends before it starts', (c) => (c.bis = '2027-01-01')],
  ['sprechzeiten', 'a tag that is too long', (c) => (c.zeiten[0].tag = 'x'.repeat(21))],
  ['sprechzeiten', 'no entry', (c) => (c.zeiten = [])],
  ['neuigkeiten', 'a day that does not exist', (c) => (c.eintraege[0].datum = '2027-02-30')],
  ['neuigkeiten', 'a long dash', (c) => (c.eintraege[0].text = 'Ja \u2013 immer')],
  ['neuigkeiten', 'a picture without a sentence', (c) => (c.eintraege[1].bild.beschreibung = '')],
  ['leistungen', 'only spaces', (c) => (c.eintraege[0].name = '  ')],
  ['leistungen', 'no section', (c) => (c.eintraege[0].abschnitte = [])],
  ['pakete', 'a price as text', (c) => (c.eintraege[0].preis = '89')],
  ['pakete', 'two points', (c) => c.eintraege[0].punkte.splice(2)],
  ['pakete', 'six points', (c) => (c.eintraege[0].punkte = Array(6).fill('Punkt'))],
  ['fragen', 'an unknown field', (c) => (c.eintraege[0].extra = 'x')],
  ['ueber-mich', 'a section that is too long', (c) => (c.abschnitte[0].text = 'x'.repeat(601))],
  ['bilder', 'no picture', (c) => (c.titelbild.datei = '')],
];
for (const [name, what, change] of broken)
  test(`the build refuses ${name}: ${what}`, () => {
    const content = read(name);
    change(content);
    assert.equal(schemas[name].safeParse(content).success, false);
  });
test('optional things may be missing', () => {
  for (const zusatz of [undefined, null, '']) assert.ok(schemas.sprechzeiten.safeParse({ ...read('sprechzeiten'), zusatz }).success);
  for (const name of ['neuigkeiten', 'leistungen', 'pakete', 'fragen'] as const) assert.ok(schemas[name].safeParse({ eintraege: [] }).success);
});
