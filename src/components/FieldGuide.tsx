import { recommend } from '../data/recommend';
import { Nearby } from './Nearby';
import { describe } from '../data/rules';
import { coverage, parseRows, mergeResearch } from '../data/research';
import { VisibilityPanel } from './VisibilityPanel';
import { defaults, display, setFlag } from '../visibility';
import { Playthroughs } from './Playthroughs';
import type { Manager } from '../playthroughs';
import { useState } from 'react';
import { Car, Flag, Layers, NotebookPen, Database } from 'lucide-react';
import { availability, blank, matches, stages, topics, views, type GuideProps } from '../companion';
import { baseline, categories, parseCatalogue, vehicleKinds, type Entry } from '../data/gameplay';
import type { GameCoord } from '../types/map';
import './guide.css';

function Profile({ journal: p, update, linkedChapter }: GuideProps) {
  const [message, set] = useState('');
  return (
    <details className="profile">
      <summary>
        <Flag size={17} />
        Chapter {p.chapter} <strong>{p.percent}%</strong>
      </summary>
      {linkedChapter && <small>Chapter set by link. Exit link view to edit.</small>}
      <progress max={100} value={p.percent} />
      <form
        key={JSON.stringify([p.chapter, p.percent, p.mission, p.delivered, p.total, p.confirmed])}
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          const delivered = Number(form.get('delivered')),
            total = Number(form.get('total'));
          if (delivered > total) return set('Delivered cannot exceed requested.');
          update({
            chapter: Number(form.get('chapter')),
            percent: Number(form.get('percent')),
            mission: String(form.get('mission')).trim(),
            confirmed: form.has('confirmed'),
            delivered,
            total,
          });
          set('Progress updated');
        }}
        onChange={() => set('')}
      >
        <div className="pair">
          <label>
            Chapter
            <input
              name="chapter"
              readOnly={!!linkedChapter}
              type="number"
              inputMode="numeric"
              required
              min={1}
              max={9999}
              defaultValue={p.chapter}
            />
          </label>
          <label>
            Completion (%)
            <input
              name="percent"
              type="number"
              inputMode="decimal"
              required
              min={0}
              max={100}
              step="any"
              defaultValue={p.percent}
            />
          </label>
        </div>
        <label>
          Last story mission
          <input name="mission" maxLength={200} defaultValue={p.mission} />
        </label>
        <div className="pair">
          <label>
            Randy · delivered
            <input
              type="number"
              inputMode="numeric"
              name="delivered"
              min={0}
              max={99999}
              required
              defaultValue={p.delivered}
            />
          </label>
          <label>
            Requested
            <input
              name="total"
              type="number"
              inputMode="numeric"
              min={1}
              max={99999}
              required
              defaultValue={p.total}
            />
          </label>
        </div>
        <label>
          <input type="checkbox" name="confirmed" defaultChecked={p.confirmed} />
          I’ve confirmed this count
        </label>
        <button className="primary">Save progress</button>
        <output>{message}</output>
      </form>
    </details>
  );
}

function Info({ entry: e, guide: g }: { entry: Entry; guide: GuideProps }) {
  const parent = e.vehicleId && g.entries.get(e.vehicleId);
  const chapter = e.fromChapter || e.throughChapter;
  return (
    <div className="intel">
      <small>
        {categories[e.kind]} · {e.status} {e.evidence} ·{' '}
        {availability(g.journal, g.done, g.entries, e.id)}
      </small>
      <p>{describe(e)}</p>
      <small>
        {e.accuracy ?? 'Accuracy unknown'} · {e.verifiedAt ?? 'Verification undated'}
      </small>
      {e.conflicts?.map((c, i) => (
        <p key={i}>Disputed · {c}</p>
      ))}
      {e.evidenceNotes && <p>{e.evidenceNotes}</p>}
      {e.sourceUrls?.map((url) => (
        <a key={url} href={url} target="_blank" rel="noreferrer">
          {url}
        </a>
      ))}
      <p>{e.license}</p>
      {parent && <p>{parent.name}</p>}
      {e.image && e.status === 'confirmed' && (
        <img loading="lazy" referrerPolicy="no-referrer" src={e.image} alt={e.name} />
      )}
      {e.objectiveId && <p>{g.entries.get(e.objectiveId)?.name}</p>}
      {e.description && <p>{e.description}</p>}
      {e.character && <p>Character · {e.character}</p>}
      {chapter && (
        <p>
          Chapters · {e.fromChapter ?? '?'} – {e.throughChapter ?? '?'}
        </p>
      )}
      {!!e.prerequisites?.length && (
        <p>Requires · {e.prerequisites.map((id) => g.entries.get(id)?.name).join(', ')}</p>
      )}
      {e.time && <p>Time · {e.time}</p>}
      {e.rewards && <p>Rewards · {e.rewards}</p>}
      {e.missable !== undefined && <p>Permanently missable · {e.missable ? 'Yes' : 'No'}</p>}
      {e.coords && (
        <p>
          X {e.coords.gx} · Y {e.coords.gy}
        </p>
      )}
      {e.source && <p>Source · {e.source}</p>}
    </div>
  );
}

function Notes({ id, ...g }: GuideProps & { id: string }) {
  const p = g.journal,
    a = p.records[id] ?? blank;
  const edit = (patch: Partial<typeof a>) =>
    g.update({ records: { ...p.records, [id]: { ...a, ...patch } } });
  return (
    <details>
      <summary>
        <NotebookPen size={16} />
        Personal notes & tracking
      </summary>
      {!g.entries.has(id) && (
        <>
          <label>
            My category
            <select value={a.topic} onChange={(e) => edit({ topic: e.target.value })}>
              <option value="">Unclassified</option>
              {topics.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label>
            Availability
            <select value={a.stage} onChange={(e) => edit({ stage: e.target.value })}>
              {stages.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label>
            Earliest chapter
            <input
              type="number"
              inputMode="numeric"
              placeholder="Unknown"
              min={1}
              value={a.chapter || ''}
              onChange={(e) => {
                const chapter = Number(e.target.value);
                if (Number.isSafeInteger(chapter) && chapter >= 0) edit({ chapter });
              }}
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={a.missable}
              onChange={(e) => edit({ missable: e.target.checked })}
            />
            Missable
          </label>
        </>
      )}
      <label>
        <input
          type="checkbox"
          checked={a.discovered}
          onChange={(e) => edit({ discovered: e.target.checked })}
        />
        Discovered
      </label>
      {vehicleKinds.includes(g.entries.get(id)?.kind ?? '') && !g.entries.get(id)?.vehicleId && (
        <label>
          <input
            type="checkbox"
            checked={a.owned ?? false}
            onChange={(e) => edit({ owned: e.target.checked })}
          />
          Owned
        </label>
      )}
      <textarea
        aria-label="Private notes"
        placeholder="Private notes"
        maxLength={1000}
        value={a.notes}
        onChange={(e) => edit({ notes: e.target.value })}
      />
    </details>
  );
}

export function FieldNotes({ id, ...g }: GuideProps & { id: string }) {
  const entry = g.entries.get(id);
  return (
    <div className="guide">
      {entry ? (
        <Info entry={entry} guide={g} />
      ) : (
        <small>Community landmark · gameplay details unverified</small>
      )}
      <Notes id={id} {...g} />
      <small>Marker · {id}</small>
      <button
        onClick={() => {
          const v = g.journal.visibility ?? defaults;
          g.update({
            visibility: {
              ...v,
              hidden: setFlag(v.hidden, id, true),
              shown: setFlag(v.shown, id, false),
            },
          });
        }}
      >
        Hide marker
      </button>
    </div>
  );
}

function Editor({ center, entries, replace }: GuideProps & { center: GameCoord }) {
  const [draft, setDraft] = useState('');
  const [message, set] = useState('');
  const snapshot = () => JSON.stringify({ version: 1, entries: [...entries.values()] }, null, 2);
  function download() {
    const url = URL.createObjectURL(new Blob([snapshot()], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'gameplay.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function apply(raw: string, merge = false, csv = false) {
    try {
      const rows = parseRows(raw, csv);
      const next = mergeResearch(merge ? entries : new Map(), rows, (old, incoming) =>
        confirm(
          'Conflict for ' +
            old.id +
            ' · ' +
            old.name +
            ' (' +
            old.status +
            ') → ' +
            incoming.name +
            ' (' +
            incoming.status +
            '). OK uses imported record. Cancel keeps local.',
        ),
      );

      if (
        entries.size &&
        !window.confirm(
          'Replace your gameplay catalogue with ' +
            next.entries.length +
            ' entries? Export first to keep a copy. Personal progress stays separate.',
        )
      )
        return;
      replace(next);
      setDraft('');
      set('Saved ' + next.entries.length + ' entries locally.');
    } catch (error) {
      set(error instanceof Error ? error.message : 'Unable to save data.');
    }
  }
  return (
    <details>
      <summary>
        <Database size={16} />
        Gameplay data · {entries.size}
      </summary>
      <p>
        Shareable JSON only. Editing reveals all chapters. Import only trusted files, as images may
        load from external sites. Use the separate progress backup below for private notes and pins.
      </p>
      <details>
        <summary>Research coverage</summary>
        <small>
          Completeness measures imported records only. Counts require sources, dates and known
          conditions.
        </small>
        {coverage([...entries.values()]).map((row) => (
          <p key={row.name}>
            {row.name} · {row.status} ({row.verified}/{row.count})
          </p>
        ))}
      </details>
      <button onClick={download}>Export gameplay JSON</button>
      <label>
        Import gameplay JSON or CSV · merge by ID
        <input
          type="file"
          accept=".json,.csv,application/json,text/csv"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file)
              try {
                apply(await file.text(), true, file.name.toLowerCase().endsWith('.csv'));
              } catch {
                set('Could not read file.');
              }
          }}
        />
      </label>
      <button
        onClick={() => {
          setDraft(snapshot());
          set('');
        }}
      >
        Edit catalogue
      </button>
      <button
        onClick={() => {
          try {
            const data = parseCatalogue(JSON.parse(draft || snapshot()));
            data.entries.push({
              id: 'g-' + crypto.randomUUID(),
              kind: 'story',
              name: '',
              status: 'unverified',
              coords: { gx: center.gx, gy: center.gy },
            });
            setDraft(JSON.stringify(data, null, 2));
            set('Set name and kind, then check coordinates. Remove coords for an unmapped entry.');
          } catch {
            set('Finish the current entry first.');
          }
        }}
      >
        Add entry at map centre
      </button>
      {draft !== '' && (
        <>
          <textarea
            rows={12}
            aria-label="Gameplay editor"
            spellCheck={false}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <button className="primary" onClick={() => apply(draft)}>
            Apply JSON
          </button>
          <button onClick={() => setDraft('')}>Cancel</button>
        </>
      )}
      <button onClick={() => apply(JSON.stringify(baseline))}>Restore bundled catalogue</button>
      <output>{message}</output>
    </details>
  );
}

type Props = GuideProps & {
  manager: Manager;
  resetSearch: () => void;
  travel: GameCoord[];
  count: number;
  center: GameCoord;
  query: string;
  locate: (id: string, coord: GameCoord) => void;
};
export function FieldGuide(g: Props) {
  const { journal: p, update, entries, done } = g;
  const shown = [...entries.values()].filter(
    (e) =>
      matches(p, e.id, done, entries) &&
      display(p, e.id, e) &&
      [
        e.name,
        e.id,
        categories[e.kind],
        e.business,
        e.neighbourhood,
        e.street,
        ...(e.aliases ?? []),
      ]
        .join(' ')
        .toLowerCase()
        .includes(g.query.toLowerCase().trim()),
  );
  const recommendations = recommend(p, done, entries, g.query);
  const recommended = recommendations
    .map((r) => entries.get(r.id)!)
    .filter((e) => shown.includes(e))
    .slice(0, 3);
  function row(e: Entry) {
    return (
      <details key={e.id}>
        <summary>
          {done.has(e.id) ? '✓ ' : ''}
          {e.name}
        </summary>
        <Info entry={e} guide={g} />
        {e.coords && <button onClick={() => g.locate(e.id, e.coords!)}>Show on map</button>}
        <button onClick={() => g.toggle(e.id)}>
          {done.has(e.id)
            ? 'Undo completion'
            : e.kind === 'randy' && !e.vehicleId
              ? 'Mark delivered'
              : 'Mark completed'}
        </button>
        <Notes {...g} id={e.id} />
      </details>
    );
  }
  const vehicles = shown.filter((e) => vehicleKinds.includes(e.kind));
  const other = shown.filter((e) => !vehicleKinds.includes(e.kind));
  return (
    <div className="guide">
      <Profile key={g.manager.library.id} {...g} />
      <Playthroughs {...g} />
      <VisibilityPanel {...g} />
      <Nearby key={g.manager.library.id} results={recommendations} {...g} />
      <p>Last mission · {p.mission || 'Unknown'}</p>
      <label>
        Map focus · {g.count} markers
        <select value={p.view} onChange={(e) => update({ view: e.target.value })}>
          {views.map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </label>
      {p.view === 'In progress' && p.spoilers !== 'off' && (
        <small>Hides completed and known future activities.</small>
      )}
      {['Available later', 'All locations'].includes(p.view) && <small>Includes spoilers.</small>}
      {!entries.size && (
        <p>
          No gameplay records yet. Search community landmarks to track a place, or add gameplay data
          below.
        </p>
      )}
      <details>
        <summary>
          <Layers size={16} />
          Gameplay categories{' '}
          <strong>
            {topics.length - p.muted.length}/{topics.length}
          </strong>
        </summary>
        {topics.map((t) => (
          <label key={t}>
            <input
              type="checkbox"
              checked={!p.muted.includes(t)}
              onChange={() =>
                update({
                  muted: p.muted.includes(t) ? p.muted.filter((x) => x !== t) : [...p.muted, t],
                })
              }
            />
            {t}
          </label>
        ))}
      </details>
      <details>
        <summary>
          <Car size={17} />
          Vehicles · Randy{' '}
          <strong>
            {p.delivered}/{p.total}
            {!p.confirmed ? ' ?' : ''}
          </strong>
        </summary>
        <small>
          {p.confirmed ? 'Player confirmed' : 'Pending confirmation'} · Edit the total in Chapter.
          Individual records do not change this count.
        </small>
        {vehicleKinds.map((kind) => (
          <section key={kind}>
            <h4>{categories[kind as Entry['kind']]}</h4>
            {vehicles.some((e) => e.kind === kind) ? (
              vehicles.filter((e) => e.kind === kind).map(row)
            ) : (
              <p>No matching records</p>
            )}
          </section>
        ))}
      </details>
      {!!recommended.length && (
        <details>
          <summary>Suggested next · {recommended.length}</summary>
          {recommended.map(row)}
        </details>
      )}
      {!!other.length && (
        <details>
          <summary>Activities · {other.length}</summary>
          {other.map(row)}
        </details>
      )}
      <Editor {...g} />
    </div>
  );
}
