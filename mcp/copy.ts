import { readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { percent, runSchema } from './query';
const [source, value, target] = process.argv.slice(2);
if (!source || !value?.trim() || !target || !process.stdin.isTTY)
  throw Error('Run interactively with source, percent and new filename.');
const raw = JSON.parse(readFileSync(source, 'utf8'));
const run = runSchema.parse(raw);
const next = percent.parse(Number(value));
const terminal = createInterface({ input: process.stdin, output: process.stdout });
const reply = await terminal.question(
  'Copy ' +
    JSON.stringify(run.playthroughName) +
    ' from ' +
    run.journal.percent +
    '% to ' +
    next +
    '%? Type COPY to confirm: ',
);
terminal.close();
if (reply === 'COPY') {
  raw.journal.percent = next;
  raw.playthroughName = run.playthroughName.slice(0, 70) + ' (copy)';
  writeFileSync(target, JSON.stringify(raw, null, 2), { flag: 'wx', mode: 0o600 });
  console.log('New file created. Import it as a separate playthrough.');
}
