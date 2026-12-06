import demandJson from './demand_model.json';
import { predictLinear, type LinearModel } from '../model';

// System 16 AI modules. Interaction data is an illustrative teaching subset, not a clinical reference.

export interface Drug { id: string; product: string; ingredient: string; strength: string; form: 'tab' | 'cap' | 'susp'; unitPrice: number; brand: boolean; antimalarial?: boolean; unitMg?: number }
export const FORMULARY: Drug[] = [
  { id: 'AMX-B', product: 'Amoxiplus 500 (fictional brand)', ingredient: 'amoxicillin', strength: '500 mg', form: 'cap', unitPrice: 2.4, brand: true, unitMg: 500 },
  { id: 'AMX-G', product: 'Amoxicillin 500 mg (generic)', ingredient: 'amoxicillin', strength: '500 mg', form: 'cap', unitPrice: 0.9, brand: false, unitMg: 500 },
  { id: 'AL-B', product: 'Malacure AL (fictional brand)', ingredient: 'artemether/lumefantrine', strength: '20/120 mg', form: 'tab', unitPrice: 4.0, brand: true, antimalarial: true },
  { id: 'AL-G', product: 'Artemether/Lumefantrine 20/120 mg (generic)', ingredient: 'artemether/lumefantrine', strength: '20/120 mg', form: 'tab', unitPrice: 1.6, brand: false, antimalarial: true },
  { id: 'PCM', product: 'Paracetamol 500 mg', ingredient: 'paracetamol', strength: '500 mg', form: 'tab', unitPrice: 0.15, brand: false, unitMg: 500 },
  { id: 'IBU', product: 'Ibuprofen 400 mg', ingredient: 'ibuprofen', strength: '400 mg', form: 'tab', unitPrice: 0.4, brand: false, unitMg: 400 },
  { id: 'MTZ', product: 'Metronidazole 400 mg', ingredient: 'metronidazole', strength: '400 mg', form: 'tab', unitPrice: 0.35, brand: false, unitMg: 400 },
  { id: 'CIP', product: 'Ciprofloxacin 500 mg', ingredient: 'ciprofloxacin', strength: '500 mg', form: 'tab', unitPrice: 1.1, brand: false, unitMg: 500 },
  { id: 'WAR', product: 'Warfarin 5 mg', ingredient: 'warfarin', strength: '5 mg', form: 'tab', unitPrice: 0.6, brand: false, unitMg: 5 },
  { id: 'ASA', product: 'Aspirin 75 mg', ingredient: 'aspirin', strength: '75 mg', form: 'tab', unitPrice: 0.1, brand: false, unitMg: 75 },
  { id: 'LIS', product: 'Lisinopril 10 mg', ingredient: 'lisinopril', strength: '10 mg', form: 'tab', unitPrice: 0.5, brand: false, unitMg: 10 },
  { id: 'MET', product: 'Metformin 500 mg', ingredient: 'metformin', strength: '500 mg', form: 'tab', unitPrice: 0.3, brand: false, unitMg: 500 },
  { id: 'ANT', product: 'Magnesium/aluminium antacid', ingredient: 'antacid (Mg/Al)', strength: '10 ml', form: 'susp', unitPrice: 0.5, brand: false },
];
const SYNONYMS: Record<string, string> = { amoxycillin: 'amoxicillin', amoxil: 'amoxicillin', coartem: 'artemether/lumefantrine', 'a/l': 'artemether/lumefantrine', al: 'artemether/lumefantrine', pcm: 'paracetamol', acetaminophen: 'paracetamol', flagyl: 'metronidazole', cipro: 'ciprofloxacin', asa: 'aspirin', brufen: 'ibuprofen', antacid: 'antacid (mg/al)' };

// ---------------------------------------------- 1. OCR text → structured lines (parser is real)
export const levenshtein = (a: string, b: string) => {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
};
export const matchDrug = (name: string) => {
  const n = name.toLowerCase().replace(/[^a-z/ ]/g, '').trim();
  const syn = SYNONYMS[n];
  const ingredients = [...new Set(FORMULARY.map((f) => f.ingredient))];
  const scored = ingredients.map((ing) => {
    const target = syn ?? n;
    const first = ing.split(/[ /]/)[0];
    const score = Math.max(1 - levenshtein(target, ing) / Math.max(target.length, ing.length), 1 - levenshtein(target, first) / Math.max(target.length, first.length));
    return { ingredient: ing, score: syn === ing ? 1 : score };
  }).sort((a, b) => b.score - a.score);
  return scored[0].score >= 0.7 ? scored[0] : null;
};
const FREQ: Record<string, number> = { od: 1, daily: 1, nocte: 1, mane: 1, bd: 2, bid: 2, tds: 3, tid: 3, qds: 4, qid: 4 };
export interface ParsedLine { raw: string; drug: string | null; ingredient: string | null; score: number; perDose: number; perDay: number; days: number; prn: boolean; quantity: number; note: string }
export const parseLine = (raw: string): ParsedLine => {
  const t = raw.toLowerCase().replace(/×/g, 'x');
  const nameM = t.match(/^\s*([a-z/][a-z/ ]*?)(?=\s*\d|\s+(od|bd|tds|qds|tid|bid|qid|daily|nocte|prn)\b|$)/);
  const m = nameM ? matchDrug(nameM[1]) : null;
  const products = m ? FORMULARY.filter((f) => f.ingredient === m.ingredient) : [];
  const generic = products.find((p) => !p.brand) ?? products[0];
  const mg = t.match(/(\d+(?:\.\d+)?)\s*(mg|g)\b/);
  const doseMg = mg ? Number(mg[1]) * (mg[2] === 'g' ? 1000 : 1) : null;
  const tabs = t.match(/(\d+)\s*(tabs?|caps?|tablets?|capsules?)/);
  let perDose = tabs ? Number(tabs[1]) : 1;
  if (!tabs && doseMg && generic?.unitMg && doseMg > generic.unitMg) perDose = Math.round(doseMg / generic.unitMg);
  const fq = Object.keys(FREQ).find((k) => new RegExp(`\\b${k}\\b`).test(t));
  const perDay = fq ? FREQ[fq] : 1;
  const dur = t.match(/x\s*(\d+)\s*\/\s*(7|52)/) ?? t.match(/for\s*(\d+)\s*(days?|weeks?)/);
  const days = dur ? Number(dur[1]) * (dur[2] === '52' || /week/.test(dur[2]) ? 7 : 1) : 5;
  const prn = /\bprn\b/.test(t);
  const notes = [!fq && 'frequency not found — assumed once daily', !dur && 'duration not found — assumed 5 days', doseMg && generic?.unitMg && !tabs && doseMg !== generic.unitMg && `${doseMg} mg = ${perDose} × ${generic.strength}`].filter(Boolean);
  return { raw, drug: generic?.id ?? null, ingredient: m?.ingredient ?? null, score: m?.score ?? 0, perDose, perDay, days, prn, quantity: perDose * perDay * days, note: notes.join('; ') };
};

// ---------------------------------------------- 2. Interaction & allergy checker (Rules, illustrative subset)
export type Severity = 'Major' | 'Moderate' | 'Counsel';
export const INTERACTIONS: { a: string; b: string; severity: Severity; effect: string; advice: string }[] = [
  { a: 'warfarin', b: 'ibuprofen', severity: 'Major', effect: 'Higher bleeding risk (NSAID + anticoagulant)', advice: 'Avoid; paracetamol is usually preferred for pain. Contact the prescriber.' },
  { a: 'warfarin', b: 'aspirin', severity: 'Major', effect: 'Higher bleeding risk', advice: 'Only if the prescriber intends both; confirm and counsel on bleeding signs.' },
  { a: 'warfarin', b: 'metronidazole', severity: 'Major', effect: 'Raises warfarin effect (INR)', advice: 'Contact the prescriber; INR monitoring or alternative needed.' },
  { a: 'warfarin', b: 'ciprofloxacin', severity: 'Moderate', effect: 'May raise warfarin effect (INR)', advice: 'Inform the prescriber; monitor INR.' },
  { a: 'ciprofloxacin', b: 'antacid (Mg/Al)', severity: 'Moderate', effect: 'Antacid reduces ciprofloxacin absorption', advice: 'Take ciprofloxacin 2 hours before or 6 hours after the antacid.' },
  { a: 'lisinopril', b: 'ibuprofen', severity: 'Moderate', effect: 'Less blood-pressure control; kidney strain', advice: 'Short course only if needed; counsel on fluids.' },
  { a: 'aspirin', b: 'ibuprofen', severity: 'Moderate', effect: 'Ibuprofen may reduce aspirin’s heart protection', advice: 'Take aspirin at least 30 minutes before ibuprofen.' },
  { a: 'metronidazole', b: 'alcohol', severity: 'Counsel', effect: 'Severe nausea and flushing with alcohol', advice: 'No alcohol during and for 48 hours after the course.' },
];
export const ALLERGY_CLASSES: Record<string, string[]> = { penicillin: ['amoxicillin'], nsaid: ['ibuprofen', 'aspirin'], sulfonamide: [], quinolone: ['ciprofloxacin'] };
export interface Alert { severity: Severity | 'Allergy'; title: string; detail: string; advice: string; key: string }
export const checkPrescription = (ingredients: string[], current: string[], allergies: string[]): Alert[] => {
  const alerts: Alert[] = [];
  allergies.forEach((al) => (ALLERGY_CLASSES[al.toLowerCase()] ?? []).forEach((ing) => { if (ingredients.includes(ing)) alerts.push({ severity: 'Allergy', title: `${al} allergy — ${ing}`, detail: `Patient reports ${al} allergy; ${ing} belongs to this class.`, advice: 'Do not dispense. Contact the prescriber for an alternative.', key: `allergy-${ing}` }); }));
  const all = [...ingredients, ...current.map((c) => c.toLowerCase())];
  INTERACTIONS.forEach((x) => {
    const inRx = (i: string) => ingredients.includes(i);
    const has = (i: string) => all.includes(i);
    if (x.b === 'alcohol' ? inRx(x.a) : has(x.a) && has(x.b) && (inRx(x.a) || inRx(x.b)))
      alerts.push({ severity: x.severity, title: x.b === 'alcohol' ? `${x.a} — alcohol` : `${x.a} + ${x.b}`, detail: x.effect + (current.some((c) => c.toLowerCase() === x.a || c.toLowerCase() === x.b) ? ' (with a current medicine)' : ''), advice: x.advice, key: `${x.a}-${x.b}` });
  });
  const order = { Allergy: 0, Major: 1, Moderate: 2, Counsel: 3 };
  return alerts.sort((a, b) => order[a.severity] - order[b.severity]);
};
export const blocking = (a: Alert) => a.severity === 'Allergy' || a.severity === 'Major';

// ---------------------------------------------- 3. Generic alternatives (Rules)
export const alternatives = (drugId: string, qty: number, inStock: (id: string) => number) => {
  const d = FORMULARY.find((f) => f.id === drugId)!;
  return FORMULARY.filter((f) => f.ingredient === d.ingredient && f.strength === d.strength && f.form === d.form && inStock(f.id) >= qty)
    .map((f) => ({ drug: f, cost: f.unitPrice * qty })).sort((a, b) => a.cost - b.cost);
};

// ---------------------------------------------- 4. Demand forecast (Trained) + expiry & reorder rules
export const DEMAND_MODEL = demandJson as LinearModel;
export interface Season { rainy: boolean; harmattan: boolean; monthEnd: boolean }
export const weeklyForecast = (lastWeek: number, d: Drug, s: Season) => predictLinear(DEMAND_MODEL, { units_last_week: lastWeek, rainy_season: s.rainy ? 1 : 0, harmattan: s.harmattan ? 1 : 0, antimalarial_in_rainy_season: s.rainy && d.antimalarial ? 1 : 0, month_end: s.monthEnd ? 1 : 0 });
export interface Batch { id: string; drug: string; expiry: string; qty: number }
export const expiryRisk = (batches: Batch[], weekly: number, today = new Date()) => {
  // first-expiry-first-out: earlier batches are sold first
  let soldBefore = 0;
  return [...batches].sort((a, b) => a.expiry.localeCompare(b.expiry)).map((b) => {
    const weeksLeft = Math.max(0, (new Date(b.expiry).getTime() - today.getTime()) / (7 * 864e5));
    const canSell = Math.max(0, weekly * weeksLeft - soldBefore);
    const atRisk = Math.max(0, Math.round(b.qty - canSell));
    soldBefore += Math.min(b.qty, weekly * weeksLeft);
    return { ...b, daysLeft: Math.round(weeksLeft * 7), atRisk };
  });
};
export const reorderQty = (weekly: number, onHand: number, weeksCover = 4, safety = 1) => Math.max(0, Math.ceil(weekly * (weeksCover + safety) - onHand));
