import fillJson from './bin_fill_model.json';
import { predictLinear, type LinearModel } from '../model';

// System 13 AI modules.

// ---------------------------------------------- 1. Fill forecast (Trained) + route optimiser (heuristic)
export const FILL_MODEL = fillJson as LinearModel;
export interface Bin { id: string; area: string; x: number; y: number; households: number; commercial: boolean; fill: number }
export interface Day { market: boolean; rainy: boolean; festive: boolean }
export const dailyGain = (b: Bin, d: Day) => predictLinear(FILL_MODEL, { households_served: b.households, commercial_area: b.commercial ? 1 : 0, market_day: d.market ? 1 : 0, rainy_season: d.rainy ? 1 : 0, festive_period: d.festive ? 1 : 0 });
export const needsCollection = (b: Bin, d: Day) => {
  const g = Math.max(0, dailyGain(b, d).y);
  const tomorrow = b.fill + g;
  return { gain: g, tomorrow, need: b.fill >= 70 || tomorrow >= 100, reason: b.fill >= 70 ? `${Math.round(b.fill)}% full now` : tomorrow >= 100 ? `will overflow (~${Math.round(tomorrow)}%) before next round` : '' };
};
export interface Pt { id: string; x: number; y: number }
const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
export const pathLength = (path: Pt[]) => path.slice(1).reduce((s, p, i) => s + dist(path[i], p), 0);
export const planRoute = (stops: Pt[], depot: Pt, end: Pt) => {
  const left = [...stops]; const order: Pt[] = [];
  let cur = depot;
  while (left.length) { let bi = 0; left.forEach((p, i) => { if (dist(cur, p) < dist(cur, left[bi])) bi = i; }); cur = left.splice(bi, 1)[0]; order.push(cur); }
  let path = [depot, ...order, end];
  let improved = true;
  while (improved) {
    improved = false;
    for (let i = 1; i < path.length - 2; i++) for (let k = i + 1; k < path.length - 1; k++) {
      const cand = [...path.slice(0, i), ...path.slice(i, k + 1).reverse(), ...path.slice(k + 1)];
      if (pathLength(cand) < pathLength(path) - 1e-9) { path = cand; improved = true; }
    }
  }
  return { path, km: pathLength(path) };
};

// ---------------------------------------------- 2. Recycling vision sorter (colour features + nearest centroid)
export const MATERIALS = ['PET plastic', 'Aluminium', 'Cardboard', 'Glass', 'Organic'] as const;
export type Material = typeof MATERIALS[number];
export interface Item { id: string; kind: Material; seed: number; variant?: 'amber' | 'dirty' }
const BG = '#3a3f47';
export const itemSvg = (it: Item) => {
  const r = (k: number) => { const v = Math.sin(it.seed * 97.3 + k * 13.1) * 43758.5453; return v - Math.floor(v); };
  const rot = Math.round((r(1) - 0.5) * 50);
  let body = '';
  if (it.kind === 'PET plastic') body = `<rect x="44" y="22" width="32" height="80" rx="12" fill="${it.variant === 'dirty' ? '#a7b39a' : '#bfe3f5'}" fill-opacity="0.9" stroke="#e8f6fc" stroke-width="2"/><rect x="52" y="12" width="16" height="12" rx="2" fill="#2f7dd1"/><rect x="44" y="50" width="32" height="18" fill="#e53935"/>`;
  if (it.kind === 'Aluminium') body = `<rect x="42" y="26" width="36" height="70" rx="6" fill="#9ea7ad"/><rect x="47" y="30" width="7" height="62" fill="#f4f7f8"/><rect x="66" y="30" width="3" height="62" fill="#dfe4e6"/><rect x="42" y="50" width="36" height="22" fill="${r(2) > 0.5 ? '#c62828' : '#1565c0'}"/><ellipse cx="60" cy="27" rx="18" ry="4" fill="#cfd6d9"/>`;
  if (it.kind === 'Cardboard') body = `<rect x="28" y="34" width="64" height="52" fill="#b9895a"/><rect x="28" y="34" width="64" height="10" fill="#a87a4d"/><line x1="60" y1="34" x2="60" y2="86" stroke="#8d6239" stroke-width="3"/>`;
  if (it.kind === 'Glass') body = `<rect x="46" y="38" width="28" height="62" rx="9" fill="${it.variant === 'amber' ? '#8a5a2b' : '#2e7d4f'}" fill-opacity="0.95"/><rect x="54" y="16" width="12" height="26" fill="${it.variant === 'amber' ? '#7a4d22' : '#25693f'}"/><rect x="50" y="44" width="4" height="48" fill="#cfe8d8" fill-opacity="0.5"/>`;
  if (it.kind === 'Organic') body = `<path d="M30 80 Q45 40 70 38 Q88 40 92 60 Q70 50 52 66 Q40 78 30 80Z" fill="#d9b23a"/><circle cx="76" cy="78" r="13" fill="#e07b24"/><path d="M36 86 Q60 92 84 90" stroke="#6b4a1f" stroke-width="5" fill="none"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120"><rect width="120" height="120" fill="${BG}"/><g transform="rotate(${rot} 60 60)">${body}</g></svg>`;
};
const rgb2hsv = (r: number, g: number, b: number) => {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let h = 0;
  if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s: max ? d / max : 0, v: max };
};
export type Features = [number, number, number, number, number, number]; // cos h·s, sin h·s, saturation, brightness, highlight share, metallic-grey share
export const features = (src: string): Promise<Features> => new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas'); c.width = 60; c.height = 60;
    const ctx = c.getContext('2d', { willReadFrequently: true }); if (!ctx) return reject(new Error('Canvas unavailable'));
    ctx.drawImage(img, 0, 0, 60, 60);
    const d = ctx.getImageData(0, 0, 60, 60).data;
    let n = 0, hc = 0, hs = 0, ss = 0, vs = 0, hi = 0, grey = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (Math.abs(d[i] - 0x3a) + Math.abs(d[i + 1] - 0x3f) + Math.abs(d[i + 2] - 0x47) < 18) continue; // conveyor belt
      const { h, s, v } = rgb2hsv(d[i], d[i + 1], d[i + 2]);
      n++; hc += Math.cos((h * Math.PI) / 180) * s; hs += Math.sin((h * Math.PI) / 180) * s; ss += s; vs += v; if (v > 0.88 && s < 0.12) hi++; if (s < 0.12 && v > 0.45 && v < 0.85) grey++;
    }
    if (!n) return reject(new Error('Empty frame'));
    resolve([hc / n, hs / n, ss / n, vs / n, hi / n, grey / n]);
  };
  img.onerror = () => reject(new Error('Frame unreadable'));
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src);
});
export type Centroids = Record<Material, Features>;
export const fitCentroids = async (perClass = 4): Promise<Centroids> => {
  const out = {} as Centroids;
  for (const m of MATERIALS) {
    const fs = await Promise.all(Array.from({ length: perClass }, (_, i) => features(itemSvg({ id: 'ref', kind: m, seed: 1000 + i }))));
    out[m] = fs[0].map((_, k) => fs.reduce((s, f) => s + f[k], 0) / fs.length) as Features;
  }
  return out;
};
const WEIGHTS: Features = [2, 2, 1.5, 1.5, 4, 4];
export const classify = (f: Features, C: Centroids) => {
  const d = MATERIALS.map((m) => ({ m, d: Math.sqrt(f.reduce((s, x, k) => s + WEIGHTS[k] * (x - C[m][k]) ** 2, 0)) })).sort((a, b) => a.d - b.d);
  const e = d.map((x) => Math.exp(-x.d * 12)); const z = e.reduce((a, b) => a + b, 0);
  return { material: d[0].m, confidence: e[0] / z, runnerUp: d[1].m, ranking: d.map((x, i) => ({ m: x.m, p: e[i] / z })) };
};

// ---------------------------------------------- 3. Illegal dumping detector (Rules: distance clustering)
export interface Report { id: string; x: number; y: number; size: 'Small' | 'Medium' | 'Large'; nearDrain: boolean; area: string; status: 'Open' | 'Cleared'; at: string }
const SIZE_W = { Small: 1, Medium: 2, Large: 4 };
export const clusterReports = (reports: Report[], radiusKm = 0.25) => {
  const open = reports.filter((r) => r.status === 'Open');
  const parent = open.map((_, i) => i);
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  open.forEach((a, i) => open.forEach((b, j) => { if (j > i && Math.hypot(a.x - b.x, a.y - b.y) <= radiusKm) parent[find(j)] = find(i); }));
  const groups: Record<number, Report[]> = {};
  open.forEach((r, i) => { (groups[find(i)] ??= []).push(r); });
  return Object.values(groups).map((g, i) => {
    const cleared = reports.filter((r) => r.status === 'Cleared' && g.some((x) => Math.hypot(r.x - x.x, r.y - x.y) <= radiusKm)).length;
    const drain = g.some((r) => r.nearDrain);
    const score = g.reduce((s, r) => s + SIZE_W[r.size], 0) + g.length + (drain ? 3 : 0) + cleared * 2;
    return { no: i + 1, reports: g, area: g[0].area, x: g.reduce((s, r) => s + r.x, 0) / g.length, y: g.reduce((s, r) => s + r.y, 0) / g.length, drain, repeat: cleared, score,
      action: cleared > 0 || g.length >= 3 ? 'Clear now and install signage / camera' : drain ? 'Clear within 24 h (drain flooding risk)' : 'Schedule clean-up' };
  }).sort((a, b) => b.score - a.score);
};

// ---------------------------------------------- 4. Citizen recycling guide (Rules)
export const GUIDE: { item: string; words: string[]; bin: string; tip: string; dropoff: string }[] = [
  { item: 'Water sachets', words: ['sachet', 'pure water', 'water bag', 'plastic bag', 'nylon', 'polythene'], bin: 'Blue bin: plastic film', tip: 'Shake dry and bundle about 20 together.', dropoff: 'Any community collection point' },
  { item: 'Plastic bottles (PET)', words: ['bottle', 'pet', 'soft drink', 'mineral water bottle', 'plastic bottle'], bin: 'Blue bin: PET plastic', tip: 'Empty, squash and put the cap back on.', dropoff: 'Kerbside or collection point' },
  { item: 'Drink cans', words: ['can', 'tin', 'milo tin', 'malt can', 'aluminium', 'aluminum'], bin: 'Yellow bin: metals', tip: 'Rinse and crush.', dropoff: 'Kerbside or scrap buyers' },
  { item: 'Cardboard & paper', words: ['carton', 'cardboard', 'box', 'paper', 'newspaper', 'pizza box'], bin: 'Green bin: paper', tip: 'Flatten; greasy pizza boxes go to organics.', dropoff: 'Kerbside' },
  { item: 'Glass bottles', words: ['glass', 'beer bottle', 'jar'], bin: 'Collection point only', tip: 'Do not break; return beer bottles to the shop for deposit.', dropoff: 'Glass bank at the market' },
  { item: 'Food & garden waste', words: ['food', 'peel', 'leftover', 'leaves', 'grass', 'banana', 'plantain', 'organic'], bin: 'Brown bin: organics', tip: 'No plastic bags inside.', dropoff: 'Composting site' },
  { item: 'Batteries & phones', words: ['battery', 'batteries', 'phone', 'charger', 'e-waste', 'electronic'], bin: 'Never in household bins', tip: 'Tape battery ends.', dropoff: 'E-waste drop-off at the assembly office' },
  { item: 'Medicines & needles', words: ['medicine', 'drug', 'needle', 'syringe', 'tablet'], bin: 'Never in household bins', tip: 'Keep in original pack.', dropoff: 'Return to any pharmacy' },
];
export const askGuide = (q: string) => {
  const t = ` ${q.toLowerCase().replace(/[^a-z0-9 -]/g, ' ').replace(/\s+/g, ' ')} `;
  const hits = GUIDE.map((g) => ({ g, n: g.words.filter((w) => t.includes(` ${w} `) || t.includes(` ${w}s `)).reduce((s, w) => s + w.split(' ').length, 0) })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n);
  return hits.length ? hits[0].g : null;
};
