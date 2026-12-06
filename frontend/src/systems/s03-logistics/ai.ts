import etaJson from './eta_model.json';
import { predictLinear, type LinearModel } from '../model';

// System 03 AI modules.

export interface Pt { id: string; name: string; lat: number; lng: number }
export const DEPOT: Pt = { id: 'DEPOT', name: 'Depot · Kaase', lat: 6.6602, lng: -1.5927 };

const ROAD_FACTOR = 1.35; // straight-line → typical urban road distance
export const km = (a: Pt, b: Pt) => {
  const R = 6371, toR = Math.PI / 180;
  const dLat = (b.lat - a.lat) * toR, dLng = (b.lng - a.lng) * toR;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * toR) * Math.cos(b.lat * toR) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h)) * ROAD_FACTOR;
};
export const routeKm = (route: Pt[]) => {
  const full = [DEPOT, ...route, DEPOT];
  return full.slice(1).reduce((s, p, i) => s + km(full[i], p), 0);
};

// ---------------------------------------------- 1. Route optimiser (Rules: NN + 2-opt)
export const optimiseRoute = (stops: Pt[]) => {
  const left = [...stops];
  const nn: Pt[] = [];
  let cur = DEPOT;
  while (left.length) {
    let bi = 0;
    left.forEach((p, i) => { if (km(cur, p) < km(cur, left[bi])) bi = i; });
    cur = left.splice(bi, 1)[0];
    nn.push(cur);
  }
  let best = nn, bestKm = routeKm(nn), passes = 0, swaps = 0;
  let improved = true;
  while (improved && passes < 50) {
    improved = false; passes++;
    for (let i = 0; i < best.length - 1; i++) {
      for (let k = i + 1; k < best.length; k++) {
        const cand = [...best.slice(0, i), ...best.slice(i, k + 1).reverse(), ...best.slice(k + 1)];
        const d = routeKm(cand);
        if (d < bestKm - 1e-9) { best = cand; bestKm = d; improved = true; swaps++; }
      }
    }
  }
  return { route: best, km: bestKm, nnKm: routeKm(nn), passes, swaps };
};

// ---------------------------------------------- 2. Predictive maintenance (Rules: z-scores)
export interface Telemetry { engineTemp: number; brakeWear: number; coolantKpa: number; kmSinceService: number }
export const maintenanceRisk = (t: Telemetry, fleet: Telemetry[]) => {
  const stat = (k: keyof Telemetry) => {
    const v = fleet.map((f) => f[k]); const m = v.reduce((a, b) => a + b, 0) / v.length;
    const sd = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, v.length - 1)) || 1;
    return { m, sd, z: (t[k] - m) / sd };
  };
  const temp = stat('engineTemp'), cool = stat('coolantKpa');
  const findings: { component: string; reason: string; weight: number }[] = [];
  if (t.brakeWear >= 80) findings.push({ component: 'Brake pads', reason: `wear ${t.brakeWear}% ≥ 80% threshold`, weight: (t.brakeWear - 60) / 40 });
  if (temp.z >= 1.5) findings.push({ component: 'Cooling system', reason: `engine temp ${t.engineTemp}°C is z = ${temp.z.toFixed(1)} above fleet mean ${temp.m.toFixed(0)}°C`, weight: temp.z / 3 });
  if (cool.z <= -1.5) findings.push({ component: 'Coolant pressure', reason: `pressure ${t.coolantKpa} kPa is z = ${cool.z.toFixed(1)} below fleet mean`, weight: -cool.z / 3 });
  if (t.kmSinceService > 10000) findings.push({ component: 'Scheduled service', reason: `${t.kmSinceService.toLocaleString()} km since last service (> 10,000)`, weight: 0.5 });
  const risk = Math.min(1, findings.reduce((s, f) => s + f.weight, 0) / 1.2);
  return { risk, band: risk >= 0.6 ? 'High' : risk >= 0.3 ? 'Medium' : 'Low', findings, zTemp: temp.z };
};

// ---------------------------------------------- 3. ETA (Trained model)
export const ETA_MODEL = etaJson as LinearModel;
export const predictEta = (distance_km: number, remaining_stops: number, peak: boolean, rain: boolean, heavy: boolean) => {
  const r = predictLinear(ETA_MODEL, { distance_km, remaining_stops, peak_hour: peak ? 1 : 0, rain: rain ? 1 : 0, heavy_truck: heavy ? 1 : 0 });
  return { minutes: Math.max(3, r.y), parts: r.parts };
};

// ---------------------------------------------- 4. Fatigue & safety (Rules)
export const safetyScore = (d: { hoursToday: number; hoursSinceBreak: number; nightHours: number; harshPer100: number }) => {
  const rules: string[] = [];
  let score = 100;
  if (d.hoursToday > 8) { const p = Math.round((d.hoursToday - 8) * 8); score -= p; rules.push(`${d.hoursToday} h today (> 8 h) −${p}`); }
  if (d.hoursSinceBreak > 2) { const p = Math.round((d.hoursSinceBreak - 2) * 10); score -= p; rules.push(`${d.hoursSinceBreak} h since break (> 2 h) −${p}`); }
  if (d.nightHours > 0) { const p = Math.round(d.nightHours * 6); score -= p; rules.push(`${d.nightHours} h night driving −${p}`); }
  if (d.harshPer100 > 2) { const p = Math.round((d.harshPer100 - 2) * 5); score -= p; rules.push(`${d.harshPer100} harsh brakes per 100 km (> 2) −${p}`); }
  score = Math.max(0, score);
  const rest = score < 60 || d.hoursSinceBreak >= 4;
  if (d.hoursSinceBreak >= 4) rules.push('4 h continuous driving → mandatory 30-minute break');
  return { score, rest, rules: rules.length ? rules : ['No deductions'] };
};
