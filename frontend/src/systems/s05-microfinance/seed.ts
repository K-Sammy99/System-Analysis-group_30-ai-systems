import type { AuditEntry } from '../../core/demoStore';
import type { Statement, Txn } from './ai';

// Fictional applicants and generated mobile-money statements.

const gen = (opts: { id: string; name: string; months: number; weeklyBase: number; marketDays: number[]; seed: number; spikeLast?: boolean; breakBalance?: boolean; dupRef?: boolean; utility: number; repay: number }): Statement => {
  let r = opts.seed * 7919;
  const rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
  const start = new Date(); start.setMonth(start.getMonth() - opts.months); start.setDate(start.getDate() - start.getDay() + 1);
  const end = new Date(); end.setDate(end.getDate() - 1);
  const txns: Txn[] = [];
  let bal = 350 + Math.round(rnd() * 200), n = 1;
  const push = (d: Date, desc: string, amount: number) => { bal = +(bal + amount).toFixed(2); txns.push({ ref: `MP${opts.seed}${String(n++).padStart(5, '0')}`, date: d.toISOString().slice(0, 10), desc, amount: +amount.toFixed(2), balance: bal }); };
  for (const d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const day = d.getDay(), dom = d.getDate();
    const lastMonth = opts.spikeLast && (end.getTime() - d.getTime()) < 30 * 864e5;
    if (opts.marketDays.includes(day)) push(new Date(d), 'Merchant payment received', opts.weeklyBase * (0.32 + rnd() * 0.16) * (lastMonth ? 3.2 : 1));
    if (day === 3) push(new Date(d), 'Transfer received', opts.weeklyBase * (0.08 + rnd() * 0.08));
    if (day === 1 && bal > 200) push(new Date(d), 'Supplier payment', -Math.min(bal - 50, opts.weeklyBase * (0.35 + rnd() * 0.1)));
    if (day === 4 && bal > 100) push(new Date(d), 'Household transfer', -Math.min(bal - 30, opts.weeklyBase * (0.15 + rnd() * 0.08)));
    if (dom === 5 && bal > 120) push(new Date(d), 'ECG prepaid bill', -(60 + rnd() * 40));
    if (dom === 2 && bal > 400) push(new Date(d), 'Shop rent', -300);
    if (opts.repay && day === 5 && bal > opts.repay) push(new Date(d), 'Loan repayment', -opts.repay);
  }
  if (opts.breakBalance) { const k = Math.floor(txns.length * 0.8); txns[k] = { ...txns[k], balance: +(txns[k].balance + 1500).toFixed(2) }; }
  if (opts.dupRef) { const k = Math.floor(txns.length * 0.6); txns[k + 1] = { ...txns[k + 1], ref: txns[k].ref }; }
  return { id: opts.id, accountName: opts.name, months: opts.months, txns, utilityOnTime: opts.utility, existingWeeklyRepay: opts.repay };
};

export interface Application {
  id: string; name: string; ghanaCard: string; phone: string; business: string; amount: number; weeks: number; purpose: string;
  statementId: string; status: 'Pending review' | 'Approved' | 'Declined'; approvedAmount?: number; reason?: string; decidedBy?: string; day?: string;
}
export interface Loan { id: string; borrower: string; principal: number; instalment: number; paid: number; late: number; weeksLeft: number; balanceTrend: number; reminded?: boolean }
export interface MfState { statements: Statement[]; applications: Application[]; loans: Loan[]; policy: { minScore: number; capPct: number }; audit: AuditEntry[] }

export const seedMf = (): MfState => ({
  statements: [
    gen({ id: 'ST-AKUA', name: 'Akua Boateng', months: 6, weeklyBase: 1050, marketDays: [5, 6], seed: 3, utility: 0.95, repay: 0 }),
    gen({ id: 'ST-KOFI', name: 'Kofi Mensah', months: 6, weeklyBase: 800, marketDays: [2, 6], seed: 5, spikeLast: true, breakBalance: true, utility: 0.7, repay: 0 }),
    gen({ id: 'ST-ESI', name: 'Esi Quaye', months: 2, weeklyBase: 520, marketDays: [3], seed: 9, dupRef: false, utility: 0.55, repay: 90 }),
  ],
  applications: [
    { id: 'LA-501', name: 'Kofi Mensah', ghanaCard: 'GHA-713204581-6', phone: '024 422 0913', business: 'Phone repairs', amount: 5000, weeks: 16, purpose: 'Buy repair tools and spare screens', statementId: 'ST-KOFI', status: 'Pending review' },
  ],
  loans: [
    { id: 'LN-301', borrower: 'Adwoa Sarpong · tomato seller', principal: 2000, instalment: 186, paid: 8, late: 0, weeksLeft: 4, balanceTrend: 0.05 },
    { id: 'LN-302', borrower: 'Yaw Nkrumah · welder', principal: 4000, instalment: 342, paid: 6, late: 2, weeksLeft: 10, balanceTrend: -0.32 },
    { id: 'LN-303', borrower: 'Abena Asare · hairdresser', principal: 1500, instalment: 140, paid: 10, late: 0, weeksLeft: 2, balanceTrend: 0.1 },
    { id: 'LN-304', borrower: 'Kwaku Fosu · tailor', principal: 3000, instalment: 266, paid: 3, late: 1, weeksLeft: 9, balanceTrend: -0.18 },
    { id: 'LN-305', borrower: 'Ama Kyei · chop bar', principal: 6000, instalment: 520, paid: 7, late: 0, weeksLeft: 9, balanceTrend: -0.04 },
  ],
  policy: { minScore: 580, capPct: 0.3 },
  audit: [{ at: new Date().toISOString(), actor: 'System', action: 'Demo data loaded (fictional applicants and statements)' }],
});
