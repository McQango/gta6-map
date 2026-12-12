import { expect, it } from 'vitest';
import { initial, visible } from '../companion';
import { applyLink, linkTargets, readLink } from './mapLinks';
import { defaults, display, preset } from '../visibility';
import { markers, type Entry } from '../data/gameplay';
const car: Entry = {
  id: 'g-vehicle',
  kind: 'rare',
  name: 'Test',
  status: 'unverified',
  coords: { gx: 1, gy: 2 },
};
const m = markers({ version: 1, entries: [car] })[0];
it('retains route order, rejects malformed points and leaves the saved profile unchanged', () => {
  const query = new URLSearchParams('stop=g-vehicle&only=1&chapter=2&zoom=4&center=10,-40');
  query.append('pin', 'bad');
  query.append('stop', JSON.stringify({ gx: -4.25, gy: 1, name: 'Test' }));
  const l = readLink(query.toString());
  expect(linkTargets(l, [m]).map((p) => p.number)).toEqual([1, 2]);
  expect(l.center).toEqual({ gx: 10, gy: -40 });
  expect(applyLink(initial, l).chapter).toBe(2);
  expect(initial.chapter).toBe(4);
  expect(visible(applyLink(initial, l), m, false, car)).toBe(false);
});
it('respects hidden IDs and blank maps even with explicit requests', () => {
  for (const v of [
    { ...defaults, hidden: [car.id] },
    { ...defaults, blank: true },
  ]) {
    expect(display({ ...initial, visibility: v }, car.id, car, m, true, true)).toBe(false);
  }
  expect(visible({ ...initial, ...preset('vehicles') }, m, false, car)).toBe(true);
  expect(visible({ ...initial, ...preset('collectibles') }, m, false, car)).toBe(false);
  expect(visible(applyLink(initial, readLink('enable=activities&noSub=racetrack')), m, false)).toBe(
    false,
  );
});
