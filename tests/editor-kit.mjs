// Opens the real editor on this computer without GitHub: "work with a local folder", where the folder is a copy inside the test browser.
// So nothing in this repository changes. Used by scripts/check-editor.mjs.
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const walk = (dir) => readdirSync(dir, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => path.join(f.parentPath, f.name).replaceAll('\\', '/'));

export async function openEditor(url, { viewport = { width: 1280, height: 900 } } = {}) {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport, locale: 'de-DE', timezoneId: 'Europe/Berlin' });
  const page = await context.newPage();
  await page.goto(url.replace(/admin\/$/, 'i/icon.svg'));
  const files = [...walk('content'), ...walk('src/assets/photos')].map((f) => [f, readFileSync(f).toString('base64')]);
  await page.evaluate(async (files) => {
    const root = await navigator.storage.getDirectory();
    const put = async (file, bytes) => {
      let dir = root;
      const parts = file.split('/');
      for (const p of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(p, { create: true });
      const w = await (await dir.getFileHandle(parts.at(-1), { create: true })).createWritable();
      await w.write(bytes);
      await w.close();
    };
    await put('.git/HEAD', 'ref: refs/heads/main\n');
    await put('.git/config', '[remote "origin"]\n\turl = https://github.com/ManuelsAIStore/editor-demo.git\n');
    for (const [f, b] of files) await put(f, Uint8Array.from(atob(b), (c) => c.charCodeAt(0)));
  }, files);
  await page.addInitScript(() => {
    window.showDirectoryPicker = () => navigator.storage.getDirectory();
    FileSystemHandle.prototype.requestPermission ??= async () => 'granted';
    FileSystemHandle.prototype.queryPermission ??= async () => 'granted';
  });
  const messages = [];
  page.on('console', (m) => m.type() === 'error' && messages.push(m.text()));
  page.on('pageerror', (e) => messages.push(String(e)));
  await page.goto(url);
  /** A file as it is in the browser's copy */
  const read = (file) => page.evaluate(async (file) => {
    let dir = await navigator.storage.getDirectory();
    const parts = file.split('/');
    for (const p of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(p);
    return (await (await dir.getFileHandle(parts.at(-1))).getFile()).text();
  }, file);
  /** The same for a picture, as bytes */
  const bytes = async (file) => Buffer.from(await page.evaluate(async (file) => {
    let dir = await navigator.storage.getDirectory();
    const parts = file.split('/');
    for (const p of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(p);
    const data = new Uint8Array(await (await (await dir.getFileHandle(parts.at(-1))).getFile()).arrayBuffer());
    let text = '';
    for (const b of data) text += String.fromCharCode(b);
    return btoa(text);
  }, file), 'base64');
  return { browser, page, read, bytes, messages };
}
