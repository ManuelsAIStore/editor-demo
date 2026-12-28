// node scripts/measure-save.mjs [address]: saves through GitHub's API, like the editor does, and measures the time until the public page shows it.
// Three good saves, one that the build must refuse, then the reset by the button in GitHub Actions. About five minutes
import { execFileSync } from 'node:child_process';
const REPO = 'ManuelsAIStore/editor-demo', URL_ = process.argv[2] ?? 'https://manuelsaistore.github.io/editor-demo/';
const gh = (args, input) => execFileSync('gh', args, { encoding: 'utf8', input }).trim();
// Without a name GitHub signs with the private address of the account, and this repository is public
const WHO = { name: 'Demo', email: 'demo@example.com' };
const wait = (s) => new Promise((r) => setTimeout(r, s * 1000));
const page = async () => (await fetch(URL_)).text();
function save(file, change, message) {
  const now = JSON.parse(gh(['api', `repos/${REPO}/contents/${file}`]));
  const text = change(Buffer.from(now.content, 'base64').toString('utf8'));
  const body = JSON.stringify({ message, author: WHO, committer: WHO, sha: now.sha, branch: 'main', content: Buffer.from(text).toString('base64') });
  return JSON.parse(gh(['api', '-X', 'PUT', `repos/${REPO}/contents/${file}`, '--input', '-'], body)).commit.sha;
}
async function until(test, limit = 240) {
  const start = Date.now();
  while (Date.now() - start < limit * 1000) { if (await test()) return Math.round((Date.now() - start) / 1000); await wait(2); }
  return null;
}
for (const price of [91, 92, 93]) {
  save('content/pakete.json', (t) => t.replace(/"preis": [\d.]+/, `"preis": ${price}`), `Test: Preis ${price}`);
  console.log(`save ${price}: on the page after ${await until(async () => (await page()).includes(`>${price}\u00a0€<`))} s`);
}
const sha = save('content/fragen.json', (t) => t.replace('"Gern. Ihre', '"Gern \u2013 Ihre'), 'Test: langer Strich, muss scheitern');
let run;
await until(() => (run = JSON.parse(gh(['run', 'list', '-R', REPO, '-c', sha, '--json', 'databaseId,conclusion,url']))[0])?.conclusion);
console.log('broken save:', run.conclusion, run.url, 'page still up with the old text:', (await page()).includes('Gern. Ihre Begleitung'));
gh(['workflow', 'run', 'publish.yml', '-R', REPO, '-f', 'reset=true']);
console.log(`reset by button: start state after ${await until(async () => (await page()).includes('>89\u00a0€<'))} s`);
