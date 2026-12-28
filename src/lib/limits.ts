// Character limits. The editor (public/admin/config.yml) shows them, the build checks them again.
export const LIMITS = {
  hinweis: 120,
  tag: 20,
  zeiten: 40,
  zusatz: 120,
  newsTitel: 60,
  newsText: 400,
  name: 40,
  kurztext: 160,
  ueberschrift: 60,
  abschnitt: 600,
  punkt: 60,
  frage: 80,
  antwort: 400,
  einleitung: 200,
  alt: 150,
} as const;
/** So many news items are on the page, the newest first */
export const NEWS_SHOWN = 3;
