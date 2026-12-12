import Papa from 'papaparse';
import { categories, parseCatalogue, type Entry, type Catalogue } from './gameplay';
import { CRS_BASE_SIZE, ZERO_OFFSET_METERS } from '../utils/coords';
export function convert(row: Record<string, unknown>) {
  const { x, y, zoom, space, ...e } = row;
  if ([x, y, zoom, space].every((v) => v === undefined)) return e;
  if (
    e.coords !== undefined ||
    typeof x !== 'number' ||
    typeof y !== 'number' ||
    !Number.isFinite(x) ||
    !Number.isFinite(y)
  )
    throw Error('Supply numeric x and y or coords, never both.');
  if (space === 'game' && zoom === undefined) return { ...e, coords: { gx: x, gy: y } };
  if (
    space !== 'pixel' ||
    typeof zoom !== 'number' ||
    !Number.isInteger(zoom) ||
    zoom < 0 ||
    zoom > 6
  )
    throw Error('Pixel coordinates require zoom 0–6.');
  const unit = (2 * ZERO_OFFSET_METERS) / (CRS_BASE_SIZE * 2 ** zoom);
  return { ...e, coords: { gx: x * unit - ZERO_OFFSET_METERS, gy: ZERO_OFFSET_METERS - y * unit } };
}
export function parseRows(text: string, csv: boolean) {
  if (!csv) {
    const data = JSON.parse(text);
    if (
      data?.version !== 1 ||
      !Array.isArray(data.entries) ||
      Object.keys(data).some((k) => !['version', 'entries'].includes(k))
    )
      throw Error('Expected a v1 gameplay catalogue.');
    return data.entries.map(convert);
  }
  const parsed = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: 'greedy',
    delimiter: ',',
    transformHeader: (s) => s.trim(),
  });
  if (
    parsed.errors.length ||
    !parsed.data.length ||
    (parsed.meta.renamedHeaders && Object.keys(parsed.meta.renamedHeaders).length)
  )
    throw Error(parsed.errors[0]?.message ?? 'Empty CSV or duplicate headings.');
  const numeric = ['x', 'y', 'zoom', 'fromChapter', 'throughChapter', 'duration'];
  const json =
    'prerequisites anyOf before days weather hours versions aliases conflicts sourceUrls missable repeatable temporary conditionsKnown rare coords'.split(
      ' ',
    );
  return parsed.data.map((row) =>
    convert(
      Object.fromEntries(
        Object.entries(row)
          .filter(([, v]) => v.trim())
          .map(([k, v]) => [
            k,
            numeric.includes(k) ? Number(v) : json.includes(k) ? JSON.parse(v) : v.trim(),
          ]),
      ),
    ),
  );
}
export function mergeResearch(
  current: Map<string, Entry>,
  rows: Entry[],
  choose: (a: Entry, b: Entry) => boolean,
): Catalogue {
  const result = new Map(current),
    seen = new Set();
  for (const entry of rows) {
    if (!entry?.id || seen.has(entry.id))
      throw Error('Missing or duplicate ID in import: ' + entry?.id);
    seen.add(entry.id);
    const old = result.get(entry.id);
    if (old && JSON.stringify(old) !== JSON.stringify(entry) && !choose(old, entry)) continue;
    const same = [...result.values()].find(
      (v) =>
        v.id !== entry.id &&
        v.kind === entry.kind &&
        v.name.toLowerCase() === String(entry.name).toLowerCase() &&
        v.coords?.gx === entry.coords?.gx &&
        v.coords?.gy === entry.coords?.gy,
    );
    if (same)
      throw Error(
        'Possible duplicate: ' + same.id + ' / ' + entry.id + '. Resolve IDs before importing.',
      );
    result.set(entry.id, entry);
  }
  return parseCatalogue({ version: 1, entries: [...result.values()] });
}
export function coverage(entries: Entry[]) {
  return Object.entries(categories).map(([kind, name]) => {
    const rows = entries.filter((e) => e.kind === kind);
    const verified = rows.filter(
      (e) =>
        e.status === 'confirmed' &&
        e.source &&
        e.sourceUrls?.length &&
        e.verifiedAt &&
        e.conditionsKnown &&
        !e.conflicts?.length,
    );
    const status = !rows.length
      ? 'Awaiting research'
      : !verified.length
        ? 'Unverified'
        : verified.length === rows.length &&
            rows.every((e) => e.coords && e.accuracy && e.missable !== undefined)
          ? 'Complete'
          : 'Incomplete';
    return { name, status, count: rows.length, verified: verified.length };
  });
}
