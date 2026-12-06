import type { AuditEntry } from '../../core/demoStore';

// Fictional sample farms in Ashanti and Bono East.

export interface Plot { id: string; farmer: string; region: string; crop: string; acres: number; soil: 'sandy' | 'loam' | 'clay'; stage: string; fertiliser: number; seed: number; weedings: number; health: number; seasonRain: number }
export interface Scan { id: string; plotId: string; sampleId?: string; label: string; confidence: number; affected: number; status: 'Auto-confirmed' | 'Awaiting agronomist' | 'Verified' | 'Corrected'; finalLabel?: string; at: string; uploaded?: boolean; image?: string }
export interface Booking { id: string; buyer: string; region: string; crop: string; tonnes: number; price: number }
export interface AgriState { plots: Plot[]; scans: Scan[]; bookings: Booking[]; alerts: { id: string; region: string; text: string; at: string }[]; audit: AuditEntry[] }

const ago = (d: number) => new Date(Date.now() - d * 86400000).toISOString();

export const seedAgri = (): AgriState => ({
  plots: [
    { id: 'PL-01', farmer: 'Kwabena Owusu', region: 'Ashanti', crop: 'Maize', acres: 3, soil: 'loam', stage: 'mid', fertiliser: 80, seed: 1, weedings: 2, health: 0.82, seasonRain: 760 },
    { id: 'PL-02', farmer: 'Akua Mensah', region: 'Ashanti', crop: 'Maize', acres: 2, soil: 'sandy', stage: 'development', fertiliser: 40, seed: 0, weedings: 1, health: 0.71, seasonRain: 690 },
    { id: 'PL-03', farmer: 'Yaw Boateng', region: 'Bono East', crop: 'Maize', acres: 5, soil: 'clay', stage: 'mid', fertiliser: 100, seed: 1, weedings: 3, health: 0.9, seasonRain: 880 },
    { id: 'PL-04', farmer: 'Ama Darko', region: 'Bono East', crop: 'Cassava', acres: 1.5, soil: 'loam', stage: 'development', fertiliser: 20, seed: 0, weedings: 2, health: 0.65, seasonRain: 820 },
  ],
  scans: [
    { id: 'SC-101', plotId: 'PL-04', sampleId: 'cassava-cmd', label: 'Cassava mosaic disease', confidence: 0.88, affected: 0.31, status: 'Auto-confirmed', at: ago(3) },
    { id: 'SC-102', plotId: 'PL-02', sampleId: 'tomato-blight', label: 'Early blight (Alternaria)', confidence: 0.79, affected: 0.18, status: 'Awaiting agronomist', at: ago(1) },
  ],
  bookings: [{ id: 'BK-1', buyer: 'GoldenGrain Feeds Ltd', region: 'Bono East', crop: 'Maize', tonnes: 6, price: 4200 }],
  alerts: [{ id: 'AL-1', region: 'Ashanti', text: 'Fall armyworm reported in 4 farms around Ejura. Scout maize whorls every 3 days.', at: ago(2) }],
  audit: [{ at: new Date().toISOString(), actor: 'System', action: 'Demo data loaded (fictional farms)' }],
});
