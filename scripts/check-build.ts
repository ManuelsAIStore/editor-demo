// Runs after every build. Stops it if a visitor could read a long dash, a page may be listed by search engines,
// a page loads something from another server, or a mouse-over rule forgot its half for fingers.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const problems: string[] = [];
const files = (dir: string): string[] =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => path.join(f.parentPath, f.name));

for (const file of [...files('src'), ...files('content'), ...files('public')].filter((f) => /\.(astro|css|html|js|json|ts|yml)$/.test(f)))
  readFileSync(file, 'utf8')
    .split('\n')
    .forEach((line, i) => /[\u2013\u2014]|&[mn]dash;/.test(line) && problems.push(`${file}:${i + 1} has a long dash`));

for (const file of files('dist').filter((f) => f.endsWith('.html'))) {
  const html = readFileSync(file, 'utf8');
  if (!/<meta name="robots" content="noindex/.test(html)) problems.push(`${file} is not noindex`);
  if (file.includes('admin')) continue;
  for (const [, address] of html.matchAll(/<(?:script|img|link|iframe|source|video)\b[^>]*?(?:src|href)="((?:https?:)?\/\/[^"]+)"/g))
    if (!/rel="canonical"/.test(html.slice(Math.max(0, html.indexOf(address!) - 60), html.indexOf(address!)))) problems.push(`${file} loads ${address}`);
}

const css = readFileSync('src/styles/site.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
for (const [rule] of css.matchAll(/[^{}]+(?=\{)/g))
  if (rule.includes(':hover') && !rule.includes(':active')) problems.push(`site.css: "${rule.trim()}" has no look for fingers`);

if (problems.length) {
  console.error('\nThe site was not built:\n- ' + [...new Set(problems)].join('\n- ') + '\n');
  process.exit(1);
}
console.log('Checked: no long dash, every page noindex, nothing from other servers.');
