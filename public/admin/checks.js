// What a single field can't check by itself. The build checks it again (src/lib/schema.ts).
CMS.registerEventListener({
  name: 'preSave',
  handler: ({ entry }) => {
    const data = entry.get('data');
    if (data.has('von') && data.get('von') > data.get('bis')) throw new Error('Der letzte Tag liegt vor dem ersten Tag. Bitte ändern Sie eines der beiden Daten.');
  },
});
