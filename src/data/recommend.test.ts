import { expect, it } from 'vitest';
import { initial } from '../companion';
import { recommend, orderRoute } from './recommend';
import type { Entry } from './gameplay';
it('ranks a closing objective, ignores off-route and uncertain claims and enforces time', () => {
  const base: Entry = {
    id: 'g-a',
    kind: 'side',
    status: 'confirmed',
    source: 'Fixture',
    name: 'Test',
    duration: 10,
    conditionsKnown: true,
    coords: { gx: 0, gy: 0 },
  };
  const list: Entry[] = [
    base,
    { ...base, id: 'g-b', coords: { gx: 900, gy: 1 }, before: ['g-a'], missable: true },
    { ...base, id: 'g-far', coords: { gx: 1, gy: 500 } },
    { ...base, id: 'g-unsure', conditionsKnown: false },
  ];
  const entries = new Map(list.map((e) => [e.id, e]));
  const origin = { gx: 0, gy: 0 };
  const p = {
    ...initial,
    context: { position: origin, radius: 20, route: [origin, { gx: 1000, gy: 0 }] },
  };
  const ranked = recommend(p, new Set(), entries);
  expect(ranked.map((r) => r.id)).toEqual(['g-b', 'g-a']);
  expect(orderRoute(ranked, origin)[0].id).toBe('g-b');
  expect(
    recommend({ ...p, context: { ...p.context, minutes: 10 } }, new Set(), entries),
  ).toHaveLength(1);
  expect(recommend(p, new Set(['g-a']), entries)).toEqual([]);
});
