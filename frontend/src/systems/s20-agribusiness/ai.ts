import priceJson from './price_model.json';
import spoilJson from './spoilage_model.json';
import { predictLinear, predictLogistic, type LinearModel } from '../model';

// System 20 AI modules.

// ---------------------------------------------- 1. Grading from crate photo (colour segmentation)
export interface CrateSpec { id: string; label: string; ripe: number; turning: number; blemishes: number; seed: number }
export const CRATES: CrateSpec[] = [
  { id: 'A', label: 'Mostly ripe, clean', ripe: 0.9, turning: 0.1, blemishes: 0, seed: 3 },
  { id: 'B', label: 'Mixed ripeness', ripe: 0.55, turning: 0.3, blemishes: 1, seed: 7 },
  { id: 'C', label: 'Green & damaged', ripe: 0.3, turning: 0.2, blemishes: 6, seed: 11 },
];
export const crateSvg = (c: CrateSpec) => {
  let s = c.seed; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const fruits: string[] = []; const spots: string[] = [];
  const n = 20;
  for (let i = 0; i < n; i++) {
    const col = i % 5, row = Math.floor(i / 5);
    const x = 34 + col * 44 + (r() - 0.5) * 6, y = 34 + row * 32 + (r() - 0.5) * 4;
    const k = i / n;
    const fill = k < c.ripe ? '#d7261e' : k < c.ripe + c.turning ? '#ee8a1c' : '#5c9e2f';
    fruits.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="16" fill="${fill}"/><circle cx="${(x - 5).toFixed(1)}" cy="${(y - 6).toFixed(1)}" r="3.5" fill="#ffffff" fill-opacity="0.35"/>`);
    if (i < c.blemishes) spots.push(`<ellipse cx="${(x + 4).toFixed(1)}" cy="${(y + 3).toFixed(1)}" rx="7" ry="5" fill="#4a2a10"/>`);
  }
  // fruit placement is deterministic, so shuffle order visually by drawing in index order
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160" width="240" height="160"><rect width="240" height="160" rx="6" fill="#2f5f96"/>${Array.from({ length: 5 }, (_, i) => `<rect x="0" y="${i * 34}" width="240" height="4" fill="#244b78"/>`).join('')}${fruits.join('')}${spots.join('')}</svg>`;
};
const hsv = (r: number, g: number, b: number) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0; if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return { h: (h * 60 + 360) % 360, s: mx ? d / mx : 0, v: mx }; };
export interface Grade { ripe: number; turning: number; green: number; blemish: number; grade: 'A' | 'B' | 'C' }
export const gradeCrate = (src: string): Promise<Grade> => new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas'); c.width = 240; c.height = 160;
    const ctx = c.getContext('2d', { willReadFrequently: true }); if (!ctx) return reject(new Error('Canvas unavailable'));
    ctx.drawImage(img, 0, 0); const d = ctx.getImageData(0, 0, 240, 160).data;
    let ripe = 0, turning = 0, green = 0, blem = 0;
    for (let i = 0; i < d.length; i += 4) {
      const p = hsv(d[i], d[i + 1], d[i + 2]);
      if (p.h > 190 && p.h < 230) continue; // blue crate
      if (p.v < 0.38 && p.s > 0.4 && p.h >= 10 && p.h <= 45) blem++;
      else if (p.s > 0.45 && p.v > 0.45 && (p.h < 12 || p.h > 345)) ripe++;
      else if (p.s > 0.45 && p.v > 0.5 && p.h >= 12 && p.h < 45) turning++;
      else if (p.s > 0.35 && p.v > 0.3 && p.h >= 70 && p.h <= 140) green++;
    }
    const fruit = ripe + turning + green + blem || 1;
    const g = { ripe: ripe / fruit, turning: turning / fruit, green: green / fruit, blemish: blem / fruit };
    const grade = g.ripe >= 0.75 && g.blemish < 0.02 ? 'A' : g.ripe + g.turning >= 0.6 && g.blemish < 0.06 ? 'B' : 'C';
    resolve({ ...g, grade });
  };
  img.onerror = () => reject(new Error('Photo unreadable'));
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src);
});

// ---------------------------------------------- 2. Price advisor (Trained)
export const PRICE_MODEL = priceJson as LinearModel;
export interface Market { lastWeek: number; lean: boolean; imports: boolean; rainMm: number; festive: boolean }
export const GRADE_FACTOR = { A: 1, B: 0.85, C: 0.55 } as const;
export const priceAdvice = (m: Market, transportPerCrate = 140, coopFeePct = 0.08) => {
  const r = predictLinear(PRICE_MODEL, { price_last_week: m.lastWeek, lean_season: m.lean ? 1 : 0, imports_arriving: m.imports ? 1 : 0, rainfall_mm_last_month: m.rainMm, festive_period: m.festive ? 1 : 0 });
  const gate = (w: number) => Math.max(0, w * (1 - coopFeePct) - transportPerCrate);
  return { wholesale: r.y, low: r.low, high: r.high, farmGate: { A: gate(r.y) * GRADE_FACTOR.A, B: gate(r.y) * GRADE_FACTOR.B, C: gate(r.y) * GRADE_FACTOR.C }, parts: r.parts };
};

// ---------------------------------------------- 3. Matcher (Rules)
export interface Lot { id: string; farmer: string; crates: number; grade: 'A' | 'B' | 'C'; harvested: string; left: number }
export interface Order { id: string; buyer: string; minGrade: 'A' | 'B' | 'C'; crates: number; maxPrice: number; destination: string }
const RANK = { A: 0, B: 1, C: 2 };
export const matchOrders = (lots: Lot[], orders: Order[], gatePrice: Record<'A' | 'B' | 'C', number>, transport = 140) => {
  const left = Object.fromEntries(lots.map((l) => [l.id, l.left]));
  const out: { order: string; lot: string; crates: number; price: number }[] = [];
  // strictest orders first; each takes the lowest grade that still meets it, freshest first,
  // so top-grade produce stays available for buyers who need it
  for (const o of [...orders].sort((a, b) => RANK[a.minGrade] - RANK[b.minGrade])) {
    let need = o.crates;
    const ok = lots.filter((l) => RANK[l.grade] <= RANK[o.minGrade] && gatePrice[l.grade] + transport <= o.maxPrice)
      .sort((a, b) => RANK[b.grade] - RANK[a.grade] || b.harvested.localeCompare(a.harvested));
    for (const l of ok) {
      if (need <= 0) break;
      const take = Math.min(need, left[l.id]);
      if (take <= 0 || (take < 10 && take < left[l.id])) continue;
      out.push({ order: o.id, lot: l.id, crates: take, price: gatePrice[l.grade] });
      left[l.id] -= take; need -= take;
    }
  }
  return out;
};

// ---------------------------------------------- 4. Spoilage risk & route choice (Trained)
export const SPOIL_MODEL = spoilJson as LinearModel;
export interface RouteOption { id: string; name: string; hours: number; temp: number; refrigerated: boolean; freightPerCrate: number }
export const ROUTES: RouteOption[] = [
  { id: 'day', name: 'Standard truck, day', hours: 9, temp: 34, refrigerated: false, freightPerCrate: 110 },
  { id: 'night', name: 'Standard truck, overnight', hours: 10, temp: 27, refrigerated: false, freightPerCrate: 125 },
  { id: 'cold', name: 'Refrigerated truck', hours: 9, temp: 14, refrigerated: true, freightPerCrate: 180 },
];
export const routeOptions = (crates: number, valuePerCrate: number, ripeness: number, plasticCrates = true, lossShare = 0.3) =>
  ROUTES.map((r) => {
    const p = predictLogistic(SPOIL_MODEL, { hours_in_transit: r.hours, load_temp_c: r.temp, ripeness_0_1: ripeness, plastic_crates: plasticCrates ? 1 : 0, refrigerated: r.refrigerated ? 1 : 0 }).p;
    const freight = r.freightPerCrate * crates;
    const expectedLoss = p * crates * valuePerCrate * lossShare;
    return { ...r, p, freight, expectedLoss, total: freight + expectedLoss };
  }).sort((a, b) => a.total - b.total);
