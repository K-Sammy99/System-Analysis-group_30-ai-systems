import type { AuditEntry } from '../../core/demoStore';
import type { Arrival, DayInfo, RoomRec, RoomType } from './ai';

// Fictional "Coastline Business Hotel, Takoradi" — 24 rooms.

export interface Booking { id: string; guest: string; phone: string; type: string; date: string; nights: number; total: number; deposit: number; status: 'Confirmed' }
export interface Request { id: string; room: string; text: string; dept: string; urgent: boolean; targetMin: number; status: 'Open' | 'Done'; at: string }
export interface HotelState {
  types: RoomType[]; rooms: RoomRec[]; days: DayInfo[]; approved: Record<string, number>; // key `${date}|${typeId}`
  arrivals: Arrival[]; bookings: Booking[]; requests: Request[]; attendants: string[]; audit: AuditEntry[];
}

const iso = (d: Date) => d.toISOString().slice(0, 10);

export const seedHotel = (): HotelState => {
  const types: RoomType[] = [
    { id: 'STD', name: 'Standard', base: 650, floor: 520, ceiling: 850, rooms: 12 },
    { id: 'DLX', name: 'Deluxe', base: 900, floor: 720, ceiling: 1200, rooms: 9 },
    { id: 'STE', name: 'Suite', base: 1500, floor: 1200, ceiling: 2000, rooms: 3 },
  ];
  const rooms: RoomRec[] = [];
  const statuses: RoomRec['status'][] = ['Occupied', 'Dirty', 'Inspected', 'Occupied', 'Clean', 'Dirty', 'Occupied', 'Occupied'];
  types.forEach((t, ti) => {
    for (let i = 0; i < t.rooms; i++) {
      const no = `${ti + 1}${String(i + 1).padStart(2, '0')}`;
      const status = statuses[(i + ti * 3) % statuses.length];
      rooms.push({ no, type: t.id, status, checkout: status === 'Dirty' ? (i + ti) % 2 === 0 : undefined });
    }
  });
  // Ensure Deluxe has no clean rooms so an arrival needs one cleaned first
  rooms.forEach((r) => { if (r.type === 'DLX' && (r.status === 'Clean' || r.status === 'Inspected')) { r.status = 'Dirty'; r.checkout = true; } });
  const start = new Date(); start.setHours(12, 0, 0, 0);
  const booked = [0.79, 0.63, 0.58, 0.71, 0.48, 0.35, 0.33, 0.42, 0.6, 0.7, 0.36, 0.25, 0.22, 0.3];
  const days: DayInfo[] = booked.map((b, i) => {
    const d = new Date(start.getTime() + i * 864e5);
    const wd = d.getDay();
    return { date: iso(d), daysAhead: i, shareBooked: b, weekend: wd === 5 || wd === 6, event: i === 8 || i === 9 ? 'Takoradi Harbour Festival' : undefined, peak: d.getMonth() === 11 };
  });
  return {
    types, rooms, days, approved: {},
    arrivals: [
      { id: 'A1', guest: 'Efua Mensah', type: 'DLX', etaH: 13 },
      { id: 'A2', guest: 'Kojo Asante', type: 'STE', etaH: 15, vip: true },
      { id: 'A3', guest: 'Ama Boateng', type: 'STD', etaH: 12 },
      { id: 'A4', guest: 'Yaw Darko', type: 'DLX', etaH: 17 },
      { id: 'A5', guest: 'Akosua Owusu', type: 'STD', etaH: 19 },
    ],
    bookings: [],
    requests: [
      { id: 'SR-1', room: '104', text: 'Please bring two extra towels', dept: 'Housekeeping', urgent: false, targetMin: 45, status: 'Open', at: new Date(Date.now() - 20 * 60e3).toISOString() },
    ],
    attendants: ['Abena', 'Fiifi'],
    audit: [{ at: new Date().toISOString(), actor: 'System', action: 'Demo data loaded (fictional hotel)' }],
  };
};
