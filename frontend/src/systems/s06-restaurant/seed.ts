import type { AuditEntry } from '../../core/demoStore';
import type { Ingredient, MenuItem, RecipeLine, Ticket, Waste } from './ai';

// Fictional restaurant "Chop Bar & Grill, Osu" with a delivery kitchen.

export const MENU: MenuItem[] = [
  { id: 'jollof', name: 'Jollof rice with chicken', category: 'Mains', price: 85, cook: 18, active: true },
  { id: 'waakye', name: 'Waakye special', category: 'Mains', price: 70, cook: 12, allergens: 'egg', active: true },
  { id: 'banku', name: 'Banku & grilled tilapia', category: 'Mains', price: 120, cook: 25, allergens: 'fish', active: true },
  { id: 'fufu', name: 'Fufu & light soup with goat', category: 'Mains', price: 110, cook: 20, active: true },
  { id: 'redred', name: 'Red red with fried plantain', category: 'Mains', price: 60, cook: 10, active: true },
  { id: 'friedrice', name: 'Fried rice & beef', category: 'Mains', price: 80, cook: 15, allergens: 'soy', active: true },
  { id: 'kelewele', name: 'Kelewele', category: 'Sides', price: 30, cook: 8, allergens: 'peanuts', active: true },
  { id: 'wings', name: 'Spicy chicken wings', category: 'Sides', price: 45, cook: 14, active: true },
  { id: 'sobolo', name: 'Sobolo (hibiscus)', category: 'Drinks', price: 20, cook: 1, active: true },
  { id: 'coconut', name: 'Fresh coconut', category: 'Drinks', price: 25, cook: 1, active: true },
];
export const INGREDIENTS: Ingredient[] = [
  { id: 'rice', name: 'Rice', unit: 'kg', cost: 18, stock: 14 },
  { id: 'chicken', name: 'Chicken', unit: 'kg', cost: 55, stock: 9 },
  { id: 'tilapia', name: 'Tilapia', unit: 'kg', cost: 70, stock: 6 },
  { id: 'goat', name: 'Goat meat', unit: 'kg', cost: 95, stock: 5 },
  { id: 'beef', name: 'Beef', unit: 'kg', cost: 85, stock: 4 },
  { id: 'beans', name: 'Black-eyed beans', unit: 'kg', cost: 22, stock: 8 },
  { id: 'plantain', name: 'Ripe plantain', unit: 'kg', cost: 12, stock: 20 },
  { id: 'tomato', name: 'Tomatoes', unit: 'kg', cost: 20, stock: 12 },
  { id: 'dough', name: 'Corn & cassava dough', unit: 'kg', cost: 10, stock: 10 },
  { id: 'hibiscus', name: 'Dried hibiscus', unit: 'kg', cost: 60, stock: 2 },
];
export const RECIPES: RecipeLine[] = [
  { item: 'jollof', ingredient: 'rice', qty: 0.15 }, { item: 'jollof', ingredient: 'chicken', qty: 0.25 }, { item: 'jollof', ingredient: 'tomato', qty: 0.08 },
  { item: 'waakye', ingredient: 'rice', qty: 0.12 }, { item: 'waakye', ingredient: 'beans', qty: 0.06 }, { item: 'waakye', ingredient: 'tomato', qty: 0.04 },
  { item: 'banku', ingredient: 'dough', qty: 0.3 }, { item: 'banku', ingredient: 'tilapia', qty: 0.45 }, { item: 'banku', ingredient: 'tomato', qty: 0.05 },
  { item: 'fufu', ingredient: 'goat', qty: 0.25 }, { item: 'fufu', ingredient: 'plantain', qty: 0.3 }, { item: 'fufu', ingredient: 'tomato', qty: 0.1 },
  { item: 'redred', ingredient: 'beans', qty: 0.12 }, { item: 'redred', ingredient: 'plantain', qty: 0.25 }, { item: 'redred', ingredient: 'tomato', qty: 0.05 },
  { item: 'friedrice', ingredient: 'rice', qty: 0.15 }, { item: 'friedrice', ingredient: 'beef', qty: 0.18 },
  { item: 'kelewele', ingredient: 'plantain', qty: 0.25 }, { item: 'wings', ingredient: 'chicken', qty: 0.3 },
  { item: 'sobolo', ingredient: 'hibiscus', qty: 0.01 },
];

/** 400 past orders with realistic pairings (jollof + sobolo, red red + kelewele, banku + coconut…). */
export const makeHistory = () => {
  let s = 17;
  const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const mains = ['jollof', 'jollof', 'jollof', 'waakye', 'waakye', 'banku', 'fufu', 'redred', 'friedrice', 'friedrice'];
  const pairs: Record<string, [string, number][]> = {
    jollof: [['sobolo', 0.6], ['wings', 0.3], ['kelewele', 0.1]], waakye: [['sobolo', 0.35], ['coconut', 0.1]], banku: [['coconut', 0.45], ['sobolo', 0.15]],
    fufu: [['coconut', 0.2]], redred: [['kelewele', 0.55], ['sobolo', 0.2]], friedrice: [['wings', 0.5], ['sobolo', 0.3]],
  };
  return Array.from({ length: 400 }, () => {
    const m = mains[Math.floor(r() * mains.length)];
    const o = [m];
    (pairs[m] ?? []).forEach(([x, p]) => { if (r() < p) o.push(x); });
    if (r() < 0.08) o.push(['kelewele', 'wings', 'coconut'][Math.floor(r() * 3)]);
    return [...new Set(o)];
  });
};

export interface Order { id: string; table: string; items: string[]; total: number; status: 'Open' | 'Paid'; at: number }
export interface RestState { menu: MenuItem[]; ingredients: Ingredient[]; tickets: Ticket[]; orders: Order[]; waste: Waste[]; pos: { id: string; ingredient: string; qty: number; suggested: number; status: 'Approved' }[]; audit: AuditEntry[] }

const ago = (min: number) => Date.now() - min * 60000;
const days = (d: number) => new Date(Date.now() - d * 864e5).toISOString();

export const seedRestaurant = (): RestState => ({
  menu: MENU.map((m) => ({ ...m })),
  ingredients: INGREDIENTS.map((g) => ({ ...g })),
  tickets: [
    { id: 'K1', table: 'T2', item: 'jollof', cook: 18, orderedAt: ago(4), status: 'Cooking' },
    { id: 'K2', table: 'T2', item: 'wings', cook: 14, orderedAt: ago(4), status: 'Queued' },
    { id: 'K3', table: 'T5', item: 'fufu', cook: 20, orderedAt: ago(1), status: 'Queued' },
  ],
  orders: [{ id: 'OR-101', table: 'T2', items: ['jollof', 'wings', 'sobolo'], total: 150, status: 'Open', at: ago(4) }],
  waste: [
    { id: 'W1', ingredient: 'rice', qty: 3.5, reason: 'Over-prepped', at: days(1) }, { id: 'W2', ingredient: 'rice', qty: 4, reason: 'Over-prepped', at: days(2) },
    { id: 'W3', ingredient: 'tilapia', qty: 1.2, reason: 'Spoiled in storage', at: days(2) }, { id: 'W4', ingredient: 'chicken', qty: 1.5, reason: 'Over-prepped', at: days(3) },
    { id: 'W5', ingredient: 'plantain', qty: 3, reason: 'Expired', at: days(3) }, { id: 'W6', ingredient: 'goat', qty: 0.6, reason: 'Plate returned', at: days(4) },
    { id: 'W7', ingredient: 'tomato', qty: 2.5, reason: 'Spoiled in storage', at: days(4) }, { id: 'W8', ingredient: 'chicken', qty: 0.8, reason: 'Burnt / cooking error', at: days(5) },
    { id: 'W9', ingredient: 'rice', qty: 3, reason: 'Over-prepped', at: days(6) }, { id: 'W10', ingredient: 'tilapia', qty: 0.9, reason: 'Spoiled in storage', at: days(6) },
  ],
  pos: [],
  audit: [{ at: new Date().toISOString(), actor: 'System', action: 'Demo data loaded (fictional restaurant)' }],
});
