import { defaults, layout, presets, preset, setFlag, typesFor } from '../visibility';
import type { GuideProps } from '../companion';
import { useState } from 'react';
export function VisibilityPanel({
  journal: p,
  entries,
  update,
  resetSearch,
}: GuideProps & { resetSearch: () => void }) {
  const v = p.visibility ?? defaults;
  const set = (patch: Partial<typeof v>) => update({ visibility: { ...v, ...patch } });
  const [id, input] = useState('');
  const saved = p.presets ?? [];
  return (
    <details>
      <summary>Map views & presets</summary>
      <button
        onClick={() => {
          resetSearch();
          update(preset('default'));
        }}
      >
        Reset to default view
      </button>
      <div className="pair">
        {Object.entries(presets).map(([key, name]) => (
          <button
            key={key}
            onClick={() => {
              resetSearch();
              update(preset(key));
            }}
          >
            {name}
          </button>
        ))}
      </div>
      {(['blank', 'exclusive', 'pins', 'labels'] as const).map((k, i) => (
        <label key={k}>
          <input type="checkbox" checked={v[k]} onChange={(e) => set({ [k]: e.target.checked })} />
          {['Blank map', 'Only selected categories and IDs', 'Personal pins', 'Area labels'][i]}
        </label>
      ))}
      <details>
        <summary>Individual markers</summary>
        <input
          placeholder="Marker ID"
          aria-label="Marker ID"
          value={id}
          maxLength={100}
          onChange={(e) => input(e.target.value.trim())}
        />
        <div className="pair">
          {[true, false].map((show) => (
            <button
              key={String(show)}
              disabled={!id}
              onClick={() =>
                set({ shown: setFlag(v.shown, id, show), hidden: setFlag(v.hidden, id, !show) })
              }
            >
              {show ? 'Always show' : 'Hide'}
            </button>
          ))}
        </div>
        <button
          onClick={() => {
            if (id) {
              update({
                ...preset('default'),
                muted: Object.values(categories),
                visibility: { ...defaults, shown: [id], exclusive: true, pins: false },
              });
              resetSearch();
            }
          }}
        >
          Only this marker
        </button>
        {[...v.hidden, ...v.shown].map((key) => (
          <button
            key={key}
            onClick={() =>
              set({ shown: setFlag(v.shown, key, false), hidden: setFlag(v.hidden, key, false) })
            }
          >
            {key} · {v.hidden.includes(key) ? 'hidden' : 'shown'} · clear
          </button>
        ))}
      </details>
      <details>
        <summary>Subcategories</summary>
        {typesFor(entries).map((key) => (
          <label key={key}>
            {key}
            <select
              value={
                v.disabled.includes(key) ? 'Hide' : v.enabled.includes(key) ? 'Show' : 'Inherit'
              }
              onChange={(e) =>
                set({
                  disabled: setFlag(v.disabled, key, e.target.value === 'Hide'),
                  enabled: setFlag(v.enabled, key, e.target.value === 'Show'),
                })
              }
            >
              <option>Inherit</option>
              <option>Show</option>
              <option>Hide</option>
            </select>
          </label>
        ))}
      </details>
      <button
        onClick={() => {
          const name = prompt('Preset name')?.trim().slice(0, 80);
          if (name) update({ presets: [...saved, { name, layout: layout(p) }] });
        }}
      >
        Save current view
      </button>
      {saved.map((s, i) => (
        <section key={i}>
          <button
            onClick={() => {
              resetSearch();
              update(s.layout);
            }}
          >
            {s.name}
          </button>
          <div className="pair">
            <button
              onClick={() => {
                if (confirm('Update this preset with current settings?'))
                  update({
                    presets: saved.map((x) => (x === s ? { ...x, layout: layout(p) } : x)),
                  });
              }}
            >
              Update
            </button>
            <button
              onClick={() => {
                if (confirm('Remove preset?')) update({ presets: saved.filter((x) => x !== s) });
              }}
            >
              Remove
            </button>
          </div>
        </section>
      ))}
    </details>
  );
}
import { categories } from '../data/gameplay';
