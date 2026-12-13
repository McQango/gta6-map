import { App } from '@modelcontextprotocol/ext-apps';
import { createRoot } from 'react-dom/client';
import { useRef, useState, useEffect, useMemo } from 'react';
import { MapCanvas, type MapCanvasHandle } from '../src/components/MapCanvas';
import { I18nProvider } from '../src/i18n';
import { readLink, linkTargets } from '../src/utils/mapLinks';
import { website, type View } from './view';
import '../src/styles/global.css';
import '../src/components/guide.css';
import './widget.css';
const app = new App({ name: 'Leonida map', version: '1.0.0' }, {});
const root = createRoot(document.getElementById('root')!);
const noop = () => {};
const start = { gx: -1800, gy: 1200, z: 1.5 };
const noSave = () => false;
function Widget({ view }: { view: View }) {
  const ref = useRef<MapCanvasHandle>(null),
    viewport = useRef(start);
  const [selected, select] = useState<string | null>(null),
    [filters, toggle] = useState(false),
    [hidden, hide] = useState<string[]>([]),
    [png, exportPng] = useState(view.snapshot && !!view.pins.length);
  const [full, expand] = useState(app.getHostContext()?.displayMode === 'fullscreen');
  const [error, report] = useState('');
  useEffect(() => {
    app.onhostcontextchanged = (c) => {
      if (c.displayMode) expand(c.displayMode === 'fullscreen');
    };
  }, []);
  const shown = useMemo(() => {
    const pins = view.pins.filter((p) => !hidden.includes(p.item.id));
    const url = website({ ...view, pins, snapshot: false }),
      link = readLink(url.search);
    const dataset = { meta: view.meta, landmarks: pins.map((p) => p.item), areas: [] };
    return { url, pins, dataset, link, points: linkTargets(link, dataset.landmarks) };
  }, [hidden, view]);
  const active = shown.pins.find((p) => p.item.id === selected);
  function open() {
    const url = new URL(shown.url);
    const { gx, gy, z } = viewport.current;
    url.searchParams.set('center', [gx, gy].join(','));
    url.searchParams.set('zoom', String(z));
    app
      .openLink({ url: url.href })
      .then((r) => {
        if (r.isError) report(url.href);
      })
      .catch(() => report(url.href));
  }
  function check(label: string, keys: string[]) {
    const checked = keys.every((k) => !hidden.includes(k));
    return (
      <label key={label + keys.join()}>
        <input
          type="checkbox"
          checked={checked}
          onChange={() => {
            select(null);
            hide(checked ? [...hidden, ...keys] : hidden.filter((k) => !keys.includes(k)));
          }}
        />
        {label}
      </label>
    );
  }
  return (
    <main style={{ height: full ? '100dvh' : '460px' }}>
      <section>
        <MapCanvas
          ref={ref}
          readOnly
          exporting={png}
          closeSnapshot={() => exportPng(false)}
          link={shown.link}
          points={shown.points}
          dataset={shown.dataset}
          filteredLandmarks={[]}
          initialViewport={start}
          viewMode="day"
          customTileUrl=""
          overlays={{ showLabels: false, showMetricGrid: false, showTileDebug: false }}
          selectedPoiId={selected}
          collectedIds={new Set()}
          customPins={[]}
          toolMode="browse"
          measurePoints={[]}
          onViewportChange={(v) => (viewport.current = v)}
          onCursorMove={noop}
          onSelectPoi={select}
          onAddMeasurePoint={noop}
          onUndoMeasurePoint={noop}
          onClearMeasurePoints={noop}
          onExitToolMode={noop}
          onSaveCustomPin={noSave}
        />
      </section>
      <nav>
        <button onClick={() => toggle(!filters)} aria-expanded={filters}>
          Pins · {shown.pins.length}
        </button>
        <button onClick={() => exportPng(true)}>PNG</button>
        <button onClick={open}>Website ↗</button>
        {app.getHostContext()?.availableDisplayModes?.includes('fullscreen') && (
          <button
            onClick={() =>
              app
                .requestDisplayMode({ mode: full ? 'inline' : 'fullscreen' })
                .then((r) => expand(r.mode === 'fullscreen'))
                .catch(() => report('Full screen unavailable'))
            }
          >
            {full ? 'Shrink' : 'Expand'}
          </button>
        )}
      </nav>
      <aside>
        <button aria-label="Zoom in" onClick={() => ref.current?.zoomIn()}>
          +
        </button>
        <button aria-label="Zoom out" onClick={() => ref.current?.zoomOut()}>
          −
        </button>
      </aside>
      {filters && (
        <article>
          <b>Categories</b>
          {Array.from(new Set(view.pins.map((p) => p.category))).map((k) =>
            check(
              k,
              view.pins.filter((p) => p.category === k).map((p) => p.item.id),
            ),
          )}
          <b>Locations</b>
          {view.pins.map(({ item }) => (
            <div key={item.id}>
              {check(item.nameEn || item.nameZh, [item.id])}
              <button
                onClick={() => {
                  hide(hidden.filter((k) => k !== item.id));
                  ref.current?.flyToCoord(item.coords, 5.5);
                  select(item.id);
                  toggle(false);
                }}
              >
                Focus
              </button>
            </div>
          ))}
        </article>
      )}
      {!filters && (active || view.message || error) && (
        <footer
          onClick={() => {
            select(null);
            report('');
          }}
        >
          {error || view.message || (
            <>
              <b>{active?.item.nameEn || active?.item.nameZh}</b>
              <br />
              {active?.detail} · {active?.item.coords.gx}, {active?.item.coords.gy}
            </>
          )}
        </footer>
      )}
      <small>gtadb.org · CC BY 4.0</small>
    </main>
  );
}
let revision = 0;
app.ontoolresult = (result) => {
  const view = result._meta?.view as View | undefined;
  if (view)
    root.render(
      <I18nProvider locale="en" onChangeLocale={noop}>
        <Widget key={++revision} view={view} />
      </I18nProvider>,
    );
  else
    root.render(<p>{result.content?.find((c) => c.type === 'text')?.text ?? 'No map returned'}</p>);
};
app.connect().catch(() => root.render(<p>Open this map in an MCP Apps host.</p>));
