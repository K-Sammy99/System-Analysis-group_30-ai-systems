import type { AuditEntry } from '../../core/demoStore';
import type { Bin, Day, Material, Pt, Report } from './ai';

// Fictional collection zone; coordinates are kilometres on a local grid.

export interface SortRec { id: string; ai: Material; confidence: number; final: Material; manual: boolean }
export interface WasteState {
  bins: Bin[]; day: Day; depot: Pt; station: Pt;
  route: { stops: string[]; done: string[]; approved: boolean } | null;
  sorts: SortRec[]; nextItem: number; reports: Report[]; questions: { q: string; answered: boolean }[]; audit: AuditEntry[];
}

export const AREAS = [
  { name: 'Madina Market', x: 3.2, y: 2.1 }, { name: 'Ashaley Botwe drain', x: 6.6, y: 4.9 }, { name: 'Adenta Barrier', x: 7.8, y: 2.6 }, { name: 'Zongo Junction', x: 2.1, y: 4.4 }, { name: 'Estate roadside', x: 5.0, y: 6.1 },
];

export const seedWaste = (): WasteState => {
  const raw: [string, string, number, number, number, boolean, number][] = [
    ['B01', 'Madina Zongo Junction', 1.8, 4.2, 60, false, 58], ['B02', 'Madina Estates', 2.6, 5.6, 35, false, 31], ['B03', 'Firestone', 1.2, 2.3, 48, false, 64],
    ['B04', 'Madina Library', 2.8, 3.1, 22, true, 55], ['B05', 'Social Welfare', 3.9, 4.0, 40, false, 22], ['B06', 'Atomic Junction', 4.6, 1.2, 30, true, 71],
    ['B07', 'Madina Market', 3.3, 2.0, 15, true, 92], ['B08', 'Redco Flats', 5.4, 3.3, 75, false, 44], ['B09', 'Ashaley Botwe Road', 6.4, 4.6, 52, false, 36],
    ['B10', 'Adenta Barrier', 7.6, 2.4, 20, true, 66], ['B11', 'Adenta SSNIT Flats', 8.4, 3.9, 80, false, 39], ['B12', 'Commandos', 7.1, 5.6, 45, false, 74],
    ['B13', 'Frafraha', 9.2, 5.0, 38, false, 18], ['B14', 'Adenta Market', 8.8, 1.6, 12, true, 81], ['B15', 'Pantang Junction', 5.6, 6.4, 28, false, 47], ['B16', 'UPSA Road', 4.2, 5.2, 55, false, 26],
  ];
  return {
    bins: raw.map(([id, area, x, y, households, commercial, fill]) => ({ id, area, x, y, households, commercial, fill })),
    day: { market: true, rainy: false, festive: new Date().getMonth() === 11 },
    depot: { id: 'Depot', x: 0.6, y: 0.6 }, station: { id: 'Transfer station', x: 9.4, y: 6.4 },
    route: null, sorts: [], nextItem: 1,
    reports: [
      { id: 'DR-1', x: 6.6, y: 4.9, size: 'Medium', nearDrain: true, area: 'Ashaley Botwe drain', status: 'Open', at: new Date(Date.now() - 2 * 864e5).toISOString() },
      { id: 'DR-0', x: 6.65, y: 4.85, size: 'Large', nearDrain: true, area: 'Ashaley Botwe drain', status: 'Cleared', at: new Date(Date.now() - 40 * 864e5).toISOString() },
      { id: 'DR-2', x: 2.1, y: 4.4, size: 'Small', nearDrain: false, area: 'Zongo Junction', status: 'Open', at: new Date(Date.now() - 864e5).toISOString() },
    ],
    questions: [],
    audit: [{ at: new Date().toISOString(), actor: 'System', action: 'Demo data loaded (fictional collection zone)' }],
  };
};
