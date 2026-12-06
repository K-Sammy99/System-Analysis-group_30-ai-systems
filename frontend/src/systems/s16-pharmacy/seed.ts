import type { AuditEntry } from '../../core/demoStore';
import type { Batch } from './ai';

// Fictional pharmacy "Akwaaba Community Pharmacy"; patients, prescribers and brands invented.

export interface Patient { id: string; name: string; allergies: string[]; current: string[] }
export interface SampleRx { id: string; patient: string; prescriber: string; clinic: string; lines: { written: string; ocr: string; conf: number[] }[] }
export interface RxRec {
  id: string; patient: string; sample?: string; text: string; source: string;
  status: 'Submitted' | 'Dispensed' | 'Referred to prescriber';
  choice: Record<number, string>; actions?: Record<string, string>; label?: string[]; at: string;
}
export interface PharmState { patients: Patient[]; stock: Record<string, { lastWeek: number; batches: Batch[] }>; rxs: RxRec[]; pos: { drug: string; qty: number; status: 'Approved' }[]; audit: AuditEntry[] }

export const SAMPLES: SampleRx[] = [
  { id: 'RX-A', patient: 'P1', prescriber: 'Dr. K. Boadu', clinic: 'Ridge Family Clinic', lines: [
    { written: 'Amoxycillin 500mg tds x 5/7', ocr: 'Amoxycilin 500mg tds x 5/7', conf: [0.71, 0.93, 0.95, 0.88] },
    { written: 'Ibuprofen 400mg tds prn x 3/7', ocr: 'Ibuprofen 400mg tds prn x 3/7', conf: [0.9, 0.94, 0.9, 0.82, 0.86] },
  ] },
  { id: 'RX-B', patient: 'P2', prescriber: 'Dr. A. Tetteh', clinic: 'Madina Polyclinic', lines: [
    { written: 'Coartem 4 tabs bd x 3/7', ocr: 'Coartem 4 tabs bd x 3/7', conf: [0.84, 0.97, 0.9, 0.93, 0.91] },
    { written: 'PCM 1g tds x 3/7', ocr: 'PCM 1g tds x 3/7', conf: [0.95, 0.77, 0.94, 0.9] },
  ] },
];

const exp = (days: number) => new Date(Date.now() + days * 864e5).toISOString().slice(0, 10);

export const seedPharm = (): PharmState => ({
  patients: [
    { id: 'P1', name: 'Ama Owusu', allergies: ['Penicillin'], current: ['warfarin'] },
    { id: 'P2', name: 'Kwabena Mensah', allergies: [], current: [] },
  ],
  stock: {
    'AMX-B': { lastWeek: 40, batches: [{ id: 'AX-2301', drug: 'AMX-B', expiry: exp(400), qty: 120 }] },
    'AMX-G': { lastWeek: 150, batches: [{ id: 'AG-2290', drug: 'AMX-G', expiry: exp(300), qty: 420 }] },
    'AL-B': { lastWeek: 60, batches: [{ id: 'AB-2240', drug: 'AL-B', expiry: exp(240), qty: 96 }] },
    'AL-G': { lastWeek: 180, batches: [{ id: 'AL-2230', drug: 'AL-G', expiry: exp(200), qty: 360 }] },
    PCM: { lastWeek: 400, batches: [{ id: 'MT-2211', drug: 'PCM', expiry: exp(20), qty: 1500 }, { id: 'MT-2260', drug: 'PCM', expiry: exp(500), qty: 200 }] },
    IBU: { lastWeek: 120, batches: [{ id: 'IB-2207', drug: 'IBU', expiry: exp(150), qty: 300 }] },
    MTZ: { lastWeek: 70, batches: [{ id: 'MZ-2199', drug: 'MTZ', expiry: exp(25), qty: 400 }] },
    CIP: { lastWeek: 30, batches: [{ id: 'CP-2215', drug: 'CIP', expiry: exp(260), qty: 80 }] },
    WAR: { lastWeek: 20, batches: [{ id: 'WF-2180', drug: 'WAR', expiry: exp(330), qty: 140 }] },
    ASA: { lastWeek: 90, batches: [{ id: 'AS-2244', drug: 'ASA', expiry: exp(420), qty: 600 }] },
    LIS: { lastWeek: 60, batches: [{ id: 'LS-2250', drug: 'LIS', expiry: exp(380), qty: 140 }] },
    MET: { lastWeek: 110, batches: [{ id: 'MF-2233', drug: 'MET', expiry: exp(290), qty: 700 }] },
    ANT: { lastWeek: 35, batches: [{ id: 'AT-2241', drug: 'ANT', expiry: exp(180), qty: 60 }] },
  },
  rxs: [],
  pos: [],
  audit: [{ at: new Date().toISOString(), actor: 'System', action: 'Demo data loaded (fictional pharmacy, patients and brands)' }],
});

export const rxSvg = (s: SampleRx, patientName: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 220" width="320" height="220">
<rect width="320" height="220" fill="#fdfcf6"/>${Array.from({ length: 8 }, (_, i) => `<line x1="10" x2="310" y1="${70 + i * 18}" y2="${70 + i * 18}" stroke="#c9dbe8" stroke-width="0.8"/>`).join('')}
<text x="12" y="20" font-family="Arial" font-size="11" font-weight="bold" fill="#1d4d7a">${s.clinic} (fictional)</text>
<text x="12" y="36" font-family="Arial" font-size="9" fill="#555">Patient: ${patientName}</text><text x="12" y="52" font-family="Georgia" font-size="20" fill="#1d4d7a">℞</text>
${s.lines.map((l, i) => `<text x="${34 + i * 3}" y="${86 + i * 36}" transform="rotate(${i ? -2 : 1.5} 40 ${86 + i * 36})" font-family="'Segoe Script','Brush Script MT','Comic Sans MS',cursive" font-size="15" fill="#22305e">${l.written}</text>`).join('')}
<text x="200" y="205" font-family="'Segoe Script','Brush Script MT',cursive" font-size="13" fill="#22305e">${s.prescriber}</text></svg>`;
