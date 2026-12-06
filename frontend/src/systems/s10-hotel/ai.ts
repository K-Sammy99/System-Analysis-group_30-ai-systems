import occJson from './occupancy_model.json';
import { predictLinear, type LinearModel } from '../model';

// System 10 AI modules.

// ---------------------------------------------- 1. Occupancy forecaster (Trained model)
export const OCC_MODEL = occJson as LinearModel;
export interface DayInfo { date: string; daysAhead: number; shareBooked: number; weekend: boolean; event?: string; peak: boolean }
export const forecastDay = (d: DayInfo) => {
  const r = predictLinear(OCC_MODEL, { days_ahead: d.daysAhead, share_booked: d.shareBooked, weekend: d.weekend ? 1 : 0, city_event: d.event ? 1 : 0, peak_season: d.peak ? 1 : 0 });
  const clamp = (x: number) => Math.min(1, Math.max(d.shareBooked, x));
  return { occ: clamp(r.y), low: clamp(r.low), high: clamp(r.high), parts: r.parts };
};

// ---------------------------------------------- 2. Dynamic rate recommender (Rules)
export interface RoomType { id: string; name: string; base: number; floor: number; ceiling: number; rooms: number }
export const BANDS = [
  { max: 0.5, mult: 0.85, label: 'Low demand: −15%' },
  { max: 0.7, mult: 1.0, label: 'Normal demand: base rate' },
  { max: 0.85, mult: 1.15, label: 'High demand: +15%' },
  { max: Infinity, mult: 1.3, label: 'Very high demand: +30%' },
];
export const recommendRate = (t: RoomType, occ: number) => {
  const band = BANDS.find((b) => occ < b.max)!;
  const raw = Math.round((t.base * band.mult) / 5) * 5;
  const rate = Math.min(t.ceiling, Math.max(t.floor, raw));
  const reason = band.label + (rate !== raw ? (rate === t.ceiling ? ' (capped at ceiling)' : ' (raised to floor)') : '');
  return { rate, reason };
};

// ---------------------------------------------- 3. Service request router (Rules)
export const DEPARTMENTS: Record<string, Record<string, number>> = {
  Housekeeping: { towel: 3, sheet: 2, bed: 1, clean: 3, cleaning: 3, pillow: 2, blanket: 2, toilet_paper: 3, 'toilet paper': 3, soap: 2, shampoo: 2, bin: 1, dirty: 2, iron: 1 },
  Maintenance: { leak: 3, leaking: 3, broken: 3, 'not working': 3, ac: 2, 'air conditioner': 3, aircon: 3, light: 2, bulb: 2, shower: 2, tap: 2, 'no water': 3, 'hot water': 3, tv: 2, socket: 2, door: 1, lock: 2, wifi: 1, smoke: 2, power: 2 },
  'Room service': { food: 3, breakfast: 3, dinner: 3, lunch: 3, menu: 2, drink: 2, water: 1, coffee: 2, tea: 2, order: 2, hungry: 3, jollof: 3, sandwich: 3 },
  'Front desk': { taxi: 3, checkout: 3, 'check out': 3, 'late checkout': 3, bill: 2, invoice: 2, key: 2, 'locked out': 3, wake: 2, 'wake-up': 3, airport: 3, directions: 2, extend: 2, receipt: 2 },
};
const URGENT = ['leak', 'leaking', 'no water', 'locked out', 'smoke', 'fire', 'flood', 'urgent', 'emergency', 'sparks', 'power'];
export const routeRequest = (text: string) => {
  const t = ` ${text.toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').replace(/\s+/g, ' ')} `;
  const scores = Object.entries(DEPARTMENTS).map(([dept, kw]) => {
    const hits = Object.entries(kw).filter(([k]) => t.includes(` ${k.replace('_', ' ')} `) || t.includes(` ${k.replace('_', ' ')}s `));
    return { dept, score: hits.reduce((s, [, w]) => s + w, 0), hits: hits.map(([k]) => k.replace('_', ' ')) };
  }).sort((a, b) => b.score - a.score);
  const best = scores[0].score > 0 ? scores[0] : { dept: 'Front desk', score: 0, hits: [] as string[] };
  const urgentHits = URGENT.filter((u) => t.includes(` ${u} `) || t.includes(` ${u}s `));
  const urgent = urgentHits.length > 0;
  const total = scores.reduce((s, x) => s + x.score, 0);
  const confidence = total ? best.score / total : 0;
  const targetMin = urgent ? 15 : 45;
  const reply = `Thank you. Your request has been sent to ${best.dept}${urgent ? ' as urgent' : ''}; someone will attend within ${targetMin} minutes.`;
  return { dept: best.dept, hits: best.hits, urgent, urgentHits, confidence, targetMin, reply, scores };
};

// ---------------------------------------------- 4. Housekeeping prioritiser (Rules)
export interface RoomRec { no: string; type: string; status: 'Occupied' | 'Dirty' | 'Clean' | 'Inspected'; checkout?: boolean }
export interface Arrival { id: string; guest: string; type: string; etaH: number; vip?: boolean; room?: string; checkedIn?: boolean }
export const prioritise = (rooms: RoomRec[], arrivals: Arrival[], attendants: string[], nowH = 10) => {
  const dirty = rooms.filter((r) => r.status === 'Dirty');
  const readyByType: Record<string, number> = {};
  rooms.filter((r) => r.status === 'Clean' || r.status === 'Inspected').forEach((r) => { readyByType[r.type] = (readyByType[r.type] ?? 0) + 1; });
  const pending = arrivals.filter((a) => !a.checkedIn).sort((a, b) => a.etaH - b.etaH);
  // arrivals not covered by an already-clean room of their type create demand
  const demand: Record<string, Arrival[]> = {};
  const spare = { ...readyByType };
  pending.forEach((a) => { if ((spare[a.type] ?? 0) > 0) spare[a.type]--; else (demand[a.type] ??= []).push(a); });
  const scored = dirty.map((r) => {
    const need = demand[r.type]?.shift();
    let score = r.checkout ? 20 : 10, why = r.checkout ? 'Check-out clean' : 'Stay-over service';
    if (need) { score = 100 + (need.vip ? 30 : 0) + Math.max(0, 24 - (need.etaH - nowH) * 3); why = `Needed for ${need.vip ? 'VIP ' : ''}${need.guest} arriving ${need.etaH}:00`; }
    return { room: r, score, why };
  }).sort((a, b) => b.score - a.score);
  const free = attendants.map((name) => ({ name, at: nowH }));
  return scored.map((x) => {
    free.sort((a, b) => a.at - b.at);
    const who = free[0];
    const mins = x.room.checkout ? 35 : 20;
    who.at += mins / 60;
    const h = Math.floor(who.at), m = Math.round((who.at - h) * 60);
    return { ...x, attendant: who.name, ready: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}` };
  });
};
