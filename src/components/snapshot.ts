import type L from 'leaflet';
import { formatDayTileUrl } from '../tiles/GtadbTileLayer';
import { gameToLatLng, isDayTileInBounds, CRS_BASE_SIZE, MAX_NATIVE_ZOOM } from '../utils/coords';
import type {
  CustomPin,
  GameCoord,
  LandmarksDataset,
  Locale,
  RealLandmark,
  TileViewMode,
} from '../types/map';
import { getLandmarkDisplayName, getAreaName } from '../i18n';
import type { linkTargets } from '../utils/mapLinks';

export const sizes = ['view', 'crop', 'full'] as const;
export type Size = (typeof sizes)[number];
type Inputs = {
  map: L.Map;
  size: Size;
  items: RealLandmark[];
  pins: CustomPin[];
  points: ReturnType<typeof linkTargets>;
  dataset: LandmarksDataset;
  labels: boolean;
  locale: Locale;
  mode: TileViewMode;
  selected: string | null;
};
export async function snapshot({
  map,
  size,
  items,
  pins,
  points,
  dataset,
  labels,
  locale,
  mode,
  selected,
}: Inputs) {
  if (mode === 'custom') throw Error('Choose Day, Night or Contrast for PNG export.');
  const full = size === 'full',
    crop = size === 'crop';
  const zoom = full ? 1 : map.getZoom();
  const tileZoom = Math.min(MAX_NATIVE_ZOOM, Math.ceil(zoom));
  const tileSize = 256 * 2 ** (zoom - tileZoom);
  const screen = map.getSize();
  const width = full ? CRS_BASE_SIZE * 2 : Math.round(screen.x * (crop ? 0.6 : 1));
  const height = full ? CRS_BASE_SIZE * 2 : Math.round(screen.y * (crop ? 0.6 : 1));
  const center = map.project(map.getCenter(), zoom);
  const left = full ? 0 : center.x - width / 2,
    top = full ? 0 : center.y - height / 2;
  const scale = full ? 1 : Math.min(2, 3072 / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const context = canvas.getContext('2d');
  if (!context) throw Error('Canvas unavailable');
  const ctx = context;
  ctx.scale(scale, scale);
  ctx.fillStyle = '#193647';
  ctx.fillRect(0, 0, width, height);
  const jobs: Array<() => Promise<void>> = [];
  const filter = map.getPane('tilePane');
  if (filter) ctx.filter = getComputedStyle(filter).filter;
  for (let x = Math.floor(left / tileSize); x < Math.ceil((left + width) / tileSize); x++) {
    for (let y = Math.floor(top / tileSize); y < Math.ceil((top + height) / tileSize); y++) {
      if (!isDayTileInBounds(tileZoom, x, y)) continue;
      jobs.push(async () => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = formatDayTileUrl(tileZoom, x, y);
        try {
          await img.decode();
        } catch {
          throw Error('Tile unavailable. Check the connection and tile server CORS settings.');
        }
        const round = (n: number) => Math.round(n * scale) / scale;
        const a = x * tileSize - left,
          b = y * tileSize - top;
        ctx.drawImage(
          img,
          round(a),
          round(b),
          round(a + tileSize) - round(a),
          round(b + tileSize) - round(b),
        );
      });
    }
  }
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      while (jobs.length) await jobs.pop()!();
    }),
  );
  ctx.filter = 'none';
  const project = (coord: GameCoord) => {
    const pos = map.project(gameToLatLng(coord), zoom);
    return { x: pos.x - left, y: pos.y - top };
  };
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x <= width && y <= height;
  ctx.lineJoin = 'round';
  ctx.textBaseline = 'middle';
  function text(value: string, x: number, y: number, color = '#fff') {
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#0a1629';
    ctx.strokeText(value, x, y);
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
  }
  if (labels) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 15px sans-serif';
    for (const area of dataset.areas.slice(0, 16)) {
      const { x, y } = project(area.center);
      if (inside(x, y)) text(getAreaName(area, locale).toUpperCase(), x, y, '#dcebf4');
    }
  }
  const used: Array<{ x: number; y: number; w: number }> = [];
  function mark(coords: GameCoord, name: string, color: string, badge = '', temporary = false) {
    const { x, y } = project(coords);
    if (!inside(x, y)) return;
    const r = badge ? 15 : 5;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = 'white';
    ctx.lineWidth = badge ? 2 : 1;
    ctx.setLineDash(temporary ? [4, 3] : []);
    ctx.stroke();
    ctx.setLineDash([]);
    if (badge) {
      ctx.textAlign = 'center';
      ctx.font = 'bold 14px sans-serif';
      text(badge, x, y);
    }
    if (!name) return;
    ctx.textAlign = 'left';
    ctx.font = 'bold 13px sans-serif';
    const title = name.length > 30 ? name.slice(0, 28) + '…' : name;
    const w = ctx.measureText(title).width;
    const tx = Math.max(3, Math.min(x - w / 2, width - w - 3));
    for (const ty of [y - r - 11, y + r + 11]) {
      if (
        ty < 9 ||
        ty > height - 20 ||
        used.some((a) => Math.abs(a.y - ty) < 17 && tx < a.x + a.w + 5 && a.x < tx + w + 5)
      )
        continue;
      used.push({ x: tx, y: ty, w });
      text(title, tx, ty);
      break;
    }
  }
  for (const m of items) {
    if (!points.some((p) => p.id === m.id))
      mark(m.coords, getLandmarkDisplayName(m, locale), '#bc2768', m.id === selected ? '★' : '');
  }
  for (const pin of pins) mark(pin.coords, pin.title, pin.color);
  used.length = 0;
  for (const p of points)
    mark(
      p.coords,
      p.name,
      p.id ? '#006e74' : '#e88e13',
      String(p.number ?? (p.id ? '★' : '+')),
      !p.id,
    );
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'right';
  ctx.font = width < 350 ? '9px sans-serif' : '11px sans-serif';
  text('Annotated · map.gtadb.org', width - 8, height - 21);
  text('creativecommons.org/licenses/by/4.0/', width - 8, height - 8);
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(Error('PNG encoding failed'))),
      'image/png',
    ),
  );
}
