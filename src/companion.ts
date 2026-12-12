import {display,validPreset,validVisibility,type Visibility,type Preset} from './visibility'
import { categories, type Entry } from './data/gameplay';
import { CORE_GAME_CATEGORIES } from './data/categories';
import type { LandmarkCategory, RealLandmark } from './types/map';

export const topics: string[] = Object.values(categories);
export const views = [
  'In progress',
  'Available now',
  'Completed',
  'Undiscovered',
  'Missable',
  'Available later',
  'All locations',
];
export const stages = ['Unknown', 'Available now', 'Available later'];
export type Activity = {
  owned?: boolean;
  topic: string;
  stage: string;
  chapter: number;
  discovered: boolean;
  missable: boolean;
  notes: string;
};
export const blank: Activity = {
  topic: '',
  stage: 'Unknown',
  chapter: 0,
  discovered: false,
  missable: false,
  notes: '',
};
export interface Companion {
  visibility?:Visibility
  presets?:Preset[]
  spoilers?: 'standard' | 'strict' | 'off';
  chapter: number;
  percent: number;
  mission: string;
  delivered: number;
  total: number;
  confirmed: boolean;
  records: Record<string, Activity>;
  layers: LandmarkCategory[];
  muted: string[];
  view: string;
  enterable: boolean;
}
export const initial: Companion = {
  chapter: 4,
  percent: 72.3,
  mission: 'Making Gainz',
  delivered: 16,
  total: 22,
  confirmed: false,
  records: {},
  layers: [],
  muted: [],
  view: views[0],
  enterable: false,
};
export type JournalProps = { journal: Companion; update: (patch: Partial<Companion>) => void };

const count = (n: number) => Number.isSafeInteger(n) && n >= 0;
const flag = (x: unknown) => typeof x === 'boolean';
const line = (x: unknown) => typeof x === 'string' && x.length <= 1000;
export function validJournal(raw: unknown): raw is Companion {
  if (!raw || typeof raw !== 'object') return false;
  const p = raw as Companion;
  return (
    (!p.spoilers || ['standard', 'strict', 'off'].includes(p.spoilers)) &&
    (p.visibility===undefined||validVisibility(p.visibility))&&
    (p.presets===undefined||Array.isArray(p.presets)&&p.presets.every(s=>validPreset(s,views)))&&
    count(p.chapter) &&
    p.chapter > 0 &&
    Number.isFinite(p.percent) &&
    p.percent >= 0 &&
    p.percent <= 100 &&
    line(p.mission) &&
    count(p.delivered) &&
    count(p.total) &&
    p.total > 0 &&
    p.delivered <= p.total &&
    flag(p.confirmed) &&
    flag(p.enterable) &&
    views.includes(p.view) &&
    Array.isArray(p.layers) &&
    p.layers.every((x) => x === 'world_buildings' || CORE_GAME_CATEGORIES.includes(x)) &&
    Array.isArray(p.muted) &&
    p.muted.every((x) => topics.includes(x)) &&
    !!p.records &&
    typeof p.records === 'object' &&
    !Array.isArray(p.records) &&
    Object.entries(p.records).every(
      ([id, a]) =>
        /^(L\d+|g-[a-z0-9_-]{1,64})$/.test(id) &&
        a &&
        [...topics, ''].includes(a.topic) &&
        stages.includes(a.stage) &&
        count(a.chapter) &&
        flag(a.discovered) &&
        (a.owned === undefined || flag(a.owned)) &&
        flag(a.missable) &&
        line(a.notes),
    )
  );
}

export function availability(
  p: Companion,
  done: Set<string>,
  entries: Map<string, Entry>,
  id: string,
): string {
  const a = p.records[id],
    e = entries.get(id);
  if (e?.vehicleId) {
    const parent = availability(p, done, entries, e.vehicleId);
    if (parent === 'Later' || parent === 'Past') return parent;
  }
  if (
    a?.stage === 'Available later' ||
    (a?.chapter ?? 0) > p.chapter ||
    (e?.fromChapter ?? 0) > p.chapter ||
    e?.prerequisites?.some((pre) => !done.has(pre))
  )
    return 'Later';
  if (e?.throughChapter && e.throughChapter < p.chapter) return 'Past';
  if (
    a?.stage === 'Available now' ||
    a?.chapter ||
    e?.fromChapter ||
    e?.throughChapter ||
    e?.prerequisites?.length
  )
    return 'Now';
  return 'Unknown';
}
export function matches(p: Companion, id: string, done: Set<string>, entries: Map<string, Entry>) {
  const a = p.records[id],
    e = entries.get(id);
  const state = availability(p, done, entries, id);
  if (
    p.spoilers === 'strict' &&
    (state === 'Later' ||
      (state === 'Unknown' && (e?.kind === 'story' || a?.topic === 'Story missions')))
  )
    return false;
  switch (p.view) {
    case 'All locations':
      return true;
    case 'Completed':
      return done.has(id);
    case 'Available later':
      return state === 'Later' && !done.has(id);
  }
  if (done.has(id) || (state === 'Later' && !(p.spoilers === 'off' && p.view === 'In progress')))
    return false;
  switch (p.view) {
    case 'Available now':
      return state === 'Now';
    case 'Undiscovered':
      return !a?.discovered;
    case 'Missable':
      return !!(
        a?.missable ||
        a?.topic === 'Missable activities' ||
        e?.missable ||
        e?.kind === 'missable'
      );
    default:
      return state !== 'Past';
  }
}
export function visible(p: Companion, item: RealLandmark, searching: boolean, entry?: Entry) {
  return display(p,item.id,entry,item,searching)
}
export interface GuideProps extends JournalProps {
  linkedChapter?: number;
  entries: Map<string, Entry>;
  done: Set<string>;
  toggle: (id: string) => void;
  replace: (data: import('./data/gameplay').Catalogue) => void;
}
