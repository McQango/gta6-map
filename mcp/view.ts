import type { LandmarksDataset, RealLandmark } from '../src/types/map';
export interface Pin {
  item: RealLandmark;
  category: string;
  detail: string;
}
export interface View {
  meta: LandmarksDataset['meta'];
  pins: Pin[];
  route: boolean;
  snapshot: boolean;
  message: string;
}
export function website(v: View) {
  const u = new URL('https://mcqango.github.io/gta6-map/?only=1&labels=0&pins=0');
  u.searchParams.set(v.route ? 'stop' : 'highlight', v.pins.map((p) => p.item.id).join(','));
  if (!v.pins.length) u.searchParams.set('blank', '1');
  if (v.snapshot) u.searchParams.set('preview', 'view');
  return u;
}
