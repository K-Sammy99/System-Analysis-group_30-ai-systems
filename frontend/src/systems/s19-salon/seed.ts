import type { AuditEntry } from '../../core/demoStore';
import type { Booking, Service, Stylist } from './ai';

// Fictional salon "Crown & Comb, Osu"; all clients and staff invented.

export interface SalonState {
  services: Service[]; stylists: Stylist[]; bookings: Booking[]; history: Record<string, string[]>;
  visits: Record<string, { service: string; dates: string[] }>; stock: Record<string, number>;
  approved: Record<string, number> | null; reminded: string[]; notes: Record<string, string>; audit: AuditEntry[];
}

export const dayIso = (n: number) => { const d = new Date(Date.now() + n * 864e5); return d.toISOString().slice(0, 10); };
const ago = (n: number) => dayIso(-n);

export const seedSalon = (): SalonState => ({
  services: [
    { id: 'cut', name: 'Haircut & beard', minutes: 45, price: 80, skill: 'cut' },
    { id: 'braids', name: 'Box braids', minutes: 240, price: 450, skill: 'braids' },
    { id: 'silkpress', name: 'Silk press', minutes: 90, price: 200, skill: 'silkpress' },
    { id: 'colour', name: 'Hair colour', minutes: 120, price: 300, skill: 'colour' },
    { id: 'twists', name: 'Twist out', minutes: 120, price: 250, skill: 'twists' },
  ],
  stylists: [
    { id: 'S1', name: 'Ama', skills: ['braids', 'silkpress', 'colour'], rating: 4.8, start: 8, end: 19 },
    { id: 'S2', name: 'Kojo', skills: ['cut', 'colour'], rating: 4.6, start: 9, end: 20 },
    { id: 'S3', name: 'Efua', skills: ['braids', 'twists', 'colour'], rating: 4.7, start: 8, end: 18 },
    { id: 'S4', name: 'Selasi', skills: ['cut'], rating: 4.9, start: 10, end: 20 },
  ],
  bookings: [
    { id: 'BK-1', client: 'Naa Lamptey', stylist: 'S1', service: 'silkpress', day: dayIso(1), startMin: 13 * 60 + 30, endMin: 15 * 60, discount: 0, status: 'Booked' },
    { id: 'BK-2', client: 'Yaa Konadu', stylist: 'S1', service: 'colour', day: dayIso(1), startMin: 16 * 60, endMin: 18 * 60, discount: 0, status: 'Booked' },
    { id: 'BK-3', client: 'Kwesi Arthur', stylist: 'S4', service: 'cut', day: dayIso(1), startMin: 10 * 60, endMin: 10 * 60 + 45, discount: 0, status: 'Booked' },
    { id: 'BK-4', client: 'Esi Ampofo', stylist: 'S3', service: 'braids', day: dayIso(1), startMin: 8 * 60, endMin: 12 * 60, discount: 20, status: 'Booked' },
    { id: 'BK-5', client: 'Ato Sackey', stylist: 'S2', service: 'cut', day: dayIso(2), startMin: 17 * 60, endMin: 17 * 60 + 45, discount: 0, status: 'Booked' },
  ],
  history: { 'Adjoa Mensah': ['S1'], 'Kwesi Arthur': ['S4'] },
  visits: {
    'Adjoa Mensah': { service: 'Box braids', dates: [ago(130), ago(88), ago(46)] },
    'Kwesi Arthur': { service: 'Haircut & beard', dates: [ago(42), ago(28), ago(13)] },
    'Naa Lamptey': { service: 'Silk press', dates: [ago(60), ago(30)] },
    'Kobby Owusu': { service: 'Haircut & beard', dates: [ago(70), ago(49), ago(35)] },
    'Dzifa Agbeko': { service: 'Twist out', dates: [ago(110), ago(60)] },
    'Yaa Konadu': { service: 'Hair colour', dates: [ago(90), ago(20)] },
  },
  stock: { 'Braiding hair (pack)': 14, 'Edge control': 2, 'Heat protectant': 1.5, 'Shampoo (L)': 3, 'Hair dye kit': 2, 'Twisting cream': 1, 'Clipper oil': 0.5, 'Aftershave': 1 },
  approved: null, reminded: [], notes: { 'Adjoa Mensah': 'Prefers medium-size braids; sensitive scalp' },
  audit: [{ at: new Date().toISOString(), actor: 'System', action: 'Demo data loaded (fictional salon)' }],
});
