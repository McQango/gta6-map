import { extraKeys, validResearch, type Research } from './rules';
import bundled from './gameplay.json';
import type { GameCoord, RealLandmark } from '../types/map';

export const categories = {
  story: 'Story missions',
  side: 'Side missions',
  hidden: 'Hidden missions',
  encounter: 'Random encounters',
  missable: 'Missable activities',
  secret: 'Secrets & Easter eggs',
  rare: 'Rare vehicles',
  unique: 'Unique vehicles',
  randy: 'Randy’s requests',
  weapon: 'Hidden weapons',
  collectible: 'Collectibles',
  reward: 'Unique rewards',
};
export const vehicleKinds = ['randy', 'rare', 'unique'];
export const statuses = ['confirmed', 'community-reported', 'unverified'] as const;
export interface Entry extends Research {
  id: string;
  name: string;
  kind: keyof typeof categories;
  status: (typeof statuses)[number];
  coords?: GameCoord;
  description?: string;
  character?: string;
  fromChapter?: number;
  throughChapter?: number;
  prerequisites?: string[];
  time?: string;
  rewards?: string;
  missable?: boolean;
  source?: string;
  image?: string;
  subcategory?: string;
  vehicleId?: string;
  evidence?: 'sighting' | 'spawn';
}
export type Catalogue = { version: 1; entries: Entry[] };
export const catalogueKey = 'leonida-gameplay-v1';
const allowed =
  'id name kind status coords description character fromChapter throughChapter prerequisites time rewards missable source image subcategory vehicleId evidence'.split(
    ' ',
  );
const validId = (id: unknown) => typeof id === 'string' && /^g-[a-z0-9_-]{1,64}$/.test(id);
const string = (s: unknown) => typeof s === 'string' && s.trim().length > 0 && s.length <= 2000;
const coordinate = (v: number) => Number.isFinite(v) && Math.abs(v) <= 16384;
export function parseCatalogue(raw: unknown): Catalogue {
  const data = raw as Catalogue;
  if (
    data?.version !== 1 ||
    !Array.isArray(data.entries) ||
    Object.keys(data).some((k) => !['entries', 'version'].includes(k))
  )
    throw Error('Expected gameplay JSON version 1 with an entries array.');
  const ids = new Map<string, Entry>();
  for (const [index, e] of data.entries.entries()) {
    const invalid = () => {
      throw Error(
        'Invalid or duplicate gameplay entry #' +
          (index + 1) +
          '. Check ID, fields, evidence and coordinates.',
      );
    };
    if (
      !e ||
      !validId(e.id) ||
      !validResearch(e) ||
      ids.has(e.id) ||
      !string(e.name) ||
      typeof e.kind !== 'string' ||
      !Object.hasOwn(categories, e.kind) ||
      !statuses.includes(e.status) ||
      Object.keys(e).some((k) => !allowed.includes(k) && !extraKeys.includes(k))
    )
      invalid();
    for (const value of [e.description, e.character, e.rewards, e.time, e.source])
      if (value !== undefined && !string(value)) invalid();
    if (
      e.subcategory !== undefined &&
      (!string(e.subcategory) || !/^[-a-z0-9_]{1,60}$/.test(e.subcategory))
    )
      invalid();
    if (e.status === 'confirmed' && !string(e.source)) invalid();
    if (
      e.image !== undefined &&
      (!string(e.image) || !/^https:\/\//i.test(e.image) || !URL.canParse(e.image))
    )
      invalid();
    if (
      e.coords !== undefined &&
      (!e.coords ||
        !coordinate(e.coords.gx) ||
        !coordinate(e.coords.gy) ||
        Object.keys(e.coords).length !== 2)
    )
      invalid();
    for (const n of [e.fromChapter, e.throughChapter])
      if (n !== undefined && (!Number.isSafeInteger(n) || n < 1)) invalid();
    if (e.fromChapter && e.throughChapter && e.fromChapter > e.throughChapter) invalid();
    if (e.missable !== undefined && typeof e.missable !== 'boolean') invalid();
    if (
      e.prerequisites !== undefined &&
      (!Array.isArray(e.prerequisites) || !e.prerequisites.every(validId))
    )
      invalid();
    if (e.vehicleId !== undefined || e.evidence !== undefined) {
      if (
        !validId(e.vehicleId) ||
        !e.coords ||
        !vehicleKinds.includes(e.kind) ||
        (e.evidence !== 'sighting' && e.evidence !== 'spawn') ||
        (e.evidence === 'spawn' && e.status !== 'confirmed')
      )
        invalid();
    }
    ids.set(e.id, e);
  }
  const visited = new Set<string>(),
    pending = new Set<string>();
  function check(id: string) {
    if (visited.has(id)) return;
    const e = ids.get(id);
    if (!e || pending.has(id)) throw Error('Missing or circular dependency: ' + id);
    pending.add(id);
    if (e.vehicleId) {
      const parent = ids.get(e.vehicleId);
      if (!parent || parent.kind !== e.kind || parent.vehicleId)
        throw Error('Invalid vehicle link: ' + id);
      check(e.vehicleId);
    }
    if (e.objectiveId) {
      const parent = ids.get(e.objectiveId);
      if (!parent || parent.kind !== e.kind || parent.objectiveId || parent.vehicleId)
        throw Error('Invalid objective link: ' + id);
      check(e.objectiveId);
    }
    for (const next of e.before ?? [])
      if (next === id || !ids.has(next)) throw Error('Unknown cutoff: ' + next);
    for (const pre of [...(e.prerequisites ?? []), ...(e.anyOf ?? [])]) check(pre);
    pending.delete(id);
    visited.add(id);
  }
  ids.forEach((e) => check(e.id));
  return data;
}
export const baseline = parseCatalogue(bundled);
export function readCatalogue() {
  try {
    const saved = localStorage.getItem(catalogueKey);
    return saved ? parseCatalogue(JSON.parse(saved)) : baseline;
  } catch {
    return baseline;
  }
}
export function markers(data: Catalogue): RealLandmark[] {
  return data.entries.flatMap((e): RealLandmark[] =>
    e.coords
      ? [
          {
            id: e.id,
            nameEn: e.name,
            nameZh: e.name,
            rawTitle: [e.name, e.street, e.business, e.neighbourhood, ...(e.aliases ?? [])]
              .filter(Boolean)
              .join(' '),
            isNamed: true,
            isEnterable: false,
            isUnconfirmed: e.status !== 'confirmed',
            areaEn: categories[e.kind],
            areaZh: categories[e.kind],
            districtEn: e.status,
            districtZh: e.status,
            coords: e.coords,
            category: 'activities',
            blipType: vehicleKinds.includes(e.kind) ? 'racetrack' : 'event',
            lodPriority: 1,
            tags: [],
          },
        ]
      : [],
  );
}
