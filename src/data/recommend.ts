import { availability, type Companion } from '../companion';
import type { GameCoord } from '../types/map';
import { gameDistanceMeters as distance } from '../utils/coords';
import { describe } from './rules';
import type { Entry } from './gameplay';
import { display } from '../visibility';

export function segmentDistance(p: GameCoord, a: GameCoord, b: GameCoord) {
  const dx = b.gx - a.gx,
    dy = b.gy - a.gy;
  const f = Math.max(
    0,
    Math.min(1, ((p.gx - a.gx) * dx + (p.gy - a.gy) * dy) / (dx * dx + dy * dy || 1)),
  );
  return distance(p, { gx: a.gx + dx * f, gy: a.gy + dy * f });
}
export function recommend(
  p: Companion,
  done: Set<string>,
  entries: Map<string, Entry>,
  query = '',
) {
  const c = p.context ?? {},
    origin = c.position,
    route = c.route ?? [];
  const options = [...entries.values()]
    .flatMap((e) => {
      if (
        done.has(e.id) ||
        done.has(e.objectiveId ?? '') ||
        done.has(e.vehicleId ?? '') ||
        !display(p, e.id, e) ||
        availability(p, done, entries, e.id) !== 'Now'
      )
        return [];
      const parent = entries.get(e.objectiveId ?? e.vehicleId ?? '');
      const words = [
        e.name,
        e.business,
        e.street,
        e.neighbourhood,
        e.id,
        parent?.name,
        ...(e.aliases ?? []),
      ]
        .join(' ')
        .toLowerCase();
      if (
        !query
          .trim()
          .toLowerCase()
          .split(/\s+/)
          .every((word) => words.includes(word))
      )
        return [];
      const direct = e.coords && origin ? distance(origin, e.coords) : undefined;
      const proximity =
        e.coords && route.length > 1
          ? route
              .slice(1)
              .reduce((d, b, i) => Math.min(d, segmentDistance(e.coords!, route[i], b)), Infinity)
          : direct;
      if (c.radius && (proximity === undefined || proximity > c.radius)) return [];
      const duration = e.duration ?? parent?.duration;
      if (c.minutes && (!duration || duration > c.minutes)) return [];
      const missable = e.missable ?? parent?.missable ?? (e.kind === 'missable' ? true : undefined);
      const cutoff = [...(e.before ?? []), ...(parent?.before ?? [])].filter(
        (id) => availability(p, done, entries, id) === 'Now',
      );
      const reasons: string[] = [];
      let score = 0;
      if (missable) {
        score += 100;
        reasons.push('Permanently missable');
      }
      if (cutoff.length || e.throughChapter === p.chapter || parent?.throughChapter === p.chapter) {
        score += 120;
        reasons.push(
          cutoff.length
            ? 'Closes after ' + cutoff.map((id) => entries.get(id)?.name).join(' / ')
            : 'Final chapter window',
        );
      }
      if (e.rare || ['unique', 'rare', 'reward'].includes(e.kind)) {
        score += 50;
        reasons.push('Rare or unique opportunity');
      }
      if (proximity !== undefined) {
        score += 40 / (1 + proximity / 500);
        reasons.push(route.length > 1 ? 'Along route' : 'Near player');
      }
      return [
        {
          cutoff,
          id: e.id,
          objective: e.objectiveId ?? e.id,
          name: e.name,
          location: e.coords,
          accuracy: e.accuracy ?? 'unknown',
          distance: direct,
          proximity,
          score,
          reason: reasons.join(' · ') || 'Available now',
          conditions: [parent && describe(parent), describe(e)].filter(Boolean).join(' · '),
          reward: e.rewards ?? parent?.rewards ?? 'Unknown',
          verification: e.status,
          missable,
          duration,
        },
      ];
    })
    .sort((a, b) => Number(!a.location) - Number(!b.location) || b.score - a.score);
  const seen = new Set<string>();
  let left = c.minutes ?? Infinity;
  return options.filter((r) => {
    if (seen.has(r.objective) || (r.duration ?? 0) > left) return false;
    seen.add(r.objective);
    left -= r.duration ?? 0;
    return true;
  });
}
export function orderRoute(results: ReturnType<typeof recommend>, origin?: GameCoord) {
  const todo = results.filter((r) => r.location).slice(0, 12);
  const ordered: typeof todo = [];
  let cursor = origin;
  while (todo.length) {
    const start = cursor;
    const blocked = new Set(todo.flatMap((r) => r.cutoff));
    todo.sort(
      (a, b) =>
        Number(blocked.has(a.id)) - Number(blocked.has(b.id)) ||
        (start ? distance(start, a.location!) - distance(start, b.location!) : 0),
    );
    const next = todo.shift()!;
    ordered.push(next);
    cursor = next.location;
  }
  return ordered;
}
