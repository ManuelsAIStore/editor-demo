// What a single field can't check by itself. The build checks it again (src/lib/schema.ts).
CMS.registerEventListener({
  name: 'preSave',
  handler: ({ entry }) => {
    const data = entry.get('data');
    if (data.has('von') && data.get('von') > data.get('bis')) throw new Error('Der letzte Tag liegt vor dem ersten. Bitte ändern Sie einen der beiden Tage.');
  },
});

// After a save: building and publishing take about a minute, the note promises two to be safe.
// On a phone it stands above the editor's own message and menu.
CMS.registerEventListener({
  name: 'postSave',
  handler: () => {
    document.getElementById('bald-online')?.remove();
    const note = document.createElement('div');
    note.id = 'bald-online';
    note.setAttribute('role', 'status');
    note.style.cssText = 'position:fixed;z-index:2147483647;left:50%;bottom:' + (innerWidth < 768 ? 128 : 24) + 'px;transform:translateX(-50%);box-sizing:border-box;width:max-content;max-width:calc(100vw - 32px);display:flex;gap:12px;align-items:center;padding:8px 8px 8px 20px;border-radius:12px;background:#17443f;color:#fff;font:500 16px/1.4 system-ui,sans-serif;box-shadow:0 6px 24px #0005';
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = 'OK';
    close.style.cssText = 'flex:none;min-width:44px;min-height:44px;border:0;border-radius:8px;background:#fff2;color:inherit;font:inherit;cursor:pointer';
    close.onclick = () => note.remove();
    document.body.append(note);
    // The text comes a moment later than the box, so that screen readers read it out
    setTimeout(() => note.replaceChildren('Gespeichert. Ihre Änderung ist in etwa zwei Minuten online.', close), 100);
    setTimeout(() => note.remove(), 15000);
  },
});
