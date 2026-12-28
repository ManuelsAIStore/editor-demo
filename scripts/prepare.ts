// Runs before every build: checks the content files, then makes the picture sizes.
// Anything wrong stops the build, so the live site stays as it was.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { schemas, type ContentName } from '../src/lib/schema.ts';

const problems: string[] = [];
const content = {} as Record<ContentName, unknown>;
for (const name of Object.keys(schemas) as ContentName[]) {
  const file = `content/${name}.json`;
  try {
    const result = schemas[name].safeParse(JSON.parse(readFileSync(file, 'utf8')));
    if (result.success) content[name] = result.data;
    // "eintraege > 3 > titel": people count from 1
    else for (const issue of result.error.issues) problems.push(`${file}: ${issue.path.map((p) => (typeof p === 'number' ? p + 1 : p)).join(' > ') || 'der Inhalt'} ${issue.message}`);
  } catch (error) {
    problems.push(`${file}: kann nicht gelesen werden (${(error as Error).message})`);
  }
}
stopOnProblems();

// Every picture the content names, wherever it stands
const files = new Set<string>();
const collect = (value: unknown): void => {
  if (Array.isArray(value)) value.forEach(collect);
  else if (value && typeof value === 'object')
    for (const [key, inner] of Object.entries(value)) {
      if (key === 'datei') files.add(inner as string);
      else collect(inner);
    }
};
collect(content);

// Each in several widths and never wider than the largest one. Without the camera's data, such as the place it was taken
const WIDTHS = [320, 480, 800, 1280, 1920];
const LARGEST = WIDTHS.at(-1)!;
const OUT = 'public/p';
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
mkdirSync('src/generated', { recursive: true });
const made: Record<string, unknown> = {};
for (const file of files) {
  const source = path.join('.', file);
  if (!existsSync(source)) {
    problems.push(`Das Bild ${file} fehlt`);
    continue;
  }
  try {
    const bytes = readFileSync(source);
    const name = `${path.parse(file).name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40)}-${createHash('sha256').update(bytes).digest('hex').slice(0, 8)}`;
    const upright = await sharp(bytes).rotate().toBuffer({ resolveWithObject: true });
    const full = Math.min(upright.info.width, LARGEST);
    const widths: [string, number][] = [];
    for (const width of [...WIDTHS.filter((w) => w < full), full]) {
      const target = `p/${name}-${width}.webp`;
      await sharp(upright.data).resize(width).webp({ quality: 82 }).toFile(path.join('public', target));
      widths.push([target, width]);
    }
    made[file] = { src: widths.at(-1)![0], widths, width: full, height: Math.round((upright.info.height * full) / upright.info.width) };
  } catch (error) {
    problems.push(`Das Bild ${file} kann nicht gelesen werden (${(error as Error).message})`);
  }
}
stopOnProblems();
writeFileSync('src/generated/photos.json', JSON.stringify(made, null, 2) + '\n');
writeFileSync('src/generated/content.json', JSON.stringify(content, null, 2) + '\n');
console.log(`Inhalte sind in Ordnung. ${files.size} Bilder vorbereitet.`);

function stopOnProblems() {
  if (!problems.length) return;
  console.error('\nDie Website wurde nicht veröffentlicht, die bisherige bleibt online:\n- ' + problems.join('\n- ') + '\n');
  // GitHub shows these lines on the page of the failed run
  if (process.env.GITHUB_ACTIONS) for (const problem of problems) console.log(`::error title=Nicht veröffentlicht::${problem}`);
  process.exit(1);
}
