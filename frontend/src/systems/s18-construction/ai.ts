import materialJson from './material_model.json';
import delayJson from './delay_model.json';
import { predictLinear, predictLogistic, type LinearModel } from '../model';

// System 18 AI modules.

// ---------------------------------------------- 1. PPE detector (colour regions in a calibrated entrance frame)
export interface Worker { id: string; helmet: 'yellow' | 'white' | 'orange' | null; vest: 'lime' | 'orange' | null; shirt: string; skin: string; cap?: boolean }
const HELMET = { yellow: '#f6c500', white: '#f4f4f0', orange: '#ff7a1a' };
const VEST = { lime: '#c6f000', orange: '#ff6a00' };
// head region: x 60–100, y 18–40 · torso region: x 52–108, y 62–112 (frame 160×220)
export const workerSvg = (w: Worker) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 220" width="160" height="220">
<rect width="160" height="220" fill="#b8c2c9"/><rect y="180" width="160" height="40" fill="#8a7f72"/><line x1="0" y1="182" x2="160" y2="182" stroke="#e33" stroke-width="2" stroke-dasharray="6 4"/>
<rect x="56" y="60" width="48" height="60" rx="10" fill="${w.shirt}"/>
${w.vest ? `<path d="M56 64 h48 v52 h-48 z" fill="${VEST[w.vest]}"/><rect x="56" y="92" width="48" height="5" fill="#e0e0e0"/><rect x="77" y="64" width="6" height="52" fill="${w.shirt}"/>` : ''}
<rect x="60" y="118" width="16" height="62" fill="#2b3a55"/><rect x="84" y="118" width="16" height="62" fill="#2b3a55"/>
<circle cx="80" cy="44" r="15" fill="${w.skin}"/><rect x="74" y="56" width="12" height="6" fill="${w.skin}"/>
${w.helmet ? `<path d="M62 40 Q64 18 80 18 Q96 18 98 40 Z" fill="${HELMET[w.helmet]}"/><rect x="60" y="38" width="40" height="4" rx="2" fill="${HELMET[w.helmet]}"/>` : w.cap ? '<path d="M66 36 Q68 26 80 26 Q92 26 94 36 Z" fill="#203060"/>' : '<path d="M66 34 Q70 27 80 27 Q90 27 94 34" fill="#1a1a1a"/>'}
</svg>`;
const hsv = (r: number, g: number, b: number) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0; if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return { h: (h * 60 + 360) % 360, s: mx ? d / mx : 0, v: mx }; };
export const checkPPE = (src: string): Promise<{ helmet: boolean; vest: boolean; helmetShare: number; vestShare: number }> => new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas'); c.width = 160; c.height = 220;
    const ctx = c.getContext('2d', { willReadFrequently: true }); if (!ctx) return reject(new Error('Canvas unavailable'));
    ctx.drawImage(img, 0, 0); const d = ctx.getImageData(0, 0, 160, 220).data;
    const share = (x0: number, x1: number, y0: number, y1: number, test: (p: { h: number; s: number; v: number }) => boolean) => {
      let n = 0, hit = 0;
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * 160 + x) * 4; n++; if (test(hsv(d[i], d[i + 1], d[i + 2]))) hit++; }
      return hit / n;
    };
    const hard = (p: { h: number; s: number; v: number }) => (p.s > 0.6 && p.v > 0.8 && ((p.h >= 15 && p.h <= 55))) || (p.s < 0.06 && p.v > 0.93);
    const hiVis = (p: { h: number; s: number; v: number }) => p.s > 0.75 && p.v > 0.85 && ((p.h >= 60 && p.h <= 90) || (p.h >= 18 && p.h <= 32));
    const helmetShare = share(60, 100, 18, 40, hard), vestShare = share(52, 108, 62, 112, hiVis);
    resolve({ helmet: helmetShare > 0.3, vest: vestShare > 0.35, helmetShare, vestShare });
  };
  img.onerror = () => reject(new Error('Frame unreadable'));
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src);
});

// ---------------------------------------------- 2. Material forecaster (Trained)
export const MATERIAL_MODEL = materialJson as LinearModel;
export interface DayPlan { date: string; area: number; activity: 'Concreting' | 'Blockwork' | 'Finishing'; workers: number; rain: boolean }
export const cementForDay = (p: DayPlan) => Math.max(0, predictLinear(MATERIAL_MODEL, { area_planned_m2: p.area, concrete_area_m2: p.activity === 'Concreting' ? p.area : 0, blockwork_area_m2: p.activity === 'Blockwork' ? p.area : 0, workers_on_site: p.workers, rain: p.rain ? 1 : 0 }).y);
export const cementPlan = (days: DayPlan[], stock: number, leadDays: number, safetyDays = 2) => {
  const use = days.map(cementForDay);
  let left = stock; let runOut: number | null = null;
  use.forEach((u, i) => { left -= u; if (left < 0 && runOut === null) runOut = i; });
  const avg = use.reduce((a, b) => a + b, 0) / Math.max(1, use.length);
  const need = use.reduce((a, b) => a + b, 0);
  const order = Math.max(0, Math.ceil((need + safetyDays * avg - stock) / 10) * 10);
  const cover = (() => { let s = stock, d = 0; for (const u of use) { if (s < u) return d + s / Math.max(1, u); s -= u; d++; } return d; })();
  return { use, need, cover, runOut, order, urgent: cover <= leadDays + 0.5 };
};

// ---------------------------------------------- 3. Delay predictor (Trained)
export const DELAY_MODEL = delayJson as LinearModel;
export interface Milestone { id: string; name: string; plannedPct: number; actualPct: number; rainDays: number; lateDeliveries: number; changeOrders: number; crewChange: number; done?: boolean }
export const delayRisk = (m: Milestone) => predictLogistic(DELAY_MODEL, { schedule_gap_pct: m.plannedPct - m.actualPct, rain_days_4w: m.rainDays, late_deliveries_4w: m.lateDeliveries, change_orders: m.changeOrders, crew_change_pct: m.crewChange });
export const delayDrivers = (m: Milestone) => [
  m.plannedPct - m.actualPct >= 5 && `${m.plannedPct - m.actualPct}% behind plan`, m.lateDeliveries >= 2 && `${m.lateDeliveries} late deliveries`,
  m.changeOrders >= 2 && `${m.changeOrders} change orders`, m.rainDays >= 5 && `${m.rainDays} rain days`, m.crewChange <= -10 && `crew down ${-m.crewChange}%`,
].filter(Boolean) as string[];

// ---------------------------------------------- 4. Clash checker (bounding boxes)
export interface Element { id: string; name: string; trade: 'Structure' | 'HVAC' | 'Plumbing' | 'Electrical'; min: [number, number, number]; max: [number, number, number] }
const CLEARANCE: Record<string, number> = { HVAC: 0.1, Plumbing: 0.05, Electrical: 0.05, Structure: 0 };
export const clashes = (els: Element[]) => {
  const out: { a: Element; b: Element; kind: 'Hard' | 'Soft'; amount: number }[] = [];
  for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) {
    const a = els[i], b = els[j];
    if (a.trade === b.trade) continue;
    const gap = [0, 1, 2].map((k) => Math.max(a.min[k] - b.max[k], b.min[k] - a.max[k]));
    const maxGap = Math.max(...gap);
    if (maxGap < 0) out.push({ a, b, kind: 'Hard', amount: Math.round(-maxGap * 1000) });
    else {
      const need = Math.max(CLEARANCE[a.trade], CLEARANCE[b.trade]);
      // clearance applies only when the boxes overlap in the other two axes
      const axis = gap.indexOf(maxGap);
      const overlapOthers = [0, 1, 2].filter((k) => k !== axis).every((k) => gap[k] < 0);
      if (overlapOthers && maxGap < need - 1e-6) out.push({ a, b, kind: 'Soft', amount: Math.round(maxGap * 1000) });
    }
  }
  return out;
};
