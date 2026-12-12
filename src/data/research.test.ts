import { expect, it } from 'vitest';
import { assess } from './rules';
import { mergeResearch, parseRows, coverage } from './research';
import type { Entry } from './gameplay';
const e: Entry = {
  id: 'g-first',
  name: 'Fixture',
  kind: 'story',
  status: 'confirmed',
  source: 'Test fixture',
  conditionsKnown: true,
  hours: [20, 4],
  days: ['Sunday'],
  weather: ['Rain'],
  character: 'Fixture',
  versions: ['Test'],
  anyOf: ['g-a', 'g-b'],
  before: ['g-close'],
};
it('evaluates branches, cutoff, missing conditions and midnight', () => {
  const c = { hour: 2, day: 'Sunday', weather: 'rain', character: 'Fixture', version: 'Test' };
  const done = new Set<string>();
  const test = () => assess(e, 2, c, done, new Map());
  expect(test()).toBe('Later');
  done.add('g-b');
  expect(test()).toBe('Now');
  expect(assess(e, 2, {}, done, new Map())).toBe('Unknown');
  expect(assess({ ...e, conflicts: ['disputed'] }, 2, c, done, new Map())).toBe('Unknown');
  c.hour = 4;
  expect(test()).toBe('Restricted');
  done.add('g-close');
  expect(test()).toBe('Past');
});
it('converts pixel CSV coordinates, rejects duplicates and resolves updates by ID', () => {
  const rows = parseRows(
    'id,name,kind,status,x,y,zoom,space\ng-a,"A, B",secret,unverified,512,256,0,pixel',
    true,
  );
  const results = mergeResearch(new Map(), rows, () => false);
  expect(results.entries[0].coords).toEqual({ gx: 0, gy: 8192 });
  expect(() => mergeResearch(new Map(), [...rows, ...rows], () => false)).toThrow();
  const old = new Map([['g-a', { ...rows[0], name: 'Old' }]]);
  expect(mergeResearch(old, rows, () => false).entries[0].name).toBe('Old');
  expect(mergeResearch(old, rows, () => true).entries[0].name).toBe('A, B');
  expect(coverage(results.entries).find((r) => r.count)?.status).toBe('Unverified');
});
