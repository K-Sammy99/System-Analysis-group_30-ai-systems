import failureJson from './failure_model.json';
import { predictLogistic, type LinearModel } from '../model';

// System 09 AI modules.

// ---------------------------------------------- 1. Vision defect detector (classical vision on pixels)
// Calibrated camera geometry for the generated 120×240 frames: the bottle interior runs from y=208 (base)
// to y=58 (neck); target fill line is at y=82. Cap region: y 18–34 around the centre.
export const GEOM = { W: 120, H: 240, base: 208, neck: 58, target: 82, capTop: 18, capBottom: 34 };
export interface Bottle { id: string; fillY: number; cap: boolean; labelTilt: number }

export const bottleSvg = (b: Bottle) => {
  const { W, H, base, neck } = GEOM;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#20242c"/>
<defs><clipPath id="c"><path d="M48 ${neck - 22} H72 V${neck} Q92 ${neck + 18} 92 ${neck + 40} V${base} Q92 ${base + 10} 82 ${base + 10} H38 Q28 ${base + 10} 28 ${base} V${neck + 40} Q28 ${neck + 18} 48 ${neck} Z"/></clipPath></defs>
<path d="M48 ${neck - 22} H72 V${neck} Q92 ${neck + 18} 92 ${neck + 40} V${base} Q92 ${base + 10} 82 ${base + 10} H38 Q28 ${base + 10} 28 ${base} V${neck + 40} Q28 ${neck + 18} 48 ${neck} Z" fill="#cfd8dc" fill-opacity="0.25" stroke="#9aa6ad" stroke-width="2"/>
<g clip-path="url(#c)"><rect x="0" y="${b.fillY}" width="${W}" height="${H - b.fillY}" fill="#c8702a"/></g>
<g transform="rotate(${b.labelTilt} 60 160)"><rect x="29" y="140" width="62" height="40" fill="#f4e04d"/><text x="60" y="164" font-size="10" text-anchor="middle" font-family="Arial" fill="#7a3b0c">GOLDEN</text></g>
${b.cap ? `<rect x="45" y="${GEOM.capTop}" width="30" height="${GEOM.capBottom - GEOM.capTop}" rx="3" fill="#d62f2f"/>` : ''}</svg>`;
};

export const inspect = (src: string): Promise<{ fillPct: number; cap: boolean; pass: boolean; reasons: string[] }> => new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas'); c.width = GEOM.W; c.height = GEOM.H;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (!ctx) return reject(new Error('Canvas unavailable'));
    ctx.drawImage(img, 0, 0, GEOM.W, GEOM.H);
    const px = (x: number, y: number) => ctx.getImageData(x, y, 1, 1).data;
    const isLiquid = (d: Uint8ClampedArray) => d[0] > 150 && d[1] > 80 && d[1] < 140 && d[2] < 80;
    // fill line: scan centre column from the base upwards, stopping at the label band
    let top = GEOM.base;
    for (let y = GEOM.base; y >= GEOM.neck - 20; y--) {
      if (y >= 138 && y <= 182) { top = y; continue; } // label occludes; assume liquid continues
      if (isLiquid(px(60, y))) top = y; else if (y < 138) break;
    }
    const fillPct = ((GEOM.base - top) / (GEOM.base - GEOM.target)) * 100;
    let capPx = 0;
    for (let y = GEOM.capTop; y < GEOM.capBottom; y++) for (let x = 48; x < 72; x += 2) { const d = px(x, y); if (d[0] > 180 && d[1] < 90 && d[2] < 90) capPx++; }
    const cap = capPx > 30;
    const reasons: string[] = [];
    if (fillPct < 95) reasons.push(`Under-filled: ${fillPct.toFixed(1)}% of target`);
    if (fillPct > 105) reasons.push(`Over-filled: ${fillPct.toFixed(1)}% of target`);
    if (!cap) reasons.push('Cap missing');
    resolve({ fillPct, cap, pass: reasons.length === 0, reasons });
  };
  img.onerror = () => reject(new Error('Frame unreadable'));
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src);
});

// ---------------------------------------------- 2. Failure predictor (Trained model)
export const FAILURE_MODEL = failureJson as LinearModel;
export const failureRisk = (m: { vibration_rms_mm_s: number; bearing_temp_c: number; motor_current_a: number; hours_since_service: number }) => predictLogistic(FAILURE_MODEL, m);

// ---------------------------------------------- 3. Schedule optimiser (Rules)
export interface POrder { id: string; product: string; ml: number; qty: number; dueH: number }
export const simulate = (orders: POrder[], speedBpm = 300, changeoverMin = 45) => {
  let t = 0, prev = 0, changeovers = 0;
  const rows = orders.map((o) => {
    if (prev && prev !== o.ml) { t += changeoverMin; changeovers++; }
    prev = o.ml;
    const start = t; t += o.qty / speedBpm;
    return { ...o, startMin: start, endMin: t, late: t / 60 > o.dueH };
  });
  return { rows, changeovers, makespanH: t / 60, late: rows.filter((r) => r.late).length };
};
const cost = (r: ReturnType<typeof simulate>) => r.late * 10000 + r.changeovers * 100 + r.makespanH;
const groupedEdd = (orders: POrder[]) => {
  const groups: Record<number, POrder[]> = {};
  orders.forEach((o) => { (groups[o.ml] ??= []).push(o); });
  return Object.values(groups).map((g) => [...g].sort((a, b) => a.dueH - b.dueH)).sort((a, b) => a[0].dueH - b[0].dueH).flat();
};
// Exhaustive search over every sequence for small order books (7 orders = 5,040 sequences), minimising
// late orders first, then changeovers, then finish time. Larger books fall back to grouped earliest-due-date.
export const optimiseSchedule = (orders: POrder[]) => {
  if (orders.length > 8) return groupedEdd(orders);
  let best = groupedEdd(orders), bestCost = cost(simulate(best));
  const perm = (rest: POrder[], acc: POrder[]) => {
    if (!rest.length) { const c = cost(simulate(acc)); if (c < bestCost) { bestCost = c; best = acc; } return; }
    rest.forEach((o, i) => perm([...rest.slice(0, i), ...rest.slice(i + 1)], [...acc, o]));
  };
  perm(orders, []);
  return best;
};

// ---------------------------------------------- 4. Root-cause correlation (Rules)
export const pearson = (x: number[], y: number[]) => {
  const n = x.length, mx = x.reduce((a, b) => a + b, 0) / n, my = y.reduce((a, b) => a + b, 0) / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) ** 2; syy += (y[i] - my) ** 2; }
  return sxy / Math.sqrt(sxx * syy || 1);
};

// ---------------------------------------------- OEE
export const oee = (plannedMin: number, downMin: number, total: number, good: number, idealBpm: number) => {
  const run = Math.max(0, plannedMin - downMin);
  const availability = run / plannedMin;
  const performance = Math.min(1, total / (run * idealBpm || 1));
  const quality = total ? good / total : 1;
  return { availability, performance, quality, oee: availability * performance * quality };
};
