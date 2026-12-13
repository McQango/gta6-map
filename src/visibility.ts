import { categories, type Entry } from './data/gameplay';
import { ALL_BLIP_ICON_TYPES, LANDMARK_CATEGORIES } from './data/categories';
import type { Companion } from './companion';
import type { RealLandmark } from './types/map';

export const defaults = {
  blank: false,
  exclusive: false,
  pins: true,
  labels: true,
  hidden: [] as string[],
  shown: [] as string[],
  disabled: [] as string[],
  enabled: [] as string[],
};
export type Visibility = typeof defaults;
export type Layout = Pick<Companion, 'view' | 'muted' | 'layers' | 'enterable' | 'visibility'>;
export interface Preset {
  name: string;
  layout: Layout;
}
export const presets: Record<string, string> = {
  objectives: 'Current objectives',
  vehicles: 'Vehicle hunting',
  completionist: 'Completionist gameplay',
  missable: 'Missable opportunities',
  collectibles: 'Collectibles',
  discoveries: 'Hidden discoveries',
};
export function preset(key: string): Layout {
  const include: Record<string, string[]> = {
    objectives: ['story', 'side', 'encounter', 'missable'],
    vehicles: ['rare', 'unique', 'randy'],
    collectibles: ['collectible'],
    discoveries: ['hidden', 'secret', 'weapon', 'reward'],
  };
  const kinds = include[key];
  return {
    view: key === 'missable' ? 'Missable' : key === 'discoveries' ? 'Undiscovered' : 'In progress',
    enterable: false,
    layers: [],
    muted: kinds
      ? Object.entries(categories)
          .filter(([k]) => !kinds.includes(k))
          .map(([, v]) => v)
      : [],
    visibility: { ...defaults, exclusive: key !== 'default', pins: key === 'default' },
  };
}
export function layout(p: Companion): Layout {
  const { view, enterable, layers, muted, visibility } = p;
  return { view, enterable, layers, muted, visibility: visibility ?? defaults };
}
export function validVisibility(v: Visibility) {
  return (
    !!v &&
    ['blank', 'exclusive', 'pins', 'labels'].every(
      (k) => typeof v[k as keyof Visibility] === 'boolean',
    ) &&
    [v.hidden, v.shown, v.disabled, v.enabled].every(
      (list) => Array.isArray(list) && list.every((x) => typeof x === 'string' && x.length <= 100),
    )
  );
}
export function validPreset(p: Preset, views: string[]) {
  return (
    !!p &&
    typeof p.name === 'string' &&
    p.name.length <= 80 &&
    !!p.layout &&
    views.includes(p.layout.view) &&
    typeof p.layout.enterable === 'boolean' &&
    Array.isArray(p.layout.layers) &&
    p.layout.layers.every((id) => LANDMARK_CATEGORIES.some((c) => c.id === id)) &&
    Array.isArray(p.layout.muted) &&
    p.layout.muted.every((t) => Object.values(categories).includes(t)) &&
    !!p.layout.visibility &&
    validVisibility(p.layout.visibility)
  );
}
export const typesFor = (entries: Map<string, Entry>) =>
  Array.from(
    new Set<string>([
      ...ALL_BLIP_ICON_TYPES,
      ...Array.from(entries.values(), (e) => e.subcategory ?? '').filter(Boolean),
    ]),
  );
export function display(
  p: Companion,
  id: string,
  entry?: Entry,
  item?: RealLandmark,
  search = false,
  highlight = false,
) {
  const v = p.visibility ?? defaults;
  if (v.blank || v.hidden.includes(id)) return false;
  if (v.shown.includes(id) || highlight) return true;
  const sub = entry ? entry.subcategory : item?.blipType;
  if (sub && v.disabled.includes(sub)) return false;
  if (sub && v.enabled.includes(sub)) return true;
  const a = p.records[id];
  const topic = entry ? categories[entry.kind] : a?.topic;
  if (topic) return !p.muted.includes(topic);
  if (!item) return false;
  if (v.exclusive) return p.layers.includes(item.category);
  return (
    p.view === 'All locations' ||
    p.view === 'Completed' ||
    search ||
    !!a ||
    p.layers.includes(item.category)
  );
}
export function setFlag(list: string[], value: string, yes: boolean) {
  return yes ? [...new Set([...list, value])] : list.filter((v) => v !== value);
}
