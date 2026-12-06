import coversJson from './covers_model.json';
import { predictLinear, type LinearModel } from '../model';

// System 06 AI modules.

export interface MenuItem { id: string; name: string; category: string; price: number; cook: number; allergens?: string; active: boolean }
export interface Ingredient { id: string; name: string; unit: string; cost: number; stock: number }
export interface RecipeLine { item: string; ingredient: string; qty: number }

// ---------------------------------------------- 1. Prep forecaster (Trained model + recipes)
export const COVERS_MODEL = coversJson as LinearModel;
export const forecastCovers = (x: { same_day_last_week: number; weekend: number; payday: number; public_holiday: number; rain: number; promotion: number }) => {
  const r = predictLinear(COVERS_MODEL, x);
  return { covers: Math.max(0, Math.round(r.y)), low: Math.max(0, Math.round(r.low)), high: Math.round(r.high), parts: r.parts };
};
/** Share of each dish in recent sales, assuming 1.25 dishes per cover. */
export const prepPlan = (covers: number, history: string[][], menu: MenuItem[], recipes: RecipeLine[], ingredients: Ingredient[]) => {
  const counts: Record<string, number> = {};
  history.forEach((o) => o.forEach((i) => { counts[i] = (counts[i] ?? 0) + 1; }));
  const mains = menu.filter((m) => m.active && m.category !== 'Drinks');
  const totalMains = mains.reduce((s, m) => s + (counts[m.id] ?? 0), 0) || 1;
  const dishes = menu.filter((m) => m.active).map((m) => {
    const share = (counts[m.id] ?? 0) / (m.category === 'Drinks' ? history.length : totalMains);
    const portions = Math.round(covers * (m.category === 'Drinks' ? share : share * 1.25));
    return { item: m, portions, share };
  });
  const need: Record<string, number> = {};
  dishes.forEach((d) => recipes.filter((r) => r.item === d.item.id).forEach((r) => { need[r.ingredient] = (need[r.ingredient] ?? 0) + r.qty * d.portions; }));
  const lines = ingredients.map((g) => {
    const n = +(need[g.id] ?? 0).toFixed(1);
    const buffer = +(n * 0.1).toFixed(1);
    const order = Math.max(0, Math.ceil(n + buffer - g.stock));
    return { ingredient: g, need: n, buffer, order, cost: order * g.cost };
  });
  return { dishes, lines };
};

// ---------------------------------------------- 2. Kitchen queue sequencer (Rules)
export interface Ticket { id: string; table: string; item: string; cook: number; orderedAt: number; status: 'Queued' | 'Cooking' | 'Ready' }
export const sequence = (tickets: Ticket[], buffer = 2) => {
  const byTable: Record<string, Ticket[]> = {};
  tickets.forEach((t) => { (byTable[t.table + '|' + t.orderedAt] ??= []).push(t); });
  const out = Object.values(byTable).flatMap((group) => {
    const target = Math.max(...group.map((t) => t.orderedAt + t.cook * 60000)) + buffer * 60000;
    return group.map((t) => ({ ...t, fireAt: target - t.cook * 60000, targetAt: target }));
  });
  return out.sort((a, b) => a.fireAt - b.fireAt);
};

// ---------------------------------------------- 3. Menu recommender (Rules: association mining)
export const recommend = (basket: string[], history: string[][], menu: MenuItem[], k = 3) => {
  if (!basket.length) return [];
  const n = history.length;
  const has = (o: string[], i: string) => o.includes(i);
  const support = (i: string) => history.filter((o) => has(o, i)).length / n;
  const cands = menu.filter((m) => m.active && !basket.includes(m.id)).map((m) => {
    let best = { conf: 0, lift: 0, from: '' };
    basket.forEach((b) => {
      const withB = history.filter((o) => has(o, b));
      if (!withB.length) return;
      const conf = withB.filter((o) => has(o, m.id)).length / withB.length;
      const lift = conf / (support(m.id) || 1);
      if (conf > best.conf) best = { conf, lift, from: b };
    });
    return { item: m, ...best };
  });
  return cands.filter((c) => c.lift > 1 && c.conf >= 0.15).sort((a, b) => b.conf - a.conf).slice(0, k);
};

// ---------------------------------------------- 4. Waste root-cause (Rules: Pareto by cost)
export interface Waste { id: string; ingredient: string; qty: number; reason: 'Over-prepped' | 'Spoiled in storage' | 'Plate returned' | 'Burnt / cooking error' | 'Expired'; at: string }
export const ACTIONS: Record<Waste['reason'], string> = {
  'Over-prepped': 'Prep to the daily forecast instead of a fixed batch.',
  'Spoiled in storage': 'Check cold-room temperature and use first-in-first-out labels.',
  'Plate returned': 'Review portion size and recipe with the head chef.',
  'Burnt / cooking error': 'Refresh training; check equipment timers.',
  Expired: 'Order smaller quantities more often.',
};
export const wasteAnalysis = (logs: Waste[], ingredients: Ingredient[]) => {
  const cost = (w: Waste) => w.qty * (ingredients.find((g) => g.id === w.ingredient)?.cost ?? 0);
  const groups: Record<string, { ingredient: string; reason: Waste['reason']; qty: number; cost: number; n: number }> = {};
  logs.forEach((w) => {
    const k = w.ingredient + '|' + w.reason;
    groups[k] ??= { ingredient: w.ingredient, reason: w.reason, qty: 0, cost: 0, n: 0 };
    groups[k].qty += w.qty; groups[k].cost += cost(w); groups[k].n++;
  });
  const rows = Object.values(groups).sort((a, b) => b.cost - a.cost);
  const total = rows.reduce((s, r) => s + r.cost, 0) || 1;
  let cum = 0;
  return { total, rows: rows.map((r) => { cum += r.cost; return { ...r, share: r.cost / total, cumulative: cum / total, vital: cum - r.cost < total * 0.8 }; }) };
};
