import creditJson from './credit_model.json';
import { predictLogistic, type LinearModel } from '../model';

// System 05 AI modules.

export interface Txn { ref: string; date: string; desc: string; amount: number; balance: number }
export interface Statement { id: string; accountName: string; months: number; txns: Txn[]; utilityOnTime: number; existingWeeklyRepay: number }

// ---------------------------------------------- Statement parsing (CSV: date,description,amount,balance[,ref])
export const parseCsv = (text: string, accountName: string): Statement => {
  const lines = text.trim().split(/\r?\n/).filter(Boolean);
  const head = lines[0].toLowerCase();
  if (!head.includes('date') || !head.includes('amount') || !head.includes('balance')) throw new Error('CSV must have columns: date, description, amount, balance');
  const cols = head.split(',').map((c) => c.trim());
  const idx = (n: string) => cols.indexOf(n);
  const txns = lines.slice(1).map((l, i) => {
    const c = l.split(',');
    const amount = Number(c[idx('amount')]), balance = Number(c[idx('balance')]);
    if (Number.isNaN(amount) || Number.isNaN(balance) || Number.isNaN(Date.parse(c[idx('date')]))) throw new Error(`Row ${i + 2} has an invalid date or number`);
    return { date: c[idx('date')], desc: (c[idx('description')] ?? '').trim(), amount, balance, ref: idx('ref') >= 0 ? c[idx('ref')] : `R${i}` };
  });
  if (txns.length < 10) throw new Error('Statement needs at least 10 transactions');
  const first = Date.parse(txns[0].date), last = Date.parse(txns[txns.length - 1].date);
  const bills = txns.filter((t) => /ecg|water|gwcl|bill|dstv/i.test(t.desc));
  return { id: 'upload', accountName, months: Math.max(1, Math.round((last - first) / (30 * 864e5))), txns, utilityOnTime: bills.length ? 0.8 : 0.5, existingWeeklyRepay: 0 };
};
export const toCsv = (s: Statement) => ['date,description,amount,balance,ref', ...s.txns.map((t) => `${t.date},${t.desc},${t.amount.toFixed(2)},${t.balance.toFixed(2)},${t.ref}`)].join('\n');

// ---------------------------------------------- 2. Statement fraud checks (Rules)
export const checkStatement = (s: Statement, applicantName: string) => {
  const broken = s.txns.slice(1).map((t, i) => ({ t, expected: +(s.txns[i].balance + t.amount).toFixed(2) })).filter((x) => Math.abs(x.expected - x.t.balance) > 0.01);
  const refs = new Map<string, number>(); s.txns.forEach((t) => refs.set(t.ref, (refs.get(t.ref) ?? 0) + 1));
  const dups = [...refs.entries()].filter(([, n]) => n > 1).map(([r]) => r);
  const norm = (x: string) => x.toLowerCase().replace(/[^a-z ]/g, '').split(' ').filter(Boolean).sort().join(' ');
  const nameOk = norm(s.accountName) === norm(applicantName) || norm(applicantName).split(' ').every((w) => norm(s.accountName).includes(w));
  // inflow in the final 30 days vs the average of earlier 30-day windows
  const end = Date.parse(s.txns[s.txns.length - 1].date), start = Date.parse(s.txns[0].date);
  const windows = Math.max(1, Math.floor((end - start) / (30 * 864e5)));
  const inflowIn = (from: number, to: number) => s.txns.filter((t) => t.amount > 0 && Date.parse(t.date) > from && Date.parse(t.date) <= to).reduce((a, t) => a + t.amount, 0);
  const last30 = inflowIn(end - 30 * 864e5, end);
  const avgPrior = windows > 1 ? inflowIn(start - 1, end - 30 * 864e5) / (windows - 1 + ((end - start) / (30 * 864e5) - windows)) : last30;
  const spike = windows > 1 && last30 > avgPrior * 2.2;
  const checks = [
    { name: 'Running balances are consistent', pass: broken.length === 0, detail: broken.length ? `${broken.length} row(s) where balance ≠ previous + amount (first: ${broken[0].t.date}, expected ${broken[0].expected.toFixed(2)}, shown ${broken[0].t.balance.toFixed(2)})` : `${s.txns.length} rows checked` },
    { name: 'No duplicate transaction references', pass: dups.length === 0, detail: dups.length ? `Duplicates: ${dups.slice(0, 3).join(', ')}` : 'All references unique' },
    { name: 'Account name matches applicant', pass: nameOk, detail: nameOk ? `“${s.accountName}”` : `Statement name “${s.accountName}” ≠ “${applicantName}”` },
    { name: 'No unusual final-month inflow spike', pass: !spike, detail: spike ? `Last 30 days inflow ${last30.toFixed(0)} vs usual ${avgPrior.toFixed(0)} per 30 days` : 'Inflows follow the usual pattern' },
  ];
  return { checks, passed: checks.every((c) => c.pass) };
};

// ---------------------------------------------- Cash-flow features
export const monthlyInflows = (s: Statement) => {
  const m = new Map<string, number>();
  s.txns.filter((t) => t.amount > 0).forEach((t) => { const k = t.date.slice(0, 7); m.set(k, (m.get(k) ?? 0) + t.amount); });
  return [...m.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, v]) => v);
};
export const features = (s: Statement) => {
  const mi = monthlyInflows(s);
  const avg = mi.reduce((a, b) => a + b, 0) / Math.max(1, mi.length);
  const sd = Math.sqrt(mi.reduce((a, b) => a + (b - avg) ** 2, 0) / Math.max(1, mi.length - 1));
  const weeks = Math.max(1, (Date.parse(s.txns[s.txns.length - 1].date) - Date.parse(s.txns[0].date)) / (7 * 864e5));
  const net = s.txns.reduce((a, t) => a + t.amount, 0);
  const inflowTotal = s.txns.filter((t) => t.amount > 0).reduce((a, t) => a + t.amount, 0);
  const outflowTotal = -s.txns.filter((t) => t.amount < 0).reduce((a, t) => a + t.amount, 0);
  const weeklyNet = (inflowTotal - outflowTotal * 0.78) / weeks; // household spending assumed partly discretionary
  const byDay = [0, 0, 0, 0, 0, 0, 0];
  s.txns.filter((t) => t.amount > 0).forEach((t) => { byDay[new Date(t.date + 'T12:00:00').getDay()] += t.amount; });
  return {
    avgMonthlyInflow: avg, volatility: avg ? sd / avg : 1, months: s.months, utilityOnTime: s.utilityOnTime,
    debtRatio: Math.min(0.9, (s.existingWeeklyRepay * 4.33) / Math.max(1, avg)), weeklyNet: Math.max(0, weeklyNet), byDay, net,
  };
};

// ---------------------------------------------- 1. Credit scorer (Trained model)
export const CREDIT_MODEL = creditJson as LinearModel;
export const creditScore = (f: ReturnType<typeof features>) => {
  const r = predictLogistic(CREDIT_MODEL, {
    log_monthly_inflow_k: Math.log(Math.max(100, f.avgMonthlyInflow) / 1000), inflow_volatility: Math.min(1, f.volatility),
    months_history: f.months, utility_on_time: f.utilityOnTime, debt_ratio: f.debtRatio,
  });
  return { p: r.p, score: Math.round(300 + 550 * r.p), parts: r.parts };
};

// ---------------------------------------------- 3. Safe limit & schedule (Rules)
export const PRICE = { monthlyFlat: 0.04, fee: 0.02 }; // 4% flat per month, 2% processing fee (illustrative)
export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const totalFactor = (weeks: number) => 1 + PRICE.monthlyFlat * (weeks / 4.33);
export const safeLimit = (f: ReturnType<typeof features>, weeks: number, capPct: number) => {
  const maxInstalment = f.weeklyNet * capPct;
  const maxPrincipal = Math.floor((maxInstalment * weeks) / totalFactor(weeks) / 50) * 50;
  const best = f.byDay.indexOf(Math.max(...f.byDay));
  return { maxInstalment, maxPrincipal: Math.max(0, maxPrincipal), day: DAYS[best], dayShare: f.byDay[best] / Math.max(1, f.byDay.reduce((a, b) => a + b, 0)) };
};
export const schedule = (principal: number, weeks: number, dayName: string) => {
  const total = principal * totalFactor(weeks);
  const inst = Math.ceil((total / weeks) * 100) / 100;
  const start = new Date(); const target = DAYS.indexOf(dayName);
  start.setDate(start.getDate() + ((target - start.getDay() + 7) % 7 || 7));
  return { total: inst * weeks, instalment: inst, fee: principal * PRICE.fee, rows: Array.from({ length: weeks }, (_, i) => { const d = new Date(start); d.setDate(d.getDate() + 7 * i); return { n: i + 1, due: d.toISOString().slice(0, 10), amount: inst }; }) };
};
/** Effective annual rate from actual cash flows (net disbursement after fee, weekly instalments). */
export const effectiveAnnualRate = (principal: number, instalment: number, weeks: number) => {
  const net = principal * (1 - PRICE.fee);
  let lo = 0, hi = 1;
  for (let k = 0; k < 80; k++) {
    const r = (lo + hi) / 2;
    const pv = Array.from({ length: weeks }, (_, i) => instalment / (1 + r) ** (i + 1)).reduce((a, b) => a + b, 0);
    if (pv > net) lo = r; else hi = r;
  }
  return (1 + (lo + hi) / 2) ** 52 - 1;
};

// ---------------------------------------------- 4. Loan advisor (Rules, LLM optional)
export const advise = (q: string, o: { principal: number; weeks: number; instalment: number; total: number; day: string }) => {
  const t = q.toLowerCase();
  const ear = effectiveAnnualRate(o.principal, o.instalment, o.weeks);
  const g = (x: number) => `GHS ${x.toLocaleString(undefined, { maximumFractionDigits: 2, minimumFractionDigits: 2 })}`;
  if (/late|miss|penalt/.test(t)) return `If a payment is late, a fee of 1% of the missed instalment (${g(o.instalment * 0.01)}) is added after 3 days, and we send you an SMS reminder. Missing two payments in a row means a credit officer will call you to agree a plan before any further action.`;
  if (/early|pay off|settle/.test(t)) return `You can repay early at any time. You only pay interest for the weeks you used the money, so settling halfway through would save about ${g((o.total - o.principal) / 2)} of the ${g(o.total - o.principal)} interest.`;
  if (/interest|rate|apr|percent/.test(t)) return `The price is ${PRICE.monthlyFlat * 100}% of the amount per month (flat) plus a ${PRICE.fee * 100}% processing fee. Counting the fee and weekly repayments, the effective annual rate is about ${(ear * 100).toFixed(0)}%. That is the number to compare with other lenders.`;
  if (/total|cost|how much|pay back|repay/.test(t)) return `You receive ${g(o.principal * (1 - PRICE.fee))} after the ${g(o.principal * PRICE.fee)} fee and repay ${o.weeks} instalments of ${g(o.instalment)} every ${o.day}, ${g(o.total)} in total. The cost of the loan is ${g(o.total - o.principal + o.principal * PRICE.fee)}.`;
  if (/day|when|friday|date/.test(t)) return `Your instalments fall on ${o.day}s because that is when most of your mobile-money income arrives. The first payment is due on the first ${o.day} after the loan is paid out.`;
  return null;
};
