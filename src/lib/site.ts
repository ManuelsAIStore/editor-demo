/** An address inside the site. On GitHub Pages the site lives in a folder, on its own domain it doesn't. */
export const link = (path: string) => `${import.meta.env.BASE_URL.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;

export const PRACTICE = {
  name: 'Musterpraxis',
  doctor: 'Dr.\u00a0med. Maria\u00a0Muster',
  street: 'Musterstraße 12',
  town: '00000 Musterstadt',
  // From the numbers the Bundesnetzagentur keeps free for films and examples
  phone: '030 23125 014',
  phoneLink: 'tel:+493023125014',
  email: 'praxis@example.com',
} as const;
