// What the content files must look like. Used by the build only (scripts/prepare.ts), never sent to visitors.
// The messages are German: they stand in the build log that the owner of the site may read.
import { z } from 'zod';
import { LIMITS } from './limits.ts';

z.config(z.locales.de());

const text = (max: number) =>
  z
    .string('fehlt')
    .trim()
    .min(1, 'ist leer')
    .max(max, `ist länger als ${max} Zeichen`)
    .refine((s) => !/[\u2013\u2014]/.test(s), 'enthält einen Gedankenstrich: bitte ein Komma, einen Punkt oder „bis“ nehmen');
// The editor writes an empty field as "", null or not at all
const optional = <T extends z.ZodType>(type: T) => z.union([z.literal(''), z.null(), type]).optional();
const date = z
  .string('fehlt')
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'ist kein Datum')
  .refine((s) => !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s), 'gibt es im Kalender nicht');
const photo = z.strictObject({
  datei: z.string('fehlt').regex(/^\/src\/assets\/photos\/[^/]+$/, 'ist kein Bild aus dem Bilderordner'),
  beschreibung: text(LIMITS.alt),
});
const sections = z.array(z.strictObject({ ueberschrift: text(LIMITS.ueberschrift), text: text(LIMITS.abschnitt) })).min(1, 'braucht mindestens einen Abschnitt');

export const schemas = {
  hinweis: z
    .strictObject({ an: z.boolean(), text: text(LIMITS.hinweis), von: date, bis: date })
    .refine((n) => n.von <= n.bis, 'ist nicht richtig: Der letzte Tag liegt vor dem ersten'),
  sprechzeiten: z.strictObject({
    zeiten: z.array(z.strictObject({ tag: text(LIMITS.tag), zeiten: text(LIMITS.zeiten) })).min(1, 'braucht mindestens einen Eintrag'),
    zusatz: optional(text(LIMITS.zusatz)),
  }),
  neuigkeiten: z.strictObject({
    eintraege: z.array(z.strictObject({ datum: date, titel: text(LIMITS.newsTitel), text: text(LIMITS.newsText), bild: photo.nullish() })),
  }),
  leistungen: z.strictObject({
    eintraege: z.array(z.strictObject({ sichtbar: z.boolean(), name: text(LIMITS.name), kurztext: text(LIMITS.kurztext), bild: photo, abschnitte: sections })),
  }),
  pakete: z.strictObject({
    eintraege: z.array(
      z.strictObject({
        name: text(LIMITS.name),
        preis: z.number('ist keine Zahl').min(0, 'ist kleiner als 0').max(9999, 'ist größer als 9999').multipleOf(0.01, 'hat mehr als zwei Stellen hinter dem Komma'),
        punkte: z.array(text(LIMITS.punkt)).min(3, 'braucht mindestens 3 Punkte').max(5, 'hat mehr als 5 Punkte'),
      }),
    ),
  }),
  fragen: z.strictObject({ eintraege: z.array(z.strictObject({ frage: text(LIMITS.frage), antwort: text(LIMITS.antwort) })) }),
  'ueber-mich': z.strictObject({ bild: photo, einleitung: text(LIMITS.einleitung), abschnitte: sections }),
  bilder: z.strictObject({ titelbild: photo, raum1: photo, raum2: photo }),
};

export type ContentName = keyof typeof schemas;
export type Content = { [K in ContentName]: z.infer<(typeof schemas)[K]> };
export type Photo = z.infer<typeof photo>;
