import type { Entry } from './gameplay';
import type { GameCoord } from '../types/map';
export interface Research {
  aliases?: string[];
  street?: string;
  neighbourhood?: string;
  business?: string;
  objectiveId?: string;
  anyOf?: string[];
  before?: string[];
  days?: string[];
  weather?: string[];
  hours?: [number, number];
  versions?: string[];
  duration?: number;
  repeatable?: boolean;
  temporary?: boolean;
  rare?: boolean;
  conditionsKnown?: boolean;
  accuracy?: 'exact' | 'approximate';
  verifiedAt?: string;
  sourceUrls?: string[];
  evidenceNotes?: string;
  conflicts?: string[];
  license?: string;
  spawnConditions?: string;
}
export const extraKeys =
  'aliases street neighbourhood business objectiveId anyOf before days weather hours versions duration repeatable temporary rare conditionsKnown accuracy verifiedAt sourceUrls evidenceNotes conflicts license spawnConditions'.split(
    ' ',
  );
export type Context = {
  character?: string;
  day?: string;
  hour?: number;
  weather?: string;
  version?: string;
  minutes?: number;
  radius?: number;
  position?: GameCoord;
  route?: GameCoord[];
};
export const validPoint = (p: GameCoord) =>
  !!p && [p.gx, p.gy].every((n) => Number.isFinite(n) && Math.abs(n) <= 16384);
export const validHour = (n: number) => Number.isFinite(n) && n >= 0 && n < 24;
export const link = (s: string) =>
  typeof s === 'string' && /^https?:\/\//i.test(s) && URL.canParse(s);
const line = (s: unknown) => typeof s === 'string' && !!s.trim() && s.length < 2001;
const list = (a: string[]) => Array.isArray(a) && a.length > 0 && a.every(line);
export function validContext(c: Context) {
  return (
    !!c &&
    [c.day, c.character, c.weather, c.version].every((x) => x === undefined || line(x)) &&
    (c.hour === undefined || validHour(c.hour)) &&
    [c.radius, c.minutes].every((v) => v === undefined || (Number.isFinite(v) && v > 0)) &&
    (!c.position || validPoint(c.position)) &&
    (c.route === undefined || (Array.isArray(c.route) && c.route.every(validPoint)))
  );
}
export function validResearch(e: Entry) {
  return (
    [
      e.street,
      e.neighbourhood,
      e.business,
      e.license,
      e.spawnConditions,
      e.evidenceNotes,
      e.objectiveId,
    ].every((s) => s === undefined || line(s)) &&
    [e.aliases, e.anyOf, e.before, e.days, e.weather, e.versions, e.conflicts, e.sourceUrls].every(
      (v) => v === undefined || list(v),
    ) &&
    (e.sourceUrls === undefined || e.sourceUrls.every(link)) &&
    [e.repeatable, e.temporary, e.rare, e.conditionsKnown].every(
      (b) => b === undefined || typeof b === 'boolean',
    ) &&
    (e.duration === undefined || (Number.isFinite(e.duration) && e.duration > 0)) &&
    (e.accuracy === undefined || ['exact', 'approximate'].includes(e.accuracy)) &&
    (e.hours === undefined ||
      (Array.isArray(e.hours) &&
        e.hours.length === 2 &&
        e.hours.every(validHour) &&
        e.hours[0] !== e.hours[1])) &&
    (e.verifiedAt === undefined ||
      (typeof e.verifiedAt === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(e.verifiedAt) &&
        Number.isFinite(Date.parse(e.verifiedAt)) &&
        new Date(e.verifiedAt).toISOString().startsWith(e.verifiedAt) &&
        Date.parse(e.verifiedAt) <= Date.now())) &&
    (!e.objectiveId || (!!e.coords && !e.vehicleId))
  );
}
export type Result = 'Later' | 'Past' | 'Now' | 'Unknown' | 'Restricted';
const includes = (a: string[], v: string) => a.some((s) => s.toLowerCase() === v.toLowerCase());
export function assess(
  e: Entry,
  chapter: number,
  c: Context,
  done: Set<string>,
  entries: Map<string, Entry>,
): Result {
  const parentId = e.objectiveId ?? e.vehicleId;
  const parent = parentId ? entries.get(parentId) : undefined;
  const inherited = parent ? assess(parent, chapter, c, done, entries) : undefined;
  if (
    inherited === 'Past' ||
    e.before?.some((id) => done.has(id)) ||
    (e.throughChapter ?? Infinity) < chapter
  )
    return 'Past';
  if (
    inherited === 'Later' ||
    (e.fromChapter ?? 0) > chapter ||
    e.prerequisites?.some((id) => !done.has(id)) ||
    (e.anyOf && !e.anyOf.some((id) => done.has(id)))
  )
    return 'Later';
  let unknown =
    inherited === 'Unknown' ||
    e.status !== 'confirmed' ||
    !e.conditionsKnown ||
    !!e.conflicts?.length ||
    (!!e.time && !e.hours);
  if (inherited === 'Restricted') return 'Restricted';
  const checks: [string[] | undefined, string | undefined][] = [
    [e.character ? [e.character] : undefined, c.character],
    [e.days, c.day],
    [e.weather, c.weather],
    [e.versions, c.version],
  ];
  for (const [required, actual] of checks) {
    if (!required) continue;
    if (!actual) unknown = true;
    else if (!includes(required, actual)) return 'Restricted';
  }
  if (e.hours) {
    const [start, end] = e.hours,
      t = c.hour;
    if (t === undefined) unknown = true;
    else if (!(start < end ? t >= start && t < end : t >= start || t < end)) return 'Restricted';
  }
  return unknown ? 'Unknown' : 'Now';
}
export function describe(e: Entry) {
  return (
    [
      e.fromChapter && 'From chapter ' + e.fromChapter,
      e.throughChapter && 'Through chapter ' + e.throughChapter,
      e.character,
      e.hours?.join('–'),
      e.time,
      e.days?.join('/'),
      e.weather?.join('/'),
      e.versions?.join('/'),
      e.prerequisites && 'Requires ' + e.prerequisites.join(', '),
      e.anyOf && 'Any of ' + e.anyOf.join(', '),
      e.before && 'Before ' + e.before.join(', '),
      e.spawnConditions,
      e.repeatable && 'Repeatable',
      e.temporary && 'Temporary',
    ]
      .filter(Boolean)
      .join(' · ') || (e.conditionsKnown ? 'No recorded restrictions' : 'Conditions unknown')
  );
}
