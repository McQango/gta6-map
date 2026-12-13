import { initial } from './companion';
import { categories, vehicleKinds, type Entry } from './data/gameplay';
import type { PersistedUserState as State } from './types/map';
export interface Run {
  id: string;
  name: string;
  archived: boolean;
  data: Omit<State, 'library'>;
}
export interface Library {
  id: string;
  name: string;
  others: Run[];
}
export const original: Library = { id: 'original', name: 'My playthrough', others: [] };
export type Change =
  | { type: 'new' | 'copy' | 'rename'; name: string }
  | { type: 'switch' | 'archive' | 'restore'; id: string }
  | { type: 'reset'; scope: string }
  | { type: 'import'; name: string; data: State };
export interface Manager {
  library: Library;
  change: (action: Change) => boolean;
}
export const scopes = [
  'Everything',
  'Story progress',
  'Vehicles',
  'Discoveries',
  'Completion',
  'Notes',
  'Custom pins',
  ...Object.values(categories),
];
export function personal(state: State) {
  const { library, ...data } = state;
  return { ...data, journal: data.journal ?? initial };
}
function fresh(state: State): Run['data'] {
  return {
    ...personal(state),
    customPins: [],
    collectedIds: [],
    journal: { ...initial, chapter: 1, mission: '', percent: 0, delivered: 0, confirmed: false },
  };
}
function reset(state: State, scope: string, entries: Map<string, Entry>) {
  if (scope === 'Everything') return fresh(state);
  const data = personal(state),
    p = { ...(state.journal ?? initial) };
  data.journal = p;
  if (scope === 'Custom pins') data.customPins = [];
  if (scope === 'Completion') data.collectedIds = [];
  if (scope === 'Story progress') Object.assign(p, { chapter: 1, percent: 0, mission: '' });
  if (scope === 'Vehicles' || scope === categories.randy)
    Object.assign(p, { delivered: 0, confirmed: false });
  const belongs = (id: string) => {
    const entry = entries.get(id);
    const topic = entry ? categories[entry.kind] : p.records[id]?.topic;
    if (scope === 'Story progress') return topic === categories.story;
    if (scope === 'Vehicles')
      return vehicleKinds.some((k) => categories[k as Entry['kind']] === topic);
    return topic === scope;
  };
  data.collectedIds = data.collectedIds.filter((id) => !belongs(id));
  p.records = Object.fromEntries(
    Object.entries(p.records)
      .filter(([id]) => !belongs(id))
      .map(([id, a]) => [
        id,
        {
          ...a,
          discovered: scope === 'Discoveries' ? false : a.discovered,
          notes: scope === 'Notes' ? '' : a.notes,
        },
      ]),
  );
  return data;
}

export function transition(state: State, action: Change, entries: Map<string, Entry>): State {
  const lib = state.library ?? original;
  const current: Run = { id: lib.id, name: lib.name, data: personal(state), archived: false };
  const id = () => crypto.randomUUID();
  switch (action.type) {
    case 'rename':
      return { ...state, library: { ...lib, name: action.name } };
    case 'switch': {
      const target = lib.others.find((r) => r.id === action.id && !r.archived);
      if (!target) return state;
      return {
        ...target.data,
        library: {
          id: target.id,
          name: target.name,
          others: [current, ...lib.others.filter((r) => r.id !== target.id)],
        },
      };
    }
    case 'archive':
    case 'restore':
      return {
        ...state,
        library: {
          ...lib,
          others: lib.others.map((r) =>
            r.id === action.id ? { ...r, archived: action.type === 'archive' } : r,
          ),
        },
      };
    case 'reset': {
      const backup = {
        ...current,
        id: id(),
        archived: true,
        name: lib.name + ' · before ' + action.scope + ' · ' + new Date().toLocaleString(),
      };
      return {
        ...reset(state, action.scope, entries),
        library: { ...lib, others: [backup, ...lib.others] },
      };
    }
    default:
      return {
        ...(action.type === 'new'
          ? fresh(state)
          : action.type === 'import'
            ? personal(action.data)
            : current.data),
        library: { id: id(), name: action.name, others: [current, ...lib.others] },
      };
  }
}
