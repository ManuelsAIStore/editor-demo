// The content the editor changes. scripts/prepare.ts has checked and tidied it before this is built.
import made from '../generated/content.json';
import { NEWS_SHOWN } from './limits';
import type { Content } from './schema';

const content = made as unknown as Content;
export const { hinweis, sprechzeiten, pakete, fragen, bilder } = content;
export const ueberMich = content['ueber-mich'];
export const leistungen = content.leistungen.eintraege.filter((l) => l.sichtbar);
/** The newest first. On the same day the order of the editor counts. */
export const neuigkeiten = content.neuigkeiten.eintraege.toSorted((a, b) => b.datum.localeCompare(a.datum)).slice(0, NEWS_SHOWN);

export const longDate = (day: string) => new Intl.DateTimeFormat('de-DE', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(day));
/** 89 → "89 €", 89.5 → "89,50 €" */
export const euro = (price: number) =>
  new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', minimumFractionDigits: Number.isInteger(price) ? 0 : 2 }).format(price);
/** The date in Germany, as 2026-12-28 */
export const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(new Date());
