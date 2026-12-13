import { expect, it } from 'vitest';
import { parseCatalogue, markers, type Entry } from './gameplay';
import { initial, matches, visible, blank, availability } from '../companion';
import { importUserStateJson } from '../hooks/useMapState';

const first: Entry = {
  id: 'g-one',
  kind: 'story',
  name: 'Fixture',
  status: 'confirmed',
  source: 'Fixture',
  conditionsKnown: true,
  coords: { gx: -123.25, gy: 49.625 },
  fromChapter: 4,
};
const second: Entry = {
  ...first,
  id: 'g-two',
  kind: 'randy',
  prerequisites: ['g-one'],
  missable: true,
  throughChapter: 5,
};
const entries = new Map([first, second].map((e) => [e.id, e]));
const catalogue = (...entries: Entry[]) => parseCatalogue({ version: 1, entries });

it('keeps progress separate when an entry moves or changes name', () => {
  const journal = { ...initial, records: { [first.id]: { ...blank, notes: 'private' } } };
  const state = importUserStateJson(
    JSON.stringify({ version: 3, collectedIds: [first.id], customPins: [], journal }),
  );
  expect(state).toMatchObject({ ok: true, state: { journal } });
  const data = catalogue({ ...first, name: 'Edited', coords: { gx: 1.5, gy: 2.25 } });
  expect(JSON.stringify(data)).not.toContain('private');
  expect(markers(data)[0]).toMatchObject({ id: first.id, coords: { gx: 1.5, gy: 2.25 } });
  expect(matches(journal, first.id, new Set([first.id]), entries)).toBe(false);
  expect(matches({ ...journal, view: 'Completed' }, first.id, new Set([first.id]), entries)).toBe(
    true,
  );
});

it('gates chapters, prerequisites and unknown availability separately', () => {
  const done = new Set<string>();
  const check = (view: string, chapter = 4) =>
    matches({ ...initial, view, chapter }, second.id, done, entries);
  expect(check('In progress')).toBe(false);
  expect(check('Available later')).toBe(true);
  expect(check('All locations')).toBe(true);
  done.add(first.id);
  expect(check('Available now')).toBe(true);
  expect(check('Missable')).toBe(true);
  expect(check('Available now', 6)).toBe(false);
  expect(matches({ ...initial, view: 'Available now' }, 'L1', done, entries)).toBe(false);
  expect(matches({ ...initial, chapter: 3 }, first.id, done, entries)).toBe(false);
  expect(
    matches(
      {
        ...initial,
        view: 'Undiscovered',
        records: { [second.id]: { ...blank, discovered: true } },
      },
      second.id,
      done,
      entries,
    ),
  ).toBe(false);
});

it('requires evidence for confirmed spawns and inherits vehicle gates', () => {
  const sight: Entry = {
    ...second,
    id: 'g-point',
    vehicleId: second.id,
    evidence: 'sighting',
    prerequisites: [],
  };
  const spawn: Entry = {
    ...sight,
    evidence: 'spawn',
    status: 'confirmed',
    source: 'test reference',
  };
  expect(() => catalogue(first, second, { ...spawn, source: undefined })).toThrow();
  expect(() => catalogue(first, second, { ...spawn, status: 'community-reported' })).toThrow();
  expect(catalogue(first, second, spawn).entries).toHaveLength(3);
  expect(availability(initial, new Set(), entries, sight.vehicleId!)).toBe('Later');
  expect(availability(initial, new Set(), new Map([...entries, [sight.id, sight]]), sight.id)).toBe(
    'Later',
  );
});

it('hides ordinary layers unless requested and respects topic switches', () => {
  const m = markers(catalogue(first))[0];
  expect(visible(initial, m, false)).toBe(false);
  expect(visible(initial, m, true)).toBe(true);
  expect(visible(initial, m, false, first)).toBe(true);
  expect(visible({ ...initial, muted: ['Story missions'] }, m, false, first)).toBe(false);
});

it('rejects duplicate IDs, dangling links, cycles, personal fields and invalid coordinates', () => {
  expect(() => catalogue(first, first)).toThrow();
  expect(() => catalogue(second)).toThrow();
  expect(() => catalogue({ ...first, prerequisites: [second.id] }, second)).toThrow();
  expect(() => catalogue({ ...first, coords: { gx: 16385, gy: 0 } })).toThrow();
  expect(() => parseCatalogue({ version: 1, entries: [{ ...first, notes: 'private' }] })).toThrow();
  expect(
    importUserStateJson(JSON.stringify({ collectedIds: [], journal: { ...initial, percent: 101 } }))
      .ok,
  ).toBe(false);
});
