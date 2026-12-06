import yieldJson from './yield_model.json';
import { predictLinear, type LinearModel } from '../model';

// System 02 AI modules.

// ---------------------------------------------- 1. Crop disease scanner (Simulated labels + real colour analysis)
export interface LeafSample { id: string; crop: string; title: string; label: string; confidence: number; seed: number; kind: 'healthy' | 'holes' | 'mosaic' | 'blight'; treatment: string }
export const LEAF_SAMPLES: LeafSample[] = [
  { id: 'maize-faw', crop: 'Maize', title: 'Maize leaf with ragged holes', label: 'Fall armyworm damage', confidence: 0.94, seed: 3, kind: 'holes', treatment: 'Apply neem seed extract (50 g/L) or Emamectin benzoate 5% (4 g per 15 L knapsack) to the whorl within 48 hours; scout 20 plants every 3 days.' },
  { id: 'cassava-cmd', crop: 'Cassava', title: 'Cassava leaf with yellow mottling', label: 'Cassava mosaic disease', confidence: 0.88, seed: 7, kind: 'mosaic', treatment: 'Uproot and burn infected plants; replant with tolerant varieties (e.g. CRI-Bankye Hemaa) and control whiteflies.' },
  { id: 'tomato-blight', crop: 'Tomato', title: 'Tomato leaf with brown ringed spots', label: 'Early blight (Alternaria)', confidence: 0.79, seed: 11, kind: 'blight', treatment: 'Remove lower infected leaves; spray copper oxychloride (50 g per 15 L) every 7–10 days; avoid overhead watering.' },
  { id: 'maize-healthy', crop: 'Maize', title: 'Healthy maize leaf', label: 'No disease detected', confidence: 0.97, seed: 19, kind: 'healthy', treatment: 'No treatment needed. Continue weekly scouting.' },
];

/** Procedural SVG leaf image (original artwork) used as the sample photo. */
export const leafSvg = (s: LeafSample, size = 220) => {
  let r = s.seed * 7919;
  const rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
  const spots: string[] = [];
  const n = s.kind === 'healthy' ? 0 : s.kind === 'holes' ? 14 : s.kind === 'mosaic' ? 26 : 12;
  for (let i = 0; i < n; i++) {
    const x = 60 + rnd() * 100, y = 30 + rnd() * 160, rr = 4 + rnd() * (s.kind === 'mosaic' ? 16 : 9);
    if (s.kind === 'holes') spots.push(`<ellipse cx="${x}" cy="${y}" rx="${rr}" ry="${rr * 0.6}" fill="#7a5a2e"/><ellipse cx="${x}" cy="${y}" rx="${rr * 0.6}" ry="${rr * 0.35}" fill="#f3efe4"/>`);
    else if (s.kind === 'mosaic') spots.push(`<circle cx="${x}" cy="${y}" r="${rr}" fill="#d8d24a" fill-opacity="0.75"/>`);
    else spots.push(`<circle cx="${x}" cy="${y}" r="${rr}" fill="#5b3a1a"/><circle cx="${x}" cy="${y}" r="${rr * 0.6}" fill="none" stroke="#a7783f" stroke-width="1.5"/>`);
  }
  const shape = s.crop === 'Maize'
    ? 'M110 8 C150 60 160 140 112 214 C62 140 70 60 110 8Z'
    : s.crop === 'Cassava'
      ? 'M110 10 C140 50 190 60 200 110 C160 120 140 140 112 214 C80 140 60 120 20 110 C30 60 80 50 110 10Z'
      : 'M110 12 C170 40 190 120 112 212 C30 120 50 40 110 12Z';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220" width="${size}" height="${size}"><rect width="220" height="220" fill="#f3efe4"/><defs><clipPath id="c${s.seed}"><path d="${shape}"/></clipPath></defs><path d="${shape}" fill="#3f9a3a"/><g clip-path="url(#c${s.seed})">${spots.join('')}</g><path d="M110 14 L111 210" stroke="#2c7a2a" stroke-width="3"/></svg>`;
};

export interface ColourAnalysis { green: number; yellow: number; brown: number; affected: number; pixels: number }

/** Real colour analysis: classifies leaf pixels as healthy green, yellow (chlorosis) or brown (necrosis). */
export const analyseImage = (src: string): Promise<ColourAnalysis> => new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => {
    const W = 160, H = Math.max(1, Math.round((img.height / img.width) * 160));
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (!ctx) return reject(new Error('Canvas unavailable'));
    ctx.drawImage(img, 0, 0, W, H);
    const d = ctx.getImageData(0, 0, W, H).data;
    let g = 0, y = 0, b = 0;
    for (let i = 0; i < d.length; i += 4) {
      const R = d[i], G = d[i + 1], B = d[i + 2];
      if (G > R + 12 && G > B + 12) g++;
      else if (R > 150 && G > 130 && B < 110 && Math.abs(R - G) < 70) y++;
      else if (R > G && R > 70 && G < 130 && B < 100 && R - B > 30) b++;
    }
    const leaf = g + y + b || 1;
    resolve({ green: g / leaf, yellow: y / leaf, brown: b / leaf, affected: (y + b) / leaf, pixels: leaf });
  };
  img.onerror = () => reject(new Error('Could not read the image'));
  img.src = src;
});

// ---------------------------------------------- 2. Irrigation advisor (Rules, FAO-56)
export const STAGES = [
  { id: 'initial', label: 'Initial (0–3 weeks)', kc: 0.4 },
  { id: 'development', label: 'Development (4–7 weeks)', kc: 0.8 },
  { id: 'mid', label: 'Mid-season (8–12 weeks)', kc: 1.15 },
  { id: 'late', label: 'Late season (13+ weeks)', kc: 0.7 },
] as const;
export const ET0_MM = 4.6; // typical daily reference evapotranspiration, middle belt of Ghana

export const irrigationPlan = (acres: number, stage: string, rainMm: number[], soil: 'sandy' | 'loam' | 'clay') => {
  const kc = STAGES.find((s) => s.id === stage)?.kc ?? 0.8;
  const etc = +(ET0_MM * kc).toFixed(2);
  const area = acres * 4047; // m²; 1 mm over 1 m² = 1 litre
  const carry = soil === 'clay' ? 0.6 : soil === 'loam' ? 0.4 : 0.15; // share of rain surplus retained for next day
  let stored = 0;
  const days = rainMm.map((rain, i) => {
    const eff = +(rain * 0.8).toFixed(1);
    const available = eff + stored;
    const deficit = Math.max(0, etc - available);
    stored = Math.max(0, (available - etc) * carry);
    const litres = Math.round(deficit * area);
    return { day: i, rain, eff, etc, litres, decision: deficit < 0.5 ? 'Skip' : litres > 0 ? 'Water' : 'Skip' };
  });
  const fixed = Math.round(etc * area * rainMm.length);
  const planned = days.reduce((s, d) => s + d.litres, 0);
  return { kc, etc, days, planned, fixed, saved: fixed ? 1 - planned / fixed : 0 };
};

// ---------------------------------------------- 3. Yield forecaster (Trained model)
export const YIELD_MODEL = yieldJson as LinearModel;
export const forecastYield = (x: { season_rain_mm: number; fertiliser_kg_acre: number; crop_health: number; improved_seed: number; weedings: number }, acres: number) => {
  const r = predictLinear(YIELD_MODEL, x);
  const perAcre = Math.max(0.1, r.y);
  return { perAcre, tonnes: perAcre * acres, low: Math.max(0, r.low) * acres, high: r.high * acres, parts: r.parts };
};

// ---------------------------------------------- 4. Farming assistant (Simulated speech/translation)
export const ANSWERS = [
  { keys: ['armyworm', 'worm', 'holes', 'maize'], en: 'Fall armyworm: check the maize whorl for small caterpillars and sawdust-like droppings. Spray neem extract or an approved insecticide into the whorl early in the morning, and repeat after 7 days if you still see fresh damage.',
    tw: 'Aboa a ɔwe aburo (fall armyworm): hwɛ aburo no mfinimfini ma mmoawa nketewa. Pete neem aduru anɔpa ntɛm, na sɛ wohu sɛe foforo a, san pete bio nnafua 7 akyi.' },
  { keys: ['fertiliser', 'fertilizer', 'npk', 'urea'], en: 'For maize, apply NPK 15-15-15 at about 2 bags per acre 2 weeks after planting, then sulphate of ammonia or urea (1 bag per acre) at 5–6 weeks. Apply when the soil is moist and cover the fertiliser.',
    tw: 'Aburo: fa NPK 15-15-15 kotoku 2 wɔ eka biara so nnawɔtwe 2 akyi, na fa urea kotoku 1 wɔ nnawɔtwe 5–6. Fa gu bere a asase no yɛ fɔkyee na kata so.' },
  { keys: ['water', 'irrigation', 'rain', 'dry'], en: 'Water early morning or late evening. If more than 10 mm of rain is forecast, skip watering that day. Maize needs the most water at tasselling and silking.',
    tw: 'Gu nsu anɔpa anaa anwummere. Sɛ wɔka sɛ osu bɛtɔ a ɛboro 10 mm a, nnu nsu da no. Aburo hia nsu kɛse bere a ɛrepue nhwiren.' },
  { keys: ['cassava', 'mosaic', 'yellow'], en: 'Cassava mosaic is spread by whiteflies and infected cuttings. Remove and burn sick plants, use clean cuttings from healthy fields and plant tolerant varieties.',
    tw: 'Bankye mosaic yare fi mmoawa fitaa ne nnua a yare wɔ mu. Tu nea yare wɔ mu na hye, fa nnua pa fi mfuw a ɛho te.' },
];
export const answerQuestion = (q: string, lang: 'en' | 'tw') => {
  const words = q.toLowerCase().split(/\W+/);
  const scored = ANSWERS.map((a) => ({ a, s: a.keys.filter((k) => words.some((w) => w.startsWith(k))).length })).sort((x, y) => y.s - x.s);
  if (!scored[0] || scored[0].s === 0) return null;
  return lang === 'tw' ? scored[0].a.tw : scored[0].a.en;
};
