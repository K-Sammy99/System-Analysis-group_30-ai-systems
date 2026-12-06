// AI for Option 1 – AI-Powered Online Marketplace. Everything here is exact and runs in the browser.

export interface Product {
  id: string; name: string; category: string; price: number; stock: number; seller: string;
  colour: string; tags: string[]; status: 'approved' | 'pending'; monthly: number[]; // units sold Jan–Jun
}
export interface PastOrder { customer: string; items: string[] }

const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9. ]/g, ' ').split(/\s+/).filter(Boolean);

// ------------------------------------------------------------------ Smart search
const SYNONYMS: Record<string, string[]> = {
  sneakers: ['shoes', 'trainers'], trainers: ['shoes', 'sneakers'], shoe: ['shoes'], footwear: ['shoes'], sandals: ['shoes'],
  mobile: ['phones', 'phone'], smartphone: ['phones', 'phone'], cellphone: ['phones', 'phone'], charger: ['charger', 'phones'],
  dress: ['fashion'], clothes: ['fashion'], shirt: ['fashion'], bag: ['bag'], novel: ['books'], textbook: ['books'], book: ['books'],
  earphones: ['earbuds', 'audio'], headphones: ['earbuds', 'audio'], gift: ['gift'], school: ['school'],
};
const COLOURS = ['black', 'white', 'red', 'blue', 'brown', 'green', 'gold', 'silver', 'pink', 'multi'];
const STOP = new Set(['a', 'an', 'the', 'for', 'and', 'of', 'to', 'in', 'with', 'me', 'my', 'i', 'want', 'need', 'some', 'show', 'find', 'under', 'below', 'less', 'than', 'ghs', 'gh', 'cedis', 'cheap', 'cheapest', 'affordable', 'below']);

export const levenshtein = (a: string, b: string) => {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
};

export interface SearchResult { product: Product; score: number; why: string[] }
export interface ParsedQuery { words: string[]; maxPrice?: number; colour?: string; cheap: boolean }

export const parseQuery = (q: string): ParsedQuery => {
  const lower = q.toLowerCase();
  const m = lower.match(/(?:under|below|less than|max(?:imum)?|<)\s*(?:gh(?:s|₵|c)?\.?\s*)?(\d+(?:\.\d+)?)/);
  const words = norm(lower).filter((w) => !STOP.has(w) && !/^\d+(\.\d+)?$/.test(w));
  const colour = words.find((w) => COLOURS.includes(w));
  return { words: words.filter((w) => w !== colour), maxPrice: m ? Number(m[1]) : undefined, colour, cheap: /\bcheap|affordable|budget\b/.test(lower) };
};

export const smartSearch = (q: string, products: Product[]): { parsed: ParsedQuery; results: SearchResult[] } => {
  const parsed = parseQuery(q);
  const results: SearchResult[] = [];
  for (const p of products) {
    if (p.status !== 'approved') continue;
    const why: string[] = [];
    if (parsed.maxPrice !== undefined && p.price > parsed.maxPrice) continue;
    if (parsed.colour && p.colour !== parsed.colour) continue;
    if (parsed.colour) why.push(`colour ${parsed.colour}`);
    if (parsed.maxPrice !== undefined) why.push(`under GHS ${parsed.maxPrice}`);
    const vocab = [...norm(p.name), p.category.toLowerCase(), ...p.tags];
    let score = 0;
    for (const w of parsed.words) {
      const expanded = [w, ...(SYNONYMS[w] ?? [])];
      if (expanded.some((x) => vocab.includes(x))) { score += 2; if (!vocab.includes(w)) why.push(`“${w}” → ${expanded.find((x) => vocab.includes(x))}`); continue; }
      const near = w.length >= 4 ? vocab.find((v) => v.length >= 4 && levenshtein(v, w) <= 1) : undefined;
      if (near) { score += 1.5; why.push(`“${w}” read as “${near}”`); }
    }
    if (parsed.words.length && score === 0) continue;
    results.push({ product: p, score, why });
  }
  results.sort((a, b) => b.score - a.score || (parsed.cheap || parsed.maxPrice !== undefined ? a.product.price - b.product.price : 0));
  return { parsed, results };
};

// ------------------------------------------------------------------ Recommendations: item-to-item CF
export interface CfModel { ids: string[]; sim: number[][]; counts: Record<string, number>; pairs: Record<string, number> }

export const fitCf = (orders: PastOrder[], ids: string[]): CfModel => {
  // One basket per customer (all their purchases), so "customers who bought X also bought Y".
  const baskets = new Map<string, Set<string>>();
  orders.forEach((o) => { const b = baskets.get(o.customer) ?? new Set<string>(); o.items.forEach((i) => b.add(i)); baskets.set(o.customer, b); });
  const counts: Record<string, number> = {}; const pairs: Record<string, number> = {};
  for (const b of baskets.values()) {
    const items = [...b];
    items.forEach((i) => { counts[i] = (counts[i] ?? 0) + 1; });
    for (let x = 0; x < items.length; x++) for (let y = x + 1; y < items.length; y++) {
      const k = [items[x], items[y]].sort().join('|'); pairs[k] = (pairs[k] ?? 0) + 1;
    }
  }
  const sim = ids.map((a) => ids.map((b) => {
    if (a === b) return 0;
    const both = pairs[[a, b].sort().join('|')] ?? 0;
    return both ? both / Math.sqrt((counts[a] ?? 1) * (counts[b] ?? 1)) : 0;
  }));
  return { ids, sim, counts, pairs };
};

export interface Recommendation { product: Product; score: number; because: string; together: number }

export const recommend = (m: CfModel, seeds: string[], owned: string[], products: Product[], k = 4): Recommendation[] => {
  const byId = new Map(products.map((p) => [p.id, p]));
  const out: Recommendation[] = [];
  m.ids.forEach((cand, ci) => {
    const p = byId.get(cand);
    if (!p || p.status !== 'approved' || p.stock <= 0 || owned.includes(cand) || seeds.includes(cand)) return;
    let score = 0, best = '', bestSim = 0;
    seeds.forEach((s) => {
      const si = m.ids.indexOf(s); if (si < 0) return;
      const v = m.sim[si][ci]; score += v;
      if (v > bestSim) { bestSim = v; best = s; }
    });
    if (score > 0) out.push({ product: p, score, because: byId.get(best)?.name ?? '', together: m.pairs[[best, cand].sort().join('|')] ?? 0 });
  });
  out.sort((a, b) => b.score - a.score);
  if (out.length < k) {
    // Cold start: fill with the best sellers the customer does not own.
    const fill = products.filter((p) => p.status === 'approved' && p.stock > 0 && !owned.includes(p.id) && !seeds.includes(p.id) && !out.some((o) => o.product.id === p.id))
      .sort((a, b) => (m.counts[b.id] ?? 0) - (m.counts[a.id] ?? 0)).slice(0, k - out.length)
      .map((p) => ({ product: p, score: 0, because: '', together: m.counts[p.id] ?? 0 }));
    out.push(...fill);
  }
  return out.slice(0, k);
};

// ------------------------------------------------------------------ Review sentiment
const LEXICON: Record<string, number> = {
  excellent: 3, amazing: 3, perfect: 3, love: 3, loved: 3, fantastic: 3, awesome: 3, superb: 3, best: 2,
  great: 2, good: 2, nice: 2, happy: 2, comfortable: 2, fast: 1, quick: 1, recommend: 2, worth: 1, durable: 2, sharp: 1, beautiful: 2, satisfied: 2, okay: 0.5, fine: 0.5, decent: 1,
  bad: -2, poor: -2, terrible: -3, awful: -3, worst: -3, hate: -3, broke: -2, broken: -2, fake: -3, slow: -1, late: -1, disappointed: -2, disappointing: -2,
  useless: -3, waste: -2, cheap: -1, tight: -1, faded: -2, cracked: -2, rude: -2, refund: -1, scam: -3, never: -0.5, problem: -1, dirty: -2, small: -0.5,
};
const NEGATORS = new Set(['not', 'no', 'never', "isn't", "wasn't", "don't", "didn't", 'hardly']);
const INTENSIFIERS: Record<string, number> = { very: 1.5, really: 1.5, so: 1.3, extremely: 2, too: 1.3, super: 1.5 };
const ABUSE = ['idiot', 'stupid', 'fool', 'thief', 'thieves', 'nonsense', 'useless seller'];

export interface Sentiment { label: 'positive' | 'neutral' | 'negative'; score: number; words: { word: string; value: number }[]; flag?: string }

export const analyseReview = (text: string, rating: number): Sentiment => {
  const words: { word: string; value: number }[] = [];
  let score = 0;
  // Negation and intensifiers only reach within one clause: "Not good. It broke" is two clauses.
  const clauses = text.toLowerCase().split(/[.!?;,:]+|\bbut\b|\bhowever\b/);
  for (const clause of clauses) {
  const raw = clause.replace(/[^a-z0-9' ]/g, ' ').split(/\s+/).filter(Boolean);
  raw.forEach((w, i) => {
    const base = LEXICON[w];
    if (base === undefined || (w === 'never' && LEXICON[raw[i + 1]] !== undefined)) return;
    let v = base;
    const window = raw.slice(Math.max(0, i - 3), i);
    if (window.some((x) => NEGATORS.has(x))) v = -v * 0.8;
    const intens = INTENSIFIERS[raw[i - 1]];
    if (intens) v *= intens;
    words.push({ word: (window.some((x) => NEGATORS.has(x)) ? 'not ' : '') + w, value: Math.round(v * 10) / 10 });
    score += v;
  });
  }
  const n = Math.round(score * 10) / 10;
  const label = n >= 1 ? 'positive' : n <= -1 ? 'negative' : 'neutral';
  let flag: string | undefined;
  const lower = text.toLowerCase();
  if (ABUSE.some((a) => lower.includes(a))) flag = 'Abusive language';
  else if (/https?:\/\/|www\.|\b0\d{9}\b|whatsapp/.test(lower)) flag = 'Contains a link or phone number (possible spam)';
  else if ((rating >= 4 && label === 'negative') || (rating <= 2 && label === 'positive')) flag = `Star rating (${rating}★) contradicts the text`;
  return { label, score: n, words, flag };
};

// ------------------------------------------------------------------ Sales forecast: Holt's linear method
export interface Forecast { value: number; low: number; high: number; alpha: number; beta: number; fitted: number[]; rmse: number }

export const holt = (y: number[]): Forecast => {
  let best: Forecast | null = null;
  for (let a = 1; a <= 9; a++) for (let b = 1; b <= 9; b++) {
    const alpha = a / 10, beta = b / 10;
    let level = y[0], trend = y[1] - y[0];
    const fitted = [y[0]];
    let sse = 0;
    for (let t = 1; t < y.length; t++) {
      const f = level + trend; fitted.push(f); sse += (y[t] - f) ** 2;
      const prev = level;
      level = alpha * y[t] + (1 - alpha) * (level + trend);
      trend = beta * (level - prev) + (1 - beta) * trend;
    }
    const rmse = Math.sqrt(sse / (y.length - 1));
    const value = Math.max(0, level + trend);
    if (!best || rmse < best.rmse) best = { value, low: Math.max(0, value - 1.28 * rmse), high: value + 1.28 * rmse, alpha, beta, fitted, rmse };
  }
  const f = best!;
  return { ...f, value: Math.round(f.value), low: Math.round(f.low), high: Math.round(f.high), rmse: Math.round(f.rmse * 10) / 10 };
};

export const reorder = (p: Product, f: Forecast) => Math.max(0, f.high - p.stock);

// ------------------------------------------------------------------ Chat assistant
export interface ChatOrder { id: string; status: string; eta: string; items: string[] }
export interface ChatReply { text: string; intent: string; facts?: string[]; products?: Product[]; handover?: boolean }

const INTENTS: [string, RegExp][] = [
  ['order_status', /\b(where|status|track|tracking|arrive|arriving|delivered|my order)\b|#\d{3,}/],
  ['gift', /\b(gift|present|suggest|recommend|idea)\b/],
  ['delivery', /\b(delivery|deliver|shipping|how long|when will)\b/],
  ['payment', /\b(pay|payment|momo|mobile money|card|cash)\b/],
  ['returns', /\b(return|refund|exchange|replace)\b/],
  ['stock', /\b(in stock|available|availability|have any|do you have|do you sell)\b/],
  ['greeting', /^(hi|hello|hey|good (morning|afternoon|evening))\b/],
];

export const assistant = (msg: string, orders: ChatOrder[], products: Product[], interests: string[]): ChatReply => {
  const m = msg.toLowerCase().trim();
  const intent = INTENTS.find(([, re]) => re.test(m))?.[0] ?? 'unknown';
  if (intent === 'order_status' && !/\b(gift|suggest)\b/.test(m)) {
    const id = m.match(/#?(\d{3,})/)?.[1];
    const o = id ? orders.find((x) => x.id === id) : orders.find((x) => x.status !== 'Delivered') ?? orders[0];
    if (!o) return { intent, text: id ? `I can’t find order #${id} on your account. Please check the number, or I can pass this to our support team.` : 'You have no orders yet.', handover: !!id };
    const detail: Record<string, string> = {
      Placed: 'has been placed and is waiting for payment confirmation',
      Paid: 'is paid and the seller is preparing it',
      Packed: 'is packed and waiting for the courier',
      'Out for delivery': `is out for delivery and should arrive ${o.eta}`,
      Delivered: 'was delivered. You can now write a review',
    };
    return { intent, text: `Your order #${o.id} ${detail[o.status] ?? `is ${o.status.toLowerCase()}`}.`, facts: [`Order #${o.id}: ${o.status}`, `Items: ${o.items.join(', ')}`] };
  }
  if (intent === 'gift' || intent === 'order_status') {
    const max = Number(m.match(/(?:under|below|less than)\s*(?:ghs|gh₵|cedis)?\s*(\d+)/)?.[1] ?? 0) || undefined;
    const pool = products.filter((p) => p.status === 'approved' && p.stock > 0 && (!max || p.price <= max));
    const rank = (p: Product) => (p.tags.includes('gift') ? 2 : 0) + (interests.includes(p.category) ? 1 : 0);
    const picks = [...pool].sort((a, b) => rank(b) - rank(a) || b.monthly.reduce((s, x) => s + x, 0) - a.monthly.reduce((s, x) => s + x, 0)).slice(0, 3);
    if (!picks.length) return { intent: 'gift', text: `I couldn’t find anything${max ? ` under GHS ${max}` : ''} in stock right now.` };
    return { intent: 'gift', text: `Here are ${picks.length} popular gifts${max ? ` under GHS ${max}` : ''} that match your interests:`, products: picks, facts: [max ? `Budget GHS ${max}` : 'No budget given', `Your interests: ${interests.join(', ') || 'none yet'}`] };
  }
  if (intent === 'delivery') return { intent, text: 'Orders in Accra and Kumasi arrive in 1–2 working days; other regions in 2–4 days. You can track every order under “My orders”.' };
  if (intent === 'payment') return { intent, text: 'You can pay with Mobile Money or a debit card at checkout. In this demo payments are simulated, so no money moves.' };
  if (intent === 'returns') return { intent, text: 'You can return an unused item within 7 days of delivery. Start a return from “My orders”; refunds go back to the same payment method.' };
  if (intent === 'stock') {
    const words = norm(m);
    const hit = products.filter((p) => p.status === 'approved')
      .map((p) => ({ p, n: norm(p.name).filter((w) => w.length > 3 && words.includes(w)).length }))
      .filter((x) => x.n > 0).sort((a, b) => b.n - a.n)[0]?.p;
    return hit ? { intent, text: `${hit.name}: ${hit.stock > 0 ? `${hit.stock} in stock at GHS ${hit.price}` : 'currently out of stock'}.`, facts: [`Stock ${hit.stock}`] }
      : { intent, text: 'Which product do you mean? Try its name, for example “Do you have the leather school bag?”' };
  }
  if (intent === 'greeting') return { intent, text: 'Hello! I am Group 30 Assistant. How can I help you today?' };
  return { intent, text: 'I’m not sure about that one, so I’ve passed your question to our support team. They will reply by email within working hours.', handover: true };
};
