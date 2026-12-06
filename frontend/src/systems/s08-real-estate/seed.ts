import type { AuditEntry } from '../../core/demoStore';

// Fictional listings in Greater Accra. Photos are generated illustrations (no real properties).

export interface Photo { kind: 'gen'; seed: number; dark?: boolean; blur?: boolean }
export interface Listing {
  id: string; title: string; area: string; bedrooms: number; sqm: number; furnished: boolean; backup: boolean; features: string[]; age: number;
  asking: number; advance: number; owner: string; photos: (Photo | { kind: 'upload'; data: string })[]; status: 'Published' | 'Flagged' | 'Rejected'; flags?: string[]; reason?: string;
}
export interface Viewing { id: string; listingId: string; when: string; status: 'Requested' | 'Accepted' }
export interface ReState { listings: Listing[]; viewings: Viewing[]; audit: AuditEntry[] }

/** Procedural house photo (original artwork). Different seeds give clearly different images. */
export const houseSvg = (p: Photo, size = 320) => {
  let r = p.seed * 7919 + 13;
  const rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
  const skyTop = ['#7cc4f2', '#f6b26b', '#9fd3ff', '#c3b1e1', '#86d0c8'][p.seed % 5];
  const wall = ['#f3e2c7', '#e8eef2', '#f7d9c4', '#d9e7d1', '#fbe7a1', '#e3d4f0'][Math.floor(rnd() * 6)];
  const roof = ['#a23b2a', '#5a5f73', '#8c5a2b', '#2f6f6a'][Math.floor(rnd() * 4)];
  const hx = 20 + rnd() * 120, hw = 150 + rnd() * 60, hh = 90 + rnd() * 40, ground = 210 + rnd() * 30;
  const storeys = rnd() > 0.5 ? 2 : 1;
  const win = Array.from({ length: storeys * 3 }, (_, i) => `<rect x="${hx + 16 + (i % 3) * (hw / 3.2)}" y="${ground - hh + 16 + Math.floor(i / 3) * (hh / 2.2)}" width="${hw / 6}" height="${hh / 5}" fill="#3e6b8a" stroke="#fff" stroke-width="3"/>`).join('');
  const palm = rnd() > 0.4 ? `<rect x="${hx > 100 ? 40 : 270}" y="${ground - 120}" width="8" height="120" fill="#7a5230"/><circle cx="${hx > 100 ? 44 : 274}" cy="${ground - 125}" r="32" fill="#2e8b45"/>` : '';
  const body = `<rect width="320" height="${ground}" fill="${skyTop}"/><rect y="${ground}" width="320" height="${320 - ground}" fill="#6f9a4a"/>${palm}
<rect x="${hx}" y="${ground - hh}" width="${hw}" height="${hh}" fill="${wall}"/><polygon points="${hx - 12},${ground - hh} ${hx + hw / 2},${ground - hh - 55} ${hx + hw + 12},${ground - hh}" fill="${roof}"/>${win}
<rect x="${hx + hw / 2 - 14}" y="${ground - 50}" width="28" height="50" fill="#6b3f1d"/><rect x="0" y="${ground + 20}" width="320" height="14" fill="#b9b2a5"/>`;
  const filter = p.blur ? '<defs><filter id="b"><feGaussianBlur stdDeviation="7"/></filter></defs>' : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320" width="${size}" height="${size}">${filter}<g ${p.blur ? 'filter="url(#b)"' : ''}>${body}</g>${p.dark ? '<rect width="320" height="320" fill="#000" fill-opacity="0.82"/>' : ''}</svg>`;
};
export const photoSrc = (p: Listing['photos'][number]) => (p.kind === 'upload' ? p.data : 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(houseSvg(p)));

export const seedRe = (): ReState => ({
  listings: [
    { id: 'L1', title: '2-bed apartment, Mensah Wood estate', area: 'East Legon', bedrooms: 2, sqm: 95, furnished: true, backup: true, features: ['generator', 'water', 'parking', 'security'], age: 4, asking: 6500, advance: 6, owner: 'Adjei Properties', photos: [{ kind: 'gen', seed: 2 }, { kind: 'gen', seed: 3 }], status: 'Published' },
    { id: 'L2', title: '2-bed flat near Boundary Road', area: 'East Legon', bedrooms: 2, sqm: 85, furnished: true, backup: true, features: ['generator', 'water'], age: 10, asking: 9800, advance: 12, owner: 'Prime Homes Agency', photos: [{ kind: 'gen', seed: 5 }], status: 'Published' },
    { id: 'L3', title: '2-bed unfurnished, Ogbojo', area: 'East Legon', bedrooms: 2, sqm: 80, furnished: false, backup: false, features: ['parking'], age: 12, asking: 3800, advance: 6, owner: 'Mrs. Quaye', photos: [{ kind: 'gen', seed: 7 }], status: 'Published' },
    { id: 'L4', title: '3-bed townhouse, Community 18', area: 'Spintex', bedrooms: 3, sqm: 140, furnished: false, backup: true, features: ['water', 'parking', 'security'], age: 6, asking: 5200, advance: 6, owner: 'Spintex Realty', photos: [{ kind: 'gen', seed: 11 }], status: 'Published' },
    { id: 'L5', title: 'Chamber and hall self-contained', area: 'Madina', bedrooms: 1, sqm: 45, furnished: false, backup: false, features: ['water'], age: 15, asking: 1200, advance: 12, owner: 'Mr. Tetteh', photos: [{ kind: 'gen', seed: 13 }], status: 'Published' },
    { id: 'L6', title: '3-bed apartment with pool', area: 'Airport Residential', bedrooms: 3, sqm: 170, furnished: true, backup: true, features: ['generator', 'water', 'parking', 'security'], age: 3, asking: 18000, advance: 12, owner: 'Unknown agent', photos: [{ kind: 'gen', seed: 2 }], status: 'Flagged', flags: ['Photo matches listing L1', 'Asking 46% above fair rent'] },
    { id: 'L7', title: '1-bed studio, Labadi Road', area: 'Osu', bedrooms: 1, sqm: 50, furnished: true, backup: true, features: ['generator', 'security'], age: 8, asking: 4200, advance: 6, owner: 'Osu Lets', photos: [{ kind: 'gen', seed: 17 }], status: 'Published' },
    { id: 'L8', title: '4-bed family house', area: 'Adenta', bedrooms: 4, sqm: 190, furnished: false, backup: true, features: ['water', 'parking'], age: 9, asking: 4800, advance: 6, owner: 'Adenta Homes', photos: [{ kind: 'gen', seed: 19 }], status: 'Published' },
  ],
  viewings: [],
  audit: [{ at: new Date().toISOString(), actor: 'System', action: 'Demo data loaded (fictional listings)' }],
});
