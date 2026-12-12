import L from 'leaflet';
import { gameToLatLng } from '../utils/coords';
import type { linkTargets, LinkView } from '../utils/mapLinks';
import type { GameCoord, RealLandmark } from '../types/map';
type Points = ReturnType<typeof linkTargets>;

export function fitLink(map: L.Map, link: LinkView, points: Points, items: RealLandmark[]) {
  if (link.center) return;
  const positions = points.length
    ? points.map((p) => p.coords)
    : link.query
      ? items.map((i) => i.coords)
      : [];
  if (!positions.length) return;
  const bounds = L.latLngBounds(positions.map(gameToLatLng));
  if (link.zoom !== undefined) map.setView(bounds.getCenter(), link.zoom, { animate: false });
  else map.fitBounds(bounds, { padding: [40, 80], maxZoom: 5.5, animate: false });
}

export function drawLink(
  map: L.Map,
  points: Points,
  select: (id: string) => void,
  save: (pin: { title: string; note: string; color: string; coords: GameCoord }) => boolean,
) {
  const layer = L.layerGroup().addTo(map);
  for (const p of points) {
    const node = document.createElement('span');
    node.className = p.id ? 'linked-target' : 'linked-target temporary';
    node.textContent = String(p.number ?? (p.id ? '★' : '+'));
    const marker = L.marker(gameToLatLng(p.coords), {
      icon: L.divIcon({ html: node, className: 'link-icon', iconSize: [38, 38] }),
      title: p.name,
      alt: p.name,
      zIndexOffset: 3000,
    }).addTo(layer);
    const id = p.id;
    if (id) {
      marker.on('click', () => select(id));
      continue;
    }
    const body = document.createElement('div');
    body.className = 'link-card';
    const name = document.createElement('strong'),
      desc = document.createElement('p'),
      button = document.createElement('button');
    name.textContent = p.name;
    desc.textContent = p.description;
    button.textContent = 'Save to my pins';
    button.onclick = () => {
      const ok = save({ title: p.name, note: p.description, coords: p.coords, color: '#ffb347' });
      button.textContent = ok ? 'Saved to pins' : 'Could not save pin';
      button.disabled = ok;
    };
    body.append(name, desc, button);
    marker.bindPopup(body, { maxWidth: 230, autoPanPadding: [30, 85] });
  }
  return () => {
    layer.remove();
  };
}
