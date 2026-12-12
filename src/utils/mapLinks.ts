import { defaults, preset, presets } from '../visibility';
import { categories } from '../data/gameplay';
import { LANDMARK_CATEGORIES } from '../data/categories';
import { topics, views, type Companion } from '../companion';
import type { GameCoord, RealLandmark } from '../types/map';
import { ZERO_OFFSET_METERS, MAX_MAP_ZOOM } from './coords';

const controls = [
  'blank',
  'show',
  'hide',
  'pins',
  'labels',
  'sub',
  'noSub',
  'preset',
  'preview',
  'highlight',
  'pin',
  'stop',
  'center',
  'zoom',
  'enable',
  'disable',
  'q',
  'chapter',
  'availability',
  'only',
];
const keys = [...Object.keys(categories), ...LANDMARK_CATEGORIES.map((c) => c.id)];
const bounded = (x: number) => Number.isFinite(x) && Math.abs(x) <= ZERO_OFFSET_METERS;
export type Point = { coords: GameCoord; name: string; description: string };
export type Target = { id?: string; point?: Point; number?: number };
function temporary(value: string): Point | undefined {
  try {
    const p = JSON.parse(value);
    if (
      bounded(p.gx) &&
      bounded(p.gy) &&
      typeof p.name === 'string' &&
      p.name.trim() &&
      p.name.length <= 80 &&
      (p.description === undefined ||
        (typeof p.description === 'string' && p.description.length <= 300))
    )
      return {
        coords: { gx: p.gx, gy: p.gy },
        name: p.name.trim(),
        description: p.description ?? '',
      };
  } catch {
    /* Ignore just this malformed point. */
  }
}
export function readLink(search: string) {
  const params = new URLSearchParams(search);
  const csv = (key: string) =>
    params
      .getAll(key)
      .flatMap((v) => v.split(','))
      .map((v) => v.trim())
      .filter(Boolean);
  const targets: Target[] = [];
  let step = 0;
  for (const [key, value] of params) {
    if (targets.length >= 100) break;
    if (key === 'highlight' || key === 'stop' || key === 'pin') {
      if (key !== 'pin' && !value.trim().startsWith('{')) {
        for (const id of value
          .split(',')
          .map((x) => x.trim())
          .slice(0, 100 - targets.length)) {
          if (/^(L\d+|g-[a-z0-9_-]{1,64})$/.test(id))
            targets.push({ id, number: key === 'stop' ? ++step : undefined });
        }
      } else if (key !== 'highlight') {
        const point = temporary(value);
        if (point) targets.push({ point, number: key === 'stop' ? ++step : undefined });
      }
    }
  }
  const coords = csv('center').map(Number);
  const z = params.get('zoom')?.trim();
  const chapter = Number(params.get('chapter'));
  const focus = views.find(
    (v) => v.toLowerCase().replaceAll(' ', '-') === params.get('availability'),
  );
  const exit = new URLSearchParams(params);
  controls.forEach((k) => exit.delete(k));
  return {
    active: controls.some((k) => params.has(k)),
    exit: exit.size ? '?' + exit.toString() : '',
    targets,
    preset: params.get('preset') ?? '',
    show: csv('show'),
    hide: csv('hide'),
    sub: csv('sub'),
    noSub: csv('noSub'),
    blank: params.get('blank'),
    pins: params.get('pins'),
    labels: params.get('labels'),
    center:
      coords.length === 2 && coords.every(bounded) ? { gx: coords[0], gy: coords[1] } : undefined,
    zoom: z && Number(z) >= 0 && Number(z) <= MAX_MAP_ZOOM ? Number(z) : undefined,
    enable: csv('enable').filter((k) => keys.includes(k)),
    disable: csv('disable').filter((k) => keys.includes(k)),
    query: (params.get('q') ?? '').trim().slice(0, 200),
    chapter: Number.isSafeInteger(chapter) && chapter > 0 && chapter <= 9999 ? chapter : undefined,
    focus,
    only: params.get('only') === '1',
  };
}
export type LinkView = ReturnType<typeof readLink>;
export function applyLink(p: Companion, l: LinkView): Companion {
  const custom = p.presets?.find((s) => s.name === l.preset);
  if (custom) p = { ...p, ...custom.layout };
  else if (Object.hasOwn(presets, l.preset)) p = { ...p, ...preset(l.preset) };
  const v = p.visibility ?? defaults;
  const enabled = (key: string, current: boolean) =>
    !l.disable.includes(key) &&
    (l.enable.includes(key) || ((!l.only || !!l.preset || !!l.query) && current));
  return {
    ...p,
    visibility: {
      ...v,
      blank:
        l.blank !== null
          ? l.blank === '1'
          : v.blank && !l.targets.length && !l.show.length && !l.enable.length && !l.query,
      exclusive: (l.only && !l.query) || v.exclusive,
      pins: l.pins !== null ? l.pins === '1' : !l.only && v.pins,
      labels: l.labels !== null ? l.labels === '1' : v.labels,
      shown: [...l.show, ...(l.only ? [] : v.shown)].filter((id) => !l.hide.includes(id)),
      hidden: [
        ...l.hide,
        ...v.hidden.filter((id) => !l.show.includes(id) && !l.targets.some((t) => t.id === id)),
      ],
      enabled: [...l.sub, ...(l.only ? [] : v.enabled)].filter((id) => !l.noSub.includes(id)),
      disabled: [...l.noSub, ...v.disabled.filter((id) => !l.sub.includes(id))],
    },
    chapter: l.chapter ?? p.chapter,
    view: l.focus ?? (l.targets.length || l.enable.length || l.query ? 'In progress' : p.view),
    enterable: l.preset ? p.enterable : false,
    layers: LANDMARK_CATEGORIES.filter((c) => enabled(c.id, p.layers.includes(c.id))).map(
      (c) => c.id,
    ),
    muted: topics.filter(
      (name, i) => !enabled(Object.keys(categories)[i], !p.muted.includes(name)),
    ),
  };
}
export function linkTargets(link: LinkView, items: RealLandmark[]) {
  const byId = new Map(items.map((item) => [item.id, item]));
  return link.targets.flatMap((t) => {
    const item = t.id ? byId.get(t.id) : undefined;
    const point =
      t.point ??
      (item
        ? { coords: item.coords, name: item.nameEn || item.nameZh || item.id, description: '' }
        : undefined);
    return point ? [{ ...point, id: t.id, number: t.number }] : [];
  });
}
