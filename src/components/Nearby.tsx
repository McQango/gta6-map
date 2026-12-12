import { MapPin } from 'lucide-react';
import { useState } from 'react';
import type { GuideProps } from '../companion';
import { recommend, orderRoute } from '../data/recommend';
import type { Context } from '../data/rules';
import type { GameCoord } from '../types/map';

export function Nearby({
  journal: p,
  done,
  entries,
  update,
  center,
  travel,
  query,
}: GuideProps & { center: GameCoord; travel: GameCoord[]; query: string }) {
  const c = p.context ?? {};
  const [status, set] = useState('');
  const results = recommend(p, done, entries, query);
  const ordered = orderRoute(results, c.position);
  function save(patch: Partial<Context>) {
    update({ context: { ...c, ...patch } });
  }
  function link() {
    const url = new URL(location.pathname, location.origin);
    url.searchParams.set('only', '1');
    url.searchParams.set('availability', 'in-progress');
    ordered.forEach((r) => url.searchParams.append('stop', r.id));
    return url;
  }
  async function copy() {
    const url = new URL(location.pathname, location.origin);
    if (!c.position) return;
    url.searchParams.set('center', [c.position.gx, c.position.gy].join(','));
    url.searchParams.set('zoom', '5');
    url.searchParams.set('pin', JSON.stringify({ ...c.position, name: 'Player location' }));
    try {
      await navigator.clipboard.writeText(url.href);
      set('Location link copied.');
    } catch {
      prompt('Copy location link', url.href);
    }
  }
  function exportPlayer() {
    const payload = {
      version: 1,
      chapter: p.chapter,
      percent: p.percent,
      mission: p.mission,
      randy: { delivered: p.delivered, total: p.total, confirmed: p.confirmed },
      spoilers: p.spoilers ?? 'standard',
      context: c,
      completed: [...done],
      discovered: Object.keys(p.records).filter((id) => p.records[id].discovered),
      owned: Object.keys(p.records).filter((id) => p.records[id].owned),
      recommendations: results,
    };
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = 'player-profile.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <details>
      <summary>
        <MapPin size={17} />
        Nearby & route · {results.length}
      </summary>
      <p>Pan to your position, then set the centre. Use Measure to trace a journey.</p>
      <button onClick={() => save({ position: { gx: center.gx, gy: center.gy } })}>
        Set player at map centre
      </button>
      {c.position && (
        <>
          <p>
            X {c.position.gx} · Y {c.position.gy}
          </p>
          <button onClick={copy}>Copy location link</button>
          <button onClick={() => save({ position: undefined, radius: undefined })}>
            Clear position
          </button>
        </>
      )}
      {travel.length >= 2 && (
        <button onClick={() => save({ route: travel })}>Use measured route</button>
      )}
      {!!c.route?.length && (
        <button onClick={() => save({ route: undefined })}>
          Clear route · {c.route.length} stops
        </button>
      )}
      <form
        key={JSON.stringify(c)}
        onSubmit={(ev) => {
          ev.preventDefault();
          const form = new FormData(ev.currentTarget);
          const value = (k: string) => String(form.get(k)).trim() || undefined;
          const num = (k: string) => (value(k) ? Number(value(k)) : undefined);
          const gx = num('gx'),
            gy = num('gy');
          if ((gx === undefined) !== (gy === undefined)) return set('Enter both coordinates.');
          save({
            position: gx !== undefined && gy !== undefined ? { gx, gy } : undefined,
            character: value('character'),
            weather: value('weather'),
            version: value('version'),
            day: value('day'),
            hour: num('hour'),
            minutes: num('minutes'),
            radius: num('radius'),
          });
          set('Conditions updated.');
        }}
      >
        <div className="pair">
          {(['gx', 'gy'] as const).map((k) => (
            <label key={k}>
              {k.toUpperCase()}
              <input
                name={k}
                type="number"
                step="any"
                min={-16384}
                max={16384}
                defaultValue={c.position?.[k]}
              />
            </label>
          ))}
          {(['character', 'day', 'weather', 'version'] as const).map((k) => (
            <label key={k}>
              {k[0].toUpperCase() + k.slice(1)}
              <input name={k} maxLength={100} defaultValue={c[k]} />
            </label>
          ))}
          {(['hour', 'minutes', 'radius'] as const).map((k, i) => (
            <label key={k}>
              {['Hour (0–23.99)', 'Minutes free', 'Radius (m)'][i]}
              <input
                name={k}
                type="number"
                step="any"
                min={i ? 1 : 0}
                max={i ? undefined : 23.99}
                defaultValue={c[k]}
              />
            </label>
          ))}
        </div>
        <button className="primary">Apply conditions</button>
      </form>
      <output>{status}</output>
      <small>
        Confirmed matches only. Distances are straight-line metres. A time budget requires known
        durations and excludes travel.
      </small>
      {results.slice(0, 12).map((r) => (
        <details key={r.id}>
          <summary>
            {r.name} {r.distance !== undefined && ' · ' + Math.round(r.distance) + ' m'}
          </summary>
          <p>{r.reason}</p>
          <p>{r.conditions}</p>
          <p>
            {r.location
              ? 'X ' + r.location.gx + ' · Y ' + r.location.gy + ' · ' + r.accuracy
              : 'Location unknown'}
          </p>
          <p>
            Reward · {r.reward} · {r.verification} · Missable{' '}
            {r.missable === undefined ? 'unknown' : r.missable ? 'yes' : 'no'}
          </p>
          {r.duration && <p>{r.duration} min</p>}
        </details>
      ))}
      {!!ordered.length && (
        <>
          <a className="route" href={link().href}>
            Show numbered route only
          </a>
          <a className="route" href={link().href + '&preview=view'}>
            Preview route PNG
          </a>
        </>
      )}
      <button onClick={exportPlayer}>Export assistant profile</button>
      <small>Includes your position and progress. Share only with a trusted assistant.</small>
    </details>
  );
}
