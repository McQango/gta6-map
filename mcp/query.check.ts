import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execute, runSchema, schemas } from './query';
import { initial } from '../src/companion';
import { parseCatalogue } from '../src/data/gameplay';
import { readLink } from '../src/utils/mapLinks';
const run = runSchema.parse({
  playthroughName: 'fixture',
  journal: { ...initial, chapter: 2, context: { position: { gx: 0, gy: 0 } } },
  collectedIds: ['g-done'],
});
const base = {
  name: 'Fixture',
  status: 'confirmed',
  source: 'Test only',
  conditionsKnown: true,
  kind: 'side',
  coords: { gx: 10, gy: 1 },
};
const data = parseCatalogue({
  version: 1,
  entries: [
    { ...base, id: 'g-now', kind: 'story' },
    { ...base, id: 'g-close', before: ['g-now'], missable: true },
    { ...base, id: 'g-future', fromChapter: 3 },
    { ...base, id: 'g-done' },
    { ...base, id: 'g-conflict', conflicts: ['fixture'] },
    { ...base, id: 'g-unknown', status: 'unverified' },
    { ...base, id: 'g-far', kind: 'randy', coords: { gx: 6000, gy: 50 } },
    { ...base, id: 'g-item', kind: 'collectible' },
  ],
});
test('search returns the named prison ahead of numbered towers', () => {
  const pin = execute('search_locations', { query: 'prison' }).view?.pins[0];
  assert.equal(pin?.item.id, 'L527');
  assert.equal(pin?.item.nameEn, 'Leonida State Prison');
});
test('route and snapshot URLs round trip through the site parser', () => {
  const { result } = execute('export_map_snapshot', { ids: ['L527', 'L914'], route: true });
  assert.ok('website' in result);
  const url = new URL(result.website!);
  assert.equal(url.searchParams.get('preview'), 'view');
  assert.deepEqual(readLink(url.search).targets, [
    { id: 'L527', number: 1 },
    { id: 'L914', number: 2 },
  ]);
});
test('inputs reject arbitrary destinations, fabricated IDs and ambiguous origins', () => {
  assert.equal(Object.keys(schemas).length, 13);
  assert.throws(() => execute('show_map', { url: 'https://example.com' }));
  assert.throws(() => execute('show_map', { ids: ['L9999999'] }));
  assert.throws(() => execute('find_nearby_activities', { position: { gx: 17400, gy: 0 } }));
  assert.throws(() => execute('find_nearby_activities', {}));
  assert.throws(() => execute('update_gameplay_progress', { completionPercent: 101 }));
});
test('private progress is optional and previews never overwrite it', () => {
  assert.deepEqual(execute('get_gameplay_progress', {}, undefined, data).result, {
    profile: 'disconnected',
    catalogueSize: 8,
  });
  const previous = run.journal.percent;
  const proposal = execute('update_gameplay_progress', { completionPercent: 75 }, run, data).result;
  assert.ok('saved' in proposal && proposal.saved === false);
  assert.equal(run.journal.percent, previous);
  const progress = execute('get_gameplay_progress', {}, run, data).result;
  assert.ok('playthrough' in progress && progress.playthrough === 'fixture');
});
test('future and completed content is excluded even with direct IDs', () => {
  for (const id of ['g-future', 'g-done'])
    assert.throws(() => execute('get_location_details', { id }, run, data));
  assert.equal(execute('get_available_missions', {}, run, data).view?.pins.length, 2);
  assert.equal(execute('find_vehicles', { kind: 'randy' }, run, data).view?.pins.length, 1);
  assert.equal(execute('find_collectibles', {}, run, data).view?.pins.length, 1);
  assert.equal(execute('get_gameplay_knowledge', {}, run, data).view?.pins.length, 6);
});
test('proximity and cutoff ranking excludes disputed and unavailable records', () => {
  assert.deepEqual(
    execute('find_nearby_activities', { radius: 100 }, run, data)
      .view?.pins.map((p) => p.item.id)
      .sort(),
    ['g-close', 'g-item', 'g-now'],
  );
  assert.equal(
    execute('get_missable_opportunities', { beforeMission: 'g-now' }, run, data).view?.pins[0].item
      .id,
    'g-close',
  );
  assert.equal(execute('plan_exploration_route', {}, run, data).view?.pins[0].item.id, 'g-close');
  assert.equal(execute('show_map', {}, run, data).view?.pins.length, 4);
});
