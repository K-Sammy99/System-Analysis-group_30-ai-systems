import avmJson from './avm_model.json';
import { predictLinear, type LinearModel } from '../model';

// System 08 AI modules.

export interface Area { name: string; prime: boolean; km: number }
export const AREAS: Area[] = [
  { name: 'East Legon', prime: true, km: 11 }, { name: 'Airport Residential', prime: true, km: 8 }, { name: 'Cantonments', prime: true, km: 6 },
  { name: 'Osu', prime: false, km: 4 }, { name: 'Spintex', prime: false, km: 14 }, { name: 'Madina', prime: false, km: 15 },
  { name: 'Adenta', prime: false, km: 19 }, { name: 'Dansoman', prime: false, km: 9 }, { name: 'Tema Comm. 25', prime: false, km: 32 }, { name: 'Kasoa', prime: false, km: 30 },
];

// ---------------------------------------------- 1. AVM (Trained model, log scale)
export const AVM_MODEL = avmJson as LinearModel;
export interface Features { bedrooms: number; sqm: number; area: string; furnished: boolean; backup: boolean; age: number }
export const valuate = (f: Features) => {
  const a = AREAS.find((x) => x.name === f.area) ?? AREAS[4];
  const r = predictLinear(AVM_MODEL, { bedrooms: f.bedrooms, floor_area_sqm: f.sqm, prime_area: a.prime ? 1 : 0, km_to_cbd: a.km, furnished: f.furnished ? 1 : 0, backup_power_water: f.backup ? 1 : 0, building_age_years: f.age });
  return { fair: Math.exp(r.y), low: Math.exp(r.low), high: Math.exp(r.high), parts: r.parts.map((p) => ({ ...p, pct: Math.exp(p.effect) - 1 })) };
};
export const priceLabel = (asking: number, v: { fair: number; low: number; high: number }) =>
  asking > v.high ? { label: 'Above market', tone: '#ef4f6b' } : asking < v.low ? { label: 'Below market', tone: '#4d8df7' } : { label: 'Fair price', tone: '#3fbf7f' };

// ---------------------------------------------- 2. Photo verifier (Rules on real pixels)
export interface PhotoCheck { hash: string; brightness: number; sharpness: number }
export const analysePhoto = (src: string): Promise<PhotoCheck> => new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas');
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (!ctx) return reject(new Error('Canvas unavailable'));
    // perceptual hash: 8×8 grey, bit = pixel ≥ mean
    c.width = 8; c.height = 8; ctx.drawImage(img, 0, 0, 8, 8);
    const d8 = ctx.getImageData(0, 0, 8, 8).data;
    const g8 = Array.from({ length: 64 }, (_, i) => 0.299 * d8[i * 4] + 0.587 * d8[i * 4 + 1] + 0.114 * d8[i * 4 + 2]);
    const mean8 = g8.reduce((a, b) => a + b, 0) / 64;
    const bits = g8.map((v) => (v >= mean8 ? '1' : '0')).join('');
    const hash = Array.from({ length: 16 }, (_, i) => parseInt(bits.slice(i * 4, i * 4 + 4), 2).toString(16)).join('');
    // brightness + Laplacian variance on 96×96
    const N = 96; c.width = N; c.height = N; ctx.drawImage(img, 0, 0, N, N);
    const d = ctx.getImageData(0, 0, N, N).data;
    const g = Array.from({ length: N * N }, (_, i) => 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]);
    const brightness = g.reduce((a, b) => a + b, 0) / g.length;
    const lap: number[] = [];
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
      const i = y * N + x;
      lap.push(4 * g[i] - g[i - 1] - g[i + 1] - g[i - N] - g[i + N]);
    }
    const lm = lap.reduce((a, b) => a + b, 0) / lap.length;
    const sharpness = lap.reduce((a, b) => a + (b - lm) ** 2, 0) / lap.length;
    resolve({ hash, brightness: Math.round(brightness), sharpness: Math.round(sharpness) });
  };
  img.onerror = () => reject(new Error('Could not read the image'));
  img.src = src;
});
export const hamming = (a: string, b: string) => {
  let n = 0;
  for (let i = 0; i < 16; i++) { let x = parseInt(a[i], 16) ^ parseInt(b[i], 16); while (x) { n += x & 1; x >>= 1; } }
  return n;
};
export const verdict = (p: PhotoCheck, others: { listing: string; hash: string }[]) => {
  const dup = others.find((o) => hamming(o.hash, p.hash) <= 5);
  return { duplicateOf: dup?.listing, dark: p.brightness < 60, blurry: p.sharpness < 40 };
};

// ---------------------------------------------- 3. Natural-language search (Rules)
export interface Query { bedrooms?: number; maxRent?: number; area?: string; furnished?: boolean; features: string[] }
const FEATURES: Record<string, string[]> = { generator: ['generator', 'backup power', 'standby power'], water: ['water tank', 'polytank', 'water storage', 'borehole'], parking: ['parking', 'garage'], security: ['security', 'gated', 'guard'] };
const NUMWORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, single: 1 };
export const parseQuery = (q: string): Query => {
  const t = q.toLowerCase();
  const out: Query = { features: [] };
  const bed = t.match(/(\d|one|two|three|four|single)[\s-]*(bed|bedroom|br)/);
  if (bed) out.bedrooms = Number(bed[1]) || NUMWORDS[bed[1]];
  if (/chamber and hall|chamber & hall/.test(t)) out.bedrooms = 1;
  const price = t.match(/(?:under|below|less than|max|up to|<)\s*(?:ghs|gh₵|¢)?\s*([\d,.]+)\s*(k)?/);
  if (price) out.maxRent = Number(price[1].replace(/,/g, '')) * (price[2] ? 1000 : 1);
  const area = AREAS.find((a) => t.includes(a.name.toLowerCase()) || (a.name === 'Airport Residential' && t.includes('airport')) || (a.name === 'Tema Comm. 25' && t.includes('tema')));
  if (area) out.area = area.name;
  if (/unfurnished/.test(t)) out.furnished = false; else if (/furnished/.test(t)) out.furnished = true;
  out.features = Object.entries(FEATURES).filter(([, syn]) => syn.some((s) => t.includes(s))).map(([k]) => k);
  return out;
};

// ---------------------------------------------- 4. Affordability (Rules)
export const LEGAL_ADVANCE_MONTHS = 6;
export const affordability = (income: number, rent: number, advanceMonths: number) => {
  const ratio = rent / Math.max(1, income);
  const band = ratio <= 0.3 ? 'Comfortable' : ratio <= 0.4 ? 'Stretched' : 'Unaffordable';
  const upfront = rent * advanceMonths + rent; // + one month agent fee
  return { ratio, band, upfront, monthsOfIncome: upfront / Math.max(1, income), illegalAdvance: advanceMonths > LEGAL_ADVANCE_MONTHS };
};
