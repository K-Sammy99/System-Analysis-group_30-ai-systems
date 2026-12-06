import theftJson from './theft_model.json';
import loadJson from './load_model.json';
import { predictLinear, predictLogistic, type LinearModel } from '../model';

// System 11 AI modules.

// ---------------------------------------------- 1. Non-technical loss detector (Trained model)
export const THEFT_MODEL = theftJson as LinearModel;
export interface MeterFeatures { usage_vs_own_history: number; usage_vs_neighbours: number; zero_reading_days: number; tamper_alerts: number; night_day_ratio: number }
export const theftRisk = (m: MeterFeatures) => predictLogistic(THEFT_MODEL, m as unknown as Record<string, number>);
export const energyBalance = (suppliedKwh: number, billedKwh: number) => {
  const loss = Math.max(0, suppliedKwh - billedKwh);
  const pct = loss / Math.max(1, suppliedKwh);
  // ~8% technical loss is normal on an LV network; the rest is treated as non-technical
  return { loss, pct, nonTechnical: Math.max(0, pct - 0.08), status: pct > 0.18 ? 'High' : pct > 0.1 ? 'Elevated' : 'Normal' };
};

// ---------------------------------------------- 2. Grid load forecaster (Trained model)
export const LOAD_MODEL = loadJson as LinearModel;
export const isEvening = (h: number) => h >= 18 && h <= 22;
export const forecastLoad = (today: number[], tempsTomorrow: number[], weekend: boolean, holiday: boolean, capacityMw: number) =>
  today.map((mw, h) => {
    const r = predictLinear(LOAD_MODEL, { same_hour_yesterday_mw: mw, temperature_c: tempsTomorrow[h], evening_peak: isEvening(h) ? 1 : 0, weekend: weekend ? 1 : 0, public_holiday: holiday ? 1 : 0 });
    const y = Math.max(0, r.y);
    return { hour: h, mw: y, low: Math.max(0, r.low), high: r.high, util: y / capacityMw, parts: r.parts };
  });

// ---------------------------------------------- 3. Consumer bill predictor (Rules)
// Illustrative stepped tariff for the demo — not any utility's published tariff.
export const TARIFF = { bands: [{ upTo: 30, rate: 0.8 }, { upTo: 300, rate: 1.6 }, { upTo: Infinity, rate: 2.1 }], service: 10.7 };
export const priceKwh = (kwh: number) => {
  let left = kwh, prev = 0, cost = 0;
  const lines: { band: string; kwh: number; cost: number }[] = [];
  for (const b of TARIFF.bands) {
    const inBand = Math.max(0, Math.min(left, b.upTo - prev));
    if (inBand > 0) { lines.push({ band: b.upTo === Infinity ? `> ${prev} kWh @ ${b.rate}` : `${prev + 1}–${b.upTo} kWh @ ${b.rate}`, kwh: inBand, cost: inBand * b.rate }); cost += inBand * b.rate; }
    left -= inBand; prev = b.upTo === Infinity ? prev : b.upTo;
  }
  return { cost: cost + TARIFF.service, lines };
};
export const projectBill = (daily: number[], daysInMonth: number, budget?: number) => {
  const soFar = daily.reduce((a, b) => a + b, 0);
  const recent = daily.slice(-7);
  const rate = recent.reduce((a, b) => a + b, 0) / Math.max(1, recent.length);
  const kwh = soFar + rate * (daysInMonth - daily.length);
  const bill = priceKwh(kwh);
  // first day the cumulative projection enters the top band
  let cum = soFar, crossDay: number | null = soFar > 300 ? daily.length : null;
  for (let d = daily.length + 1; d <= daysInMonth && crossDay === null; d++) { cum += rate; if (cum > 300) crossDay = d; }
  const over = budget ? bill.cost - budget : 0;
  // daily kWh that keeps the bill within budget for the rest of the month
  let safeDaily: number | null = null;
  if (budget && over > 0) {
    for (let k = rate; k >= 0; k -= 0.1) { if (priceKwh(soFar + k * (daysInMonth - daily.length)).cost <= budget) { safeDaily = k; break; } }
  }
  return { soFar, rate, kwh, bill, over, crossDay, safeDaily };
};

// ---------------------------------------------- 4. Outage root-cause locator (Rules)
export interface Topo { feeders: { id: string; name: string }[]; transformers: { id: string; feeder: string; customers: string[] }[] }
export const locateOutage = (reported: string[], topo: Topo) => {
  const rep = new Set(reported);
  const tx = topo.transformers.map((t) => ({ ...t, hit: t.customers.filter((c) => rep.has(c)).length })).filter((t) => t.hit > 0);
  if (!tx.length) return null;
  const affected = tx.filter((t) => t.hit / t.customers.length >= 0.5);
  const byFeeder: Record<string, typeof tx> = {};
  affected.forEach((t) => { (byFeeder[t.feeder] ??= []).push(t); });
  const feederHit = Object.entries(byFeeder).find(([, list]) => list.length >= 2);
  if (feederHit) {
    const [fid, list] = feederHit;
    const all = topo.transformers.filter((t) => t.feeder === fid);
    const customers = all.reduce((n, t) => n + t.customers.length, 0);
    return { device: fid, kind: 'Feeder' as const, name: topo.feeders.find((f) => f.id === fid)!.name, confidence: list.length / all.length, affected: customers,
      why: `${list.length} of ${all.length} transformers on this feeder have most customers reporting` };
  }
  const best = [...tx].sort((a, b) => b.hit / b.customers.length - a.hit / a.customers.length || b.hit - a.hit)[0];
  const share = best.hit / best.customers.length;
  return { device: best.id, kind: share >= 0.5 ? 'Transformer' as const : 'Service line' as const, name: `Transformer ${best.id}`, confidence: share, affected: best.customers.length,
    why: share >= 0.5 ? `${best.hit} of ${best.customers.length} customers on ${best.id} reporting; neighbouring transformers normal` : `Only ${best.hit} of ${best.customers.length} customers on ${best.id} reporting: likely a single service line or meter` };
};
