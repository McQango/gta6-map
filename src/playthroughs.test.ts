import { expect, it } from 'vitest';
import { initial, blank, matches } from './companion';
import { personal, transition, original } from './playthroughs';
import type { PersistedUserState } from './types/map';
import type { Entry } from './data/gameplay';
import { readStoredState, STORAGE_KEY } from './hooks/useMapState';
const entries = new Map<string, Entry>([
  ['g-car', { id: 'g-car', name: 'Fixture', kind: 'rare', status: 'unverified', fromChapter: 4 }],
]);
const state: PersistedUserState = {
  version: 3,
  viewMode: 'day',
  customTileUrl: '',
  overlays: { showLabels: true, showMetricGrid: false, showTileDebug: false },
  journal: { ...initial, records: { 'g-car': { ...blank, discovered: true, notes: 'private' } } },
  collectedIds: ['g-car', 'L2'],
  customPins: [],
};
it('creates a clean run without changing the shared catalogue or old save', () => {
  const fresh = transition(state, { type: 'new', name: 'Next' }, entries);
  expect(fresh.journal).toMatchObject({
    chapter: 1,
    delivered: 0,
    percent: 0,
    mission: '',
    records: {},
  });
  expect(matches(fresh.journal!, 'g-car', new Set(), entries)).toBe(false);
  expect(matches(initial, 'g-car', new Set(), entries)).toBe(true);
  const again = readStoredState({
    getItem: (key) => (key === STORAGE_KEY ? JSON.stringify(fresh) : null),
  })!;
  const previous = transition(again, { type: 'switch', id: original.id }, entries);
  expect(personal(previous)).toEqual(state);
  expect(JSON.stringify(personal(fresh))).not.toContain('private');
});
it('archives a recoverable snapshot before partial and complete resets', () => {
  for (const scope of ['Everything', 'Vehicles', 'Rare vehicles']) {
    const after = transition(state, { type: 'reset', scope }, entries);
    expect(after.collectedIds).toEqual(scope === 'Everything' ? [] : ['L2']);
    expect(after.journal?.records).toEqual({});
    const backup = after.library!.others[0];
    expect(backup.archived).toBe(true);
    const restored = transition(after, { type: 'restore', id: backup.id }, entries);
    expect(personal(transition(restored, { type: 'switch', id: backup.id }, entries))).toEqual(
      state,
    );
  }
});
it('keeps strict spoilers hidden even in all locations', () => {
  expect(
    matches(
      { ...initial, chapter: 1, view: 'All locations', spoilers: 'strict' },
      'g-car',
      new Set(),
      entries,
    ),
  ).toBe(false);
});
