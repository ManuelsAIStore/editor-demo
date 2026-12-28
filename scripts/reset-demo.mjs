// npm run reset-demo: puts all content and pictures back to the start state and publishes that.
// It takes what the editor has saved from GitHub first, so nothing gets stuck. With --no-push it only changes the files here.
import { execFileSync } from 'node:child_process';
import { cpSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
const START = 'scripts/demo-start';
const PHOTOS = 'src/assets/photos';
const push = !process.argv.includes('--no-push');
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
if (push) {
  const other = git('status', '--porcelain').split('\n').filter((l) => l && !/ "?(content|src\/assets\/photos)\//.test(l));
  if (other.length) throw new Error(`Other files have changed, please save them first:\n${other.join('\n')}`);
  git('checkout', '--', 'content', PHOTOS);
  git('pull', '--rebase');
}
for (const f of readdirSync('content')) rmSync(path.join('content', f));
for (const f of readdirSync(PHOTOS)) rmSync(path.join(PHOTOS, f));
for (const f of readdirSync(START).filter((f) => f.endsWith('.json'))) cpSync(path.join(START, f), path.join('content', f));
cpSync(path.join(START, 'photos'), PHOTOS, { recursive: true });
git('add', '-A', 'content', PHOTOS);
if (!git('diff', '--cached', '--name-only', '--', 'content', PHOTOS)) console.log('The demo is already in its start state.');
else if (push) {
  git('commit', '-m', 'Demo zurückgesetzt', '--', 'content', PHOTOS);
  git('push');
  console.log('Reset and sent to GitHub. The site shows it in about a minute. Reload the editor if it is open.');
} else console.log('Reset, not published.');
