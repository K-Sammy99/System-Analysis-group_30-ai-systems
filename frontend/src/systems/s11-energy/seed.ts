import type { AuditEntry } from '../../core/demoStore';
import type { MeterFeatures, Topo } from './ai';

// Fictional distribution network "Madina & Adenta feeders"; all names and figures invented.

export interface Meter extends MeterFeatures { no: string; customer: string; transformer: string; monthKwh: number; inspection?: { outcome: 'Confirmed bypass' | 'Faulty meter' | 'No issue'; notes: string } }
export interface Ticket { id: string; device: string; kind: string; reports: string[]; status: 'Open' | 'Crew dispatched' | 'Restored'; crew?: string; at: string }
export interface EnergyState {
  topo: Topo & { capacity: Record<string, number> };
  meters: Meter[]; supplied: Record<string, number>;
  myMeter: string; daily: number[]; budget: number; daysInMonth: number;
  todayLoad: number[]; tempsTomorrow: number[]; tomorrowWeekend: boolean;
  reports: string[]; tickets: Ticket[]; audit: AuditEntry[];
}

const NAMES = ['Akua Asante', 'Kofi Mensah', 'Esi Boateng', 'Yaw Owusu', 'Ama Darko', 'Kwesi Appiah', 'Abena Nkrumah', 'Kojo Ansah', 'Adwoa Sarpong', 'Fiifi Quaye', 'Efua Addo', 'Nana Agyei',
  'Akosua Frimpong', 'Kwame Tetteh', 'Afia Ofori', 'Yaw Badu', 'Maame Acheampong', 'Ekow Mensah', 'Araba Wiredu', 'Kobby Asamoah', 'Dzifa Agbeko', 'Selorm Ahiable', 'Elikem Dogbe', 'Mawuli Kpodo',
  'Naa Lamptey', 'Nii Tagoe', 'Korkor Quaynor', 'Tetteh Ashong', 'Adjoa Bonsu', 'Kwaku Duah', 'Esi Ampofo', 'Yaa Konadu', 'Kwabena Osei', 'Akos Nyarko', 'Ato Sackey', 'Efia Mends'];

export const seedEnergy = (): EnergyState => {
  const tx = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6'];
  const meters: Meter[] = [];
  let s = 11; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  tx.forEach((t, ti) => {
    for (let i = 0; i < 6; i++) {
      const no = `M-10${2 + ti}${String(i + 1).padStart(2, '0')}`;
      meters.push({ no, customer: NAMES[ti * 6 + i], transformer: t, monthKwh: Math.round(220 + r() * 160),
        usage_vs_own_history: +(0.9 + r() * 0.25).toFixed(2), usage_vs_neighbours: +(0.8 + r() * 0.45).toFixed(2), zero_reading_days: r() < 0.2 ? 1 : 0, tamper_alerts: 0, night_day_ratio: +(0.75 + r() * 0.3).toFixed(2) });
    }
  });
  const patch = (no: string, p: Partial<Meter>) => Object.assign(meters.find((m) => m.no === no)!, p);
  patch('M-10302', { usage_vs_own_history: 0.42, usage_vs_neighbours: 0.35, zero_reading_days: 3, tamper_alerts: 1, night_day_ratio: 0.55, monthKwh: 96 });
  patch('M-10305', { usage_vs_own_history: 0.71, usage_vs_neighbours: 0.6, zero_reading_days: 2, tamper_alerts: 4, night_day_ratio: 0.7, monthKwh: 150 });
  patch('M-10503', { usage_vs_own_history: 0.66, usage_vs_neighbours: 0.7, zero_reading_days: 6, tamper_alerts: 0, night_day_ratio: 0.9, monthKwh: 170 });
  const billed = (t: string) => meters.filter((m) => m.transformer === t).reduce((a, m) => a + m.monthKwh, 0);
  const supplied: Record<string, number> = {};
  tx.forEach((t) => { supplied[t] = Math.round(billed(t) * (t === 'T2' ? 1.34 : t === 'T4' ? 1.16 : 1.07)); });
  const daily = [11.2, 10.8, 12.4, 9.9, 10.6, 13.1, 14.2, 11.0, 10.4, 11.8, 12.0, 10.2, 13.6, 14.8, 11.4, 12.2, 11.9, 12.8, 13.3, 12.6];
  const todayLoad = [6.4, 6.1, 5.9, 5.8, 6.0, 6.8, 8.1, 9.0, 9.4, 9.8, 10.1, 10.4, 10.6, 10.5, 10.3, 10.2, 10.6, 11.4, 12.6, 13.1, 13.0, 12.2, 10.4, 8.0];
  const tempsTomorrow = [26, 26, 25, 25, 25, 25, 26, 27, 28, 30, 31, 32, 33, 33, 34, 33, 32, 31, 30, 29, 28, 28, 27, 27];
  return {
    topo: {
      feeders: [{ id: 'F1', name: 'Madina 11 kV feeder' }, { id: 'F2', name: 'Adenta 11 kV feeder' }],
      transformers: tx.map((t, i) => ({ id: t, feeder: i < 4 ? 'F1' : 'F2', customers: meters.filter((m) => m.transformer === t).map((m) => m.no) })),
      capacity: { F1: 13, F2: 12 },
    },
    meters, supplied, myMeter: 'M-10203', daily, budget: 550, daysInMonth: 31, todayLoad, tempsTomorrow, tomorrowWeekend: false,
    reports: [], tickets: [],
    audit: [{ at: new Date().toISOString(), actor: 'System', action: 'Demo data loaded (fictional feeders and customers)' }],
  };
};
