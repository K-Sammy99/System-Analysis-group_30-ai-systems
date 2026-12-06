import attendanceJson from './attendance_model.json';
import botJson from './bot_model.json';
import { predictLinear, predictLogistic, type LinearModel } from '../model';

// System 15 AI modules.

export interface EventRec { id: string; title: string; date: string; venue: string; capacity: number; sold: number; daysLeft: number; followersK: number; price: number; weekend: boolean; tags: string[] }

// ---------------------------------------------- 1. Sales & crowd forecaster (Trained)
export const ATTENDANCE_MODEL = attendanceJson as LinearModel;
export const SHOW_UP = 0.92;
export const forecastSales = (e: EventRec) => {
  const share = e.sold / e.capacity;
  const r = predictLinear(ATTENDANCE_MODEL, { share_sold_now: share, days_to_event: e.daysLeft, headliner_followers_k: e.followersK, ticket_price_ghs: e.price, weekend: e.weekend ? 1 : 0 });
  const clamp = (x: number) => Math.min(1, Math.max(share, x));
  const final = clamp(r.y);
  return { share, final, low: clamp(r.low), high: clamp(r.high), tickets: Math.round(final * e.capacity), attendance: Math.round(final * e.capacity * SHOW_UP), parts: r.parts };
};

// ---------------------------------------------- 2. Bot / scalper detector (Trained)
export const BOT_MODEL = botJson as LinearModel;
export interface Session { seconds_to_checkout: number; tickets_in_order: number; accounts_on_device: number; orders_from_ip_last_hour: number; pointer_events: number }
export const botRisk = (s: Session) => predictLogistic(BOT_MODEL, s as unknown as Record<string, number>);
export const botReasons = (s: Session) => [
  s.seconds_to_checkout < 15 && `checkout in ${s.seconds_to_checkout} s`,
  s.tickets_in_order >= 4 && 'maximum tickets per order',
  s.accounts_on_device > 1 && `${s.accounts_on_device} accounts on one device`,
  s.orders_from_ip_last_hour >= 3 && `${s.orders_from_ip_last_hour} orders from one network in an hour`,
  s.pointer_events < 5 && 'almost no pointer movement',
].filter(Boolean) as string[];

// ---------------------------------------------- 3. Recommender (content-based)
export const recommend = (interests: string[], history: string[], events: EventRec[], k = 4) => {
  const prof: Record<string, number> = {};
  interests.forEach((t) => { prof[t] = (prof[t] ?? 0) + 1; });
  events.filter((e) => history.includes(e.id)).forEach((e) => e.tags.forEach((t) => { prof[t] = (prof[t] ?? 0) + 0.5; }));
  const pn = Math.sqrt(Object.values(prof).reduce((s, x) => s + x * x, 0)) || 1;
  return events.map((e) => {
    const dot = e.tags.reduce((s, t) => s + (prof[t] ?? 0), 0);
    return { e, score: dot / (pn * Math.sqrt(e.tags.length)), match: e.tags.filter((t) => prof[t]) };
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score).slice(0, k);
};

// ---------------------------------------------- 4. Gate queue optimiser (simulation + greedy)
export interface Gate { id: string; name: string; share: number; stewards: number }
export const SCAN_PER_MIN = 4;
// share of arrivals in each 15-minute slot from 14:00 to 19:45 (sums to 1)
export const ARRIVAL_PROFILE = (() => { const raw = Array.from({ length: 24 }, (_, i) => Math.exp(-((i - 13) ** 2) / 18) + 0.05); const z = raw.reduce((a, b) => a + b, 0); return raw.map((x) => x / z); })();
export const slotLabel = (i: number) => `${String(14 + Math.floor(i / 4)).padStart(2, '0')}:${String((i % 4) * 15).padStart(2, '0')}`;
export const simulateGate = (arrivals: number, share: number, stewards: number) => {
  let backlog = 0; let peakWait = 0, peakSlot = 0;
  const cap = Math.max(1, stewards) * SCAN_PER_MIN * 15;
  const waits = ARRIVAL_PROFILE.map((p, i) => {
    backlog = Math.max(0, backlog + arrivals * share * p - cap);
    const w = backlog / (Math.max(1, stewards) * SCAN_PER_MIN);
    if (w > peakWait) { peakWait = w; peakSlot = i; }
    return w;
  });
  return { waits, peakWait, peakSlot };
};
export const planGates = (arrivals: number, gates: Gate[], total: number) => {
  const alloc = gates.map(() => 1);
  for (let k = gates.length; k < total; k++) {
    const w = gates.map((g, i) => simulateGate(arrivals, g.share, alloc[i]).peakWait);
    alloc[w.indexOf(Math.max(...w))]++;
  }
  const result = gates.map((g, i) => ({ ...g, stewards: alloc[i], ...simulateGate(arrivals, g.share, alloc[i]) }));
  const worst = result.reduce((a, b) => (b.peakWait > a.peakWait ? b : a));
  const quiet = result.reduce((a, b) => (b.peakWait < a.peakWait ? b : a));
  return { gates: result, redirect: worst.peakWait > 10 ? `Signs and announcements: send arrivals from ${worst.name} to ${quiet.name}` : null };
};
