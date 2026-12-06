import fraudJson from './fraud_model.json';
import { predictLogistic, type LinearModel } from '../model';

// System 14 AI modules.

// ---------------------------------------------- 1. Visual damage estimator (pixel analysis per panel)
export const PANELS = [
  { id: 'rear', name: 'Rear bumper & quarter', x0: 14, x1: 70, repair: 1000, replace: 3600 },
  { id: 'reardoor', name: 'Rear door', x0: 74, x1: 128, repair: 1100, replace: 4200 },
  { id: 'frontdoor', name: 'Front wing & door', x0: 132, x1: 192, repair: 1200, replace: 4500 },
  { id: 'front', name: 'Front bumper', x0: 196, x1: 230, repair: 900, replace: 2800 },
] as const;
export type Damage = { panel: string; x: number; y: number; w: number; h: number; kind: 'scratch' | 'dent' };
export const carSvg = (damage: Damage[], paint = '#2f6fd1') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 120" width="240" height="120">
<rect width="240" height="120" fill="#e9edf1"/><rect y="104" width="240" height="16" fill="#9aa3ab"/>
<path d="M12 80 L12 52 Q14 46 30 44 L70 42 L96 22 L168 22 L196 44 L224 48 Q232 52 232 62 L232 80 Z" fill="${paint}"/>
<path d="M78 44 L100 26 L130 26 L130 44 Z M134 44 L134 26 L164 26 L188 44 Z" fill="#cfe6f5"/>
${damage.map((d) => d.kind === 'dent'
    ? `<ellipse cx="${d.x}" cy="${d.y}" rx="${d.w / 2}" ry="${d.h / 2}" fill="#3a3d42"/><ellipse cx="${d.x - 2}" cy="${d.y - 2}" rx="${d.w / 4}" ry="${d.h / 5}" fill="#8b9096"/>`
    : `<path d="M${d.x} ${d.y} l${d.w} ${d.h / 3} M${d.x + 2} ${d.y + 4} l${d.w - 4} ${d.h / 3} M${d.x} ${d.y + 8} l${d.w - 2} ${d.h / 4}" stroke="#d8dadc" stroke-width="2.2"/>`).join('')}
<circle cx="60" cy="88" r="16" fill="#1d1f22"/><circle cx="60" cy="88" r="7" fill="#9aa3ab"/><circle cx="186" cy="88" r="16" fill="#1d1f22"/><circle cx="186" cy="88" r="7" fill="#9aa3ab"/></svg>`;

export const SAMPLES: Record<string, { label: string; damage: Damage[] }> = {
  scratch: { label: 'Scratch on rear door', damage: [{ panel: 'reardoor', x: 86, y: 56, w: 30, h: 12, kind: 'scratch' }] },
  front: { label: 'Front collision', damage: [{ panel: 'front', x: 214, y: 62, w: 26, h: 22, kind: 'dent' }, { panel: 'frontdoor', x: 160, y: 60, w: 34, h: 20, kind: 'dent' }, { panel: 'frontdoor', x: 140, y: 52, w: 26, h: 12, kind: 'scratch' }] },
  clean: { label: 'No visible damage', damage: [] },
};

const rgb2sat = (r: number, g: number, b: number) => { const max = Math.max(r, g, b), min = Math.min(r, g, b); return max ? (max - min) / max : 0; };
export interface Estimate { lines: { panel: string; share: number; action: 'None' | 'Repair' | 'Replace'; cost: number }[]; total: number }
export const estimateDamage = (src: string): Promise<Estimate> => new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas'); c.width = 240; c.height = 120;
    const ctx = c.getContext('2d', { willReadFrequently: true }); if (!ctx) return reject(new Error('Canvas unavailable'));
    ctx.drawImage(img, 0, 0, 240, 120);
    const d = ctx.getImageData(0, 0, 240, 120).data;
    const lines = PANELS.map((p) => {
      let body = 0, bad = 0;
      for (let y = 48; y <= 74; y++) for (let x = p.x0; x <= p.x1; x++) {
        if (Math.hypot(x - 60, y - 88) < 18 || Math.hypot(x - 186, y - 88) < 18) continue; // wheel arches
        const i = (y * 240 + x) * 4; const r = d[i], g = d[i + 1], b = d[i + 2];
        if (r > 215 && g > 225 && b > 230 && rgb2sat(r, g, b) < 0.06) continue; // background
        body++;
        if (rgb2sat(r, g, b) < 0.3) bad++;
      }
      const share = body ? bad / body : 0;
      const action = share < 0.02 ? 'None' as const : share < 0.2 ? 'Repair' as const : 'Replace' as const;
      return { panel: p.name, share, action, cost: action === 'Repair' ? p.repair : action === 'Replace' ? p.replace : 0 };
    });
    resolve({ lines, total: lines.reduce((s, l) => s + l.cost, 0) });
  };
  img.onerror = () => reject(new Error('Photo unreadable'));
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src);
});

// ---------------------------------------------- 2. Fraud scorer (Trained)
export const FRAUD_MODEL = fraudJson as LinearModel;
export interface ClaimFacts { days_since_policy_start: number; claim_to_value_ratio: number; prior_claims_2y: number; days_to_report: number; night_incident: number; police_report: number }
export const fraudScore = (f: ClaimFacts) => predictLogistic(FRAUD_MODEL, f as unknown as Record<string, number>);
export const fraudReasons = (f: ClaimFacts) => [
  f.days_since_policy_start < 60 && `policy only ${f.days_since_policy_start} days old`,
  f.claim_to_value_ratio > 0.3 && `claim is ${Math.round(f.claim_to_value_ratio * 100)}% of vehicle value`,
  f.prior_claims_2y >= 2 && `${f.prior_claims_2y} claims in 2 years`,
  f.days_to_report > 7 && `reported after ${f.days_to_report} days`,
  f.night_incident === 1 && 'night incident',
  f.police_report === 0 && 'no police report',
].filter(Boolean) as string[];

// ---------------------------------------------- 3. Micro-claim approver (Rules)
export const MICRO_LIMIT = 3000;
export const microDecision = (x: { estimate: number; fraud: number; policyDays: number; injury: boolean; analysed: boolean }) => {
  const checks = [
    { ok: x.analysed, text: 'Photos analysed' },
    { ok: x.estimate > 0 && x.estimate <= MICRO_LIMIT, text: `Estimate ≤ GH₵ ${MICRO_LIMIT.toLocaleString()}` },
    { ok: x.fraud < 0.15, text: 'Fraud risk < 15%' },
    { ok: x.policyDays > 30, text: 'Policy older than 30 days' },
    { ok: !x.injury, text: 'No injury' },
  ];
  return { approve: checks.every((c) => c.ok), checks, route: x.fraud >= FRAUD_MODEL.threshold! ? 'Investigator' as const : 'Adjuster' as const };
};

// ---------------------------------------------- 4. Policy pricer (Rules) — illustrative rating table
export interface QuoteIn { value: number; age: number; yearsLicensed: number; claimFree: number; use: 'Private' | 'Ride-hailing' | 'Commercial'; region: 'Greater Accra' | 'Other regions'; tracker: boolean }
export const priceQuote = (q: QuoteIn) => {
  const factors: { name: string; factor: number }[] = [];
  const base = q.value * 0.045;
  factors.push({ name: q.age < 25 ? 'Driver under 25' : q.age > 65 ? 'Driver over 65' : 'Driver 25–65', factor: q.age < 25 ? 1.35 : q.age > 65 ? 1.15 : 1 });
  factors.push({ name: q.yearsLicensed < 2 ? 'Licensed under 2 years' : 'Licensed 2+ years', factor: q.yearsLicensed < 2 ? 1.2 : 1 });
  factors.push({ name: `${q.use} use`, factor: q.use === 'Ride-hailing' ? 1.45 : q.use === 'Commercial' ? 1.3 : 1 });
  factors.push({ name: q.region, factor: q.region === 'Greater Accra' ? 1.1 : 1 });
  const ncd = Math.min(4, Math.max(0, Math.floor(q.claimFree))) * 0.1;
  factors.push({ name: `No-claim discount (${Math.round(ncd * 100)}%)`, factor: 1 - ncd });
  if (q.tracker) factors.push({ name: 'Tracker fitted (−5%)', factor: 0.95 });
  const premium = Math.round(factors.reduce((p, f) => p * f.factor, base));
  return { base: Math.round(base), factors, premium, monthly: Math.round((premium * 1.05) / 12) };
};
