import slotJson from './slot_model.json';
import { predictLinear, type LinearModel } from '../model';

// System 19 AI modules.

// ---------------------------------------------- 1. Colour previewer (hair mask + luminance-preserving recolour)
export const STYLES = ['Afro', 'Box braids', 'Twists', 'Low cut'] as const;
export type Style = typeof STYLES[number];
export const BASE_HAIR = '#2b1a12';
export const portraitSvg = (style: Style, skin = '#8d5524') => {
  const hair = (() => {
    switch (style) {
      case 'Afro': return `<ellipse cx="100" cy="80" rx="70" ry="62" fill="${BASE_HAIR}"/><ellipse cx="80" cy="60" rx="18" ry="10" fill="#4a3226"/>`;
      case 'Box braids': return `<path d="M42 90 Q44 30 100 28 Q156 30 158 90 L162 210 L38 210 Z" fill="${BASE_HAIR}"/>${Array.from({ length: 12 }, (_, i) => `<line x1="${46 + i * 10}" y1="70" x2="${44 + i * 10.5}" y2="210" stroke="#4a3226" stroke-width="2"/>`).join('')}`;
      case 'Twists': return `<ellipse cx="100" cy="72" rx="62" ry="50" fill="${BASE_HAIR}"/>${Array.from({ length: 9 }, (_, i) => `<rect x="${48 + i * 12}" y="60" width="7" height="${70 + (i % 3) * 8}" rx="3" fill="${BASE_HAIR}"/><line x1="${51 + i * 12}" y1="62" x2="${51 + i * 12}" y2="${120 + (i % 3) * 8}" stroke="#4a3226" stroke-width="1.5"/>`).join('')}`;
      default: return `<path d="M58 82 Q60 40 100 38 Q140 40 142 82 Q120 62 100 62 Q80 62 58 82 Z" fill="${BASE_HAIR}"/>`;
    }
  })();
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 220" width="200" height="220"><rect width="200" height="220" fill="#efe6dc"/>
<path d="M40 220 Q50 170 100 168 Q150 170 160 220 Z" fill="#6c3b8a"/>
${style === 'Box braids' ? hair : ''}<rect x="88" y="138" width="24" height="32" fill="${skin}"/><ellipse cx="100" cy="104" rx="40" ry="48" fill="${skin}"/>
<ellipse cx="84" cy="100" rx="5" ry="3.5" fill="#1a1a1a"/><ellipse cx="116" cy="100" rx="5" ry="3.5" fill="#1a1a1a"/><path d="M88 128 Q100 136 112 128" stroke="#b0604a" stroke-width="3" fill="none"/>
${style !== 'Box braids' ? hair : ''}</svg>`;
};
const hexRgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const recolour = (src: string, target: string): Promise<{ url: string; hairShare: number }> => new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas'); c.width = 200; c.height = 220;
    const ctx = c.getContext('2d', { willReadFrequently: true }); if (!ctx) return reject(new Error('Canvas unavailable'));
    ctx.drawImage(img, 0, 0); const data = ctx.getImageData(0, 0, 200, 220); const d = data.data;
    const [tr, tg, tb] = hexRgb(target); const baseLum = 0.299 * 0x2b + 0.587 * 0x1a + 0.114 * 0x12;
    let hair = 0;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      // hair: dark, slightly warm pixels (excludes the black eyes by requiring red ≥ blue + 8)
      if (lum < 70 && r >= b + 8 && r >= g) {
        const k = Math.min(1.8, lum / baseLum);
        d[i] = Math.min(255, tr * k * 0.85); d[i + 1] = Math.min(255, tg * k * 0.85); d[i + 2] = Math.min(255, tb * k * 0.85); hair++;
      }
    }
    ctx.putImageData(data, 0, 0);
    resolve({ url: c.toDataURL('image/png'), hairShare: hair / (200 * 220) });
  };
  img.onerror = () => reject(new Error('Photo unreadable'));
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src);
});
export const COLOURS = [{ name: 'Natural black', hex: '#2b1a12' }, { name: 'Burgundy', hex: '#8a1c3a' }, { name: 'Honey blonde', hex: '#d39a3a' }, { name: 'Copper', hex: '#b5541c' }, { name: 'Blue black', hex: '#1d2f6b' }];

// ---------------------------------------------- 2. Stylist matcher & scheduler
export interface Service { id: string; name: string; minutes: number; price: number; skill: string }
export interface Stylist { id: string; name: string; skills: string[]; rating: number; start: number; end: number } // hours
export interface Booking { id: string; client: string; stylist: string; service: string; day: string; startMin: number; endMin: number; discount: number; status: 'Booked' | 'Done' }
export const freeSlots = (st: Stylist, day: string, minutes: number, bookings: Booking[], step = 30) => {
  const busy = bookings.filter((b) => b.stylist === st.id && b.day === day).sort((a, b) => a.startMin - b.startMin);
  const out: number[] = [];
  for (let t = st.start * 60; t + minutes <= st.end * 60; t += step) if (!busy.some((b) => t < b.endMin && t + minutes > b.startMin)) out.push(t);
  return out;
};
export const matchStylists = (svc: Service, stylists: Stylist[], history: Record<string, string[]>, client: string, days: string[], bookings: Booking[]) =>
  stylists.filter((s) => s.skills.includes(svc.skill)).map((s) => {
    const first = days.map((d, i) => ({ d, i, t: freeSlots(s, d, svc.minutes, bookings)[0] })).find((x) => x.t !== undefined);
    const seen = (history[client] ?? []).includes(s.id);
    const soon = first ? 1 - first.i / days.length : 0;
    const score = 0.5 * (s.rating / 5) + 0.25 * (seen ? 1 : 0) + 0.25 * soon;
    return { s, score, seen, first };
  }).sort((a, b) => b.score - a.score);
export const conflicts = (b: Omit<Booking, 'id' | 'status'>, bookings: Booking[]) => bookings.some((x) => x.stylist === b.stylist && x.day === b.day && b.startMin < x.endMin && b.endMin > x.startMin);

// ---------------------------------------------- 3. Off-peak discounts (Trained demand model)
export const SLOT_MODEL = slotJson as LinearModel;
export const slotDemand = (weekday: number, hour: number, payday: boolean, festive: boolean) => {
  const weekend = weekday === 0 || weekday === 6;
  const r = predictLinear(SLOT_MODEL, { weekend: weekend ? 1 : 0, evening: hour >= 17 ? 1 : 0, weekday_morning: !weekend && hour < 11 ? 1 : 0, payday_week: payday ? 1 : 0, festive_season: festive ? 1 : 0 });
  return Math.min(1, Math.max(0, r.y));
};
export const discountFor = (util: number) => (util < 0.4 ? 20 : util < 0.55 ? 10 : 0);

// ---------------------------------------------- 4. Rebooking & products
export const dueBack = (visits: Record<string, { service: string; dates: string[] }>, today = new Date()) =>
  Object.entries(visits).map(([client, v]) => {
    const ds = v.dates.map((d) => new Date(d).getTime()).sort((a, b) => a - b);
    const gaps = ds.slice(1).map((d, i) => d - ds[i]);
    const avg = gaps.length ? gaps.reduce((a, b) => a + b, 0) / gaps.length : 42 * 864e5;
    const next = new Date(ds[ds.length - 1] + avg);
    return { client, service: v.service, intervalDays: Math.round(avg / 864e5), next: next.toISOString().slice(0, 10), overdue: Math.round((today.getTime() - next.getTime()) / 864e5) };
  }).sort((a, b) => b.overdue - a.overdue);
export const USAGE: Record<string, { product: string; qty: number }[]> = {
  braids: [{ product: 'Braiding hair (pack)', qty: 6 }, { product: 'Edge control', qty: 0.1 }],
  silkpress: [{ product: 'Heat protectant', qty: 0.1 }, { product: 'Shampoo (L)', qty: 0.05 }],
  colour: [{ product: 'Hair dye kit', qty: 1 }, { product: 'Shampoo (L)', qty: 0.05 }],
  twists: [{ product: 'Twisting cream', qty: 0.2 }, { product: 'Edge control', qty: 0.05 }],
  cut: [{ product: 'Clipper oil', qty: 0.02 }, { product: 'Aftershave', qty: 0.03 }],
};
