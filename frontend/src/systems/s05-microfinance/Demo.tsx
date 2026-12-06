import React, { useMemo, useState } from 'react';
import { LuUser, LuBriefcase, LuShieldAlert, LuCheck, LuX, LuDownload, LuUpload, LuSend, LuMessageCircle, LuTriangleAlert } from 'react-icons/lu';
import { useDemoState, uid } from '../../core/demoStore';
import { useToast } from '../../core/toast';
import { AiBadge, AuditLog, DemoShell, HumanReview, Kpi, Panel } from '../../components/demo';
import { BarChart, Meter } from '../../components/charts';
import { modelCard, humanise } from '../model';
import { CREDIT_MODEL, PRICE, advise, checkStatement, creditScore, effectiveAnnualRate, features, monthlyInflows, parseCsv, safeLimit, schedule, toCsv, type Statement } from './ai';
import { seedMf, type Application, type MfState } from './seed';

type Ctx = { s: MfState; update: ReturnType<typeof useDemoState<MfState>>['update']; notify: ReturnType<typeof useToast>['notify'] };
const g = (x: number) => `GHS ${Math.round(x).toLocaleString()}`;
const pct = (x: number) => `${Math.round(x * 100)}%`;
const assess = (app: Application, st: Statement, policy: MfState['policy']) => {
  const f = features(st);
  const sc = creditScore(f);
  const chk = checkStatement(st, app.name);
  const lim = safeLimit(f, app.weeks, policy.capPct);
  return { f, sc, chk, lim };
};
const lateRisk = (l: MfState['loans'][number]) => {
  const reasons: string[] = [];
  let r = 0.05;
  if (l.late) { r += 0.22 * l.late; reasons.push(`${l.late} late payment${l.late > 1 ? 's' : ''} so far`); }
  if (l.balanceTrend < -0.15) { r += 0.3; reasons.push(`mobile-money balance down ${Math.round(-l.balanceTrend * 100)}% in 4 weeks`); }
  if (l.paid < 4) { r += 0.08; reasons.push('early in the loan'); }
  return { r: Math.min(0.95, r), reasons: reasons.length ? reasons : ['regular payments, stable balance'] };
};

export default function MicrofinanceDemo({ presenter, slide, initialRole }: { presenter?: boolean; slide?: string; initialRole?: string }) {
  const { state: s, update, reset } = useDemoState<MfState>('05', seedMf);
  const { notify } = useToast();
  const [role, setRole] = useState(initialRole ?? 'applicant');
  const ctx: Ctx = { s, update, notify };
  return (
    <DemoShell systemNum="05" title="Microfinance" presenter={presenter} slide={slide} role={role} setRole={setRole}
      onReset={() => { reset(); notify('info', 'Demo reset', 'Applications, statements and loans restored.'); }}
      roles={[
        { id: 'applicant', label: 'Loan applicant', icon: <LuUser /> },
        { id: 'officer', label: 'Credit officer', icon: <LuBriefcase /> },
        { id: 'risk', label: 'Risk manager', icon: <LuShieldAlert /> },
      ]}>
      {role === 'applicant' && <ApplicantView {...ctx} />}
      {role === 'officer' && <OfficerView {...ctx} />}
      {role === 'risk' && <RiskView {...ctx} />}
    </DemoShell>
  );
}

// ------------------------------------------------------------------ Applicant
const ApplicantView = ({ s, update, notify }: Ctx) => {
  const [f, setF] = useState({ name: 'Akua Boateng', ghanaCard: 'GHA-724551093-2', phone: '020 731 8440', business: 'Seamstress', amount: '1200', weeks: '12', purpose: 'Buy a second sewing machine and fabric' });
  const [stmt, setStmt] = useState<string>('ST-AKUA');
  const [uploaded, setUploaded] = useState<Statement | null>(null);
  const [err, setErr] = useState<Record<string, string>>({});
  const [mine, setMine] = useState<string | null>(null);

  const onFile = (file?: File) => {
    if (!file) return;
    if (!/\.csv$/i.test(file.name) || file.size > 1024 * 1024) { notify('error', 'Upload a CSV statement under 1 MB', 'PDF statements use OCR, which is simulated in this demo; use the CSV export.'); return; }
    const r = new FileReader();
    r.onload = () => {
      try { const st = parseCsv(String(r.result), f.name); setUploaded({ ...st, id: 'UPLOAD-' + Date.now() }); setStmt('upload'); notify('success', 'Statement read', `${st.txns.length} transactions over ${st.months} month(s).`); }
      catch (e) { notify('error', 'Could not read the CSV', e instanceof Error ? e.message : ''); }
    };
    r.readAsText(file);
  };
  const downloadSample = () => {
    const st = s.statements.find((x) => x.id === 'ST-AKUA')!;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([toCsv(st)], { type: 'text/csv' }));
    a.download = 'sample_momo_statement_akua_boateng.csv'; a.click();
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (f.name.trim().split(/\s+/).length < 2) er.name = 'Enter first and last name.';
    if (!/^GHA-\d{9}-\d$/.test(f.ghanaCard.trim())) er.ghanaCard = 'Format: GHA-123456789-0';
    if (!/^0\d{2}\s?\d{3}\s?\d{3,4}$/.test(f.phone.trim())) er.phone = 'Use a Ghana number, e.g. 024 123 4567.';
    const amt = Number(f.amount); if (!(amt >= 200 && amt <= 20000)) er.amount = 'Amount must be GHS 200 – 20,000.';
    if (f.purpose.trim().length < 8) er.purpose = 'Describe the purpose.';
    if (stmt === 'upload' && !uploaded) er.stmt = 'Upload a statement or choose a sample.';
    setErr(er); if (Object.keys(er).length) { notify('error', 'Please correct the highlighted fields'); return; }
    const st = stmt === 'upload' ? uploaded! : s.statements.find((x) => x.id === stmt)!;
    const app: Application = { id: uid('LA'), name: f.name.trim(), ghanaCard: f.ghanaCard.trim(), phone: f.phone.trim(), business: f.business, amount: amt, weeks: Number(f.weeks), purpose: f.purpose.trim(), statementId: st.id, status: 'Pending review' };
    update((x) => ({ ...x, statements: stmt === 'upload' ? [...x.statements, st] : x.statements, applications: [...x.applications, app] }), { actor: app.name, action: `Applied for ${g(amt)} over ${app.weeks} weeks (statement ${st.txns.length} transactions)` });
    setMine(app.id);
    notify('success', 'Application submitted', 'Statement checked and scored; a credit officer will decide shortly.');
  };
  const myApps = s.applications.filter((a) => a.id === mine || a.name === f.name.trim());
  const approved = myApps.find((a) => a.status === 'Approved');
  return (
    <div className="demo-grid">
      <Panel title="Apply for a loan">
        <form className="form-grid" onSubmit={submit} noValidate>
          <label className="field"><span>Full name</span><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} aria-invalid={!!err.name} />{err.name && <em className="field-error">{err.name}</em>}</label>
          <label className="field"><span>Ghana Card number</span><input value={f.ghanaCard} onChange={(e) => setF({ ...f, ghanaCard: e.target.value })} aria-invalid={!!err.ghanaCard} />{err.ghanaCard && <em className="field-error">{err.ghanaCard}</em>}</label>
          <label className="field"><span>Phone</span><input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} aria-invalid={!!err.phone} />{err.phone && <em className="field-error">{err.phone}</em>}</label>
          <label className="field"><span>Business</span><input value={f.business} onChange={(e) => setF({ ...f, business: e.target.value })} /></label>
          <label className="field"><span>Amount (GHS)</span><input inputMode="numeric" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} aria-invalid={!!err.amount} />{err.amount && <em className="field-error">{err.amount}</em>}</label>
          <label className="field"><span>Term</span><select value={f.weeks} onChange={(e) => setF({ ...f, weeks: e.target.value })}>{[8, 12, 16, 24].map((w) => <option key={w} value={w}>{w} weeks</option>)}</select></label>
          <label className="field" style={{ gridColumn: '1 / -1' }}><span>Purpose</span><input value={f.purpose} onChange={(e) => setF({ ...f, purpose: e.target.value })} aria-invalid={!!err.purpose} />{err.purpose && <em className="field-error">{err.purpose}</em>}</label>
          <fieldset className="check-grid" style={{ gridColumn: '1 / -1' }}>
            <legend>Mobile-money statement</legend>
            <label className="check"><input type="radio" name="st" checked={stmt === 'ST-AKUA'} onChange={() => setStmt('ST-AKUA')} /> Sample: Akua Boateng, 6 months</label>
            <label className="check"><input type="radio" name="st" checked={stmt === 'ST-ESI'} onChange={() => setStmt('ST-ESI')} /> Sample: Esi Quaye, 2 months</label>
            <label className="check"><input type="radio" name="st" checked={stmt === 'upload'} onChange={() => setStmt('upload')} /> Upload CSV export {uploaded && `(${uploaded.txns.length} rows)`}</label>
            <div className="btn-row">
              <label className="btn btn--ghost btn--sm"><LuUpload aria-hidden="true" /> Choose CSV<input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} /></label>
              <button type="button" className="btn btn--ghost btn--sm" onClick={downloadSample}><LuDownload aria-hidden="true" /> Sample CSV</button>
            </div>
            {err.stmt && <em className="field-error">{err.stmt}</em>}
          </fieldset>
          <button className="btn btn--primary" type="submit"><LuSend aria-hidden="true" /> Submit application</button>
        </form>
      </Panel>
      <Panel title="My applications">
        {myApps.length === 0 ? <div className="empty-inline"><p>No applications yet for {f.name}.</p></div> : (
          <ul className="list-rows">{myApps.map((a) => (
            <li key={a.id} className="list-rows__block"><strong>{a.id} · {g(a.amount)} · {a.weeks} weeks</strong>
              <span className="status-tag" style={{ ['--tone' as string]: a.status === 'Approved' ? '#3fbf7f' : a.status === 'Declined' ? '#ef4f6b' : '#f2a03d' }}>{a.status}</span>
              {a.reason && <p className="muted small">Reason: {a.reason}</p>}
            </li>
          ))}</ul>
        )}
        {approved && <OfferPanel app={approved} />}
      </Panel>
    </div>
  );
};

const OfferPanel = ({ app }: { app: Application }) => {
  const sch = schedule(app.approvedAmount!, app.weeks, app.day!);
  const ear = effectiveAnnualRate(app.approvedAmount!, sch.instalment, app.weeks);
  const [q, setQ] = useState('');
  const [log, setLog] = useState<{ q: string; a: string }[]>([]);
  const ask = (text = q) => {
    if (text.trim().length < 3) return;
    const a = advise(text, { principal: app.approvedAmount!, weeks: app.weeks, instalment: sch.instalment, total: sch.total, day: app.day! }) ?? 'I can explain the total cost, interest rate, repayment day, late payments and early repayment. For anything else, call your credit officer.';
    setLog([...log, { q: text, a }]); setQ('');
  };
  return (
    <div className="offer">
      <h4>Your offer</h4>
      <dl className="mini-facts">
        <div><dt>Amount</dt><dd>{g(app.approvedAmount!)}</dd></div><div><dt>Instalment</dt><dd>{g(sch.instalment)} / {app.day}</dd></div>
        <div><dt>Total repay</dt><dd>{g(sch.total)}</dd></div><div><dt>Effective annual rate</dt><dd>{Math.round(ear * 100)}%</dd></div>
      </dl>
      <details className="why"><summary>Repayment schedule ({app.weeks} payments)</summary><ol>{sch.rows.map((r) => <li key={r.n}>{r.due}: {g(r.amount)}</li>)}</ol></details>
      <div className="demo-panel__head" style={{ marginTop: 10 }}><h3>Ask the loan advisor</h3><AiBadge kind="llm-optional" /></div>
      <div className="chat">{log.map((m, i) => <div key={i}><p className="chat__q">{m.q}</p><p className="chat__a"><LuMessageCircle aria-hidden="true" /> {m.a}</p></div>)}</div>
      <form className="chat__form" onSubmit={(e) => { e.preventDefault(); ask(); }}><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. What if I pay late?" aria-label="Question for the loan advisor" /><button className="btn btn--primary btn--sm" type="submit">Ask</button></form>
      <div className="chip-row">{['How much will I pay in total?', 'What is the interest rate?', 'What if I pay late?', 'Can I repay early?'].map((x) => <button key={x} className="chip" onClick={() => ask(x)}>{x}</button>)}</div>
    </div>
  );
};

// ------------------------------------------------------------------ Officer
const OfficerView = ({ s, update, notify }: Ctx) => {
  const pending = s.applications.filter((a) => a.status === 'Pending review');
  const [sel, setSel] = useState<string | null>(pending[pending.length - 1]?.id ?? null);
  const app = s.applications.find((a) => a.id === sel && a.status === 'Pending review') ?? pending[pending.length - 1];
  const st = app ? s.statements.find((x) => x.id === app.statementId) : undefined;
  const r = useMemo(() => (app && st ? assess(app, st, s.policy) : null), [app, st, s.policy]);
  const [reason, setReason] = useState('');
  const [amount, setAmount] = useState('');
  if (!app || !st || !r) return <div className="demo-grid"><Panel title="Applications" className="span-2"><div className="empty-inline"><LuCheck aria-hidden="true" /><p>No applications waiting. Submit one in the Loan applicant view.</p></div></Panel><Panel title="Activity log" className="span-2"><AuditLog entries={s.audit} /></Panel></div>;
  const decide = (decision: 'approve' | 'adjust' | 'decline') => {
    const amt = decision === 'adjust' ? Number(amount) : app.amount;
    if ((decision === 'decline' || decision === 'adjust') && reason.trim().length < 10) { notify('error', 'A reason is required', 'Explain the decline or adjustment (10+ characters).'); return; }
    if (decision === 'adjust' && !(amt >= 200 && amt < app.amount)) { notify('error', 'Adjusted amount must be below the requested amount'); return; }
    update((x) => ({ ...x, applications: x.applications.map((a) => (a.id === app.id ? { ...a, status: decision === 'decline' ? 'Declined' : 'Approved', approvedAmount: decision === 'decline' ? undefined : amt, reason: reason.trim() || undefined, decidedBy: 'Officer K. Addo', day: r.lim.day } : a)),
      // An approved loan is disbursed into the portfolio straight away.
      loans: decision === 'decline' ? x.loans : [...x.loans, { id: `LN-${306 + x.loans.length - 5}`, borrower: `${app.name} · ${app.business.toLowerCase()}`, principal: amt, instalment: schedule(amt, app.weeks, r.lim.day).instalment, paid: 0, late: 0, weeksLeft: app.weeks, balanceTrend: 0 }] }),
      { actor: 'Officer K. Addo', action: `${decision === 'decline' ? 'Declined' : decision === 'adjust' ? `Approved adjusted ${g(amt)}` : `Approved ${g(amt)}`} for ${app.name} (AI score ${r.sc.score}${r.chk.passed ? '' : ', statement checks failed'})${reason ? ` — ${reason.trim()}` : ''}` });
    notify('success', decision === 'decline' ? 'Application declined' : 'Loan approved', decision === 'decline' ? 'The applicant has been told the reason.' : `Disbursement instruction sent to mobile money (simulated).`);
    setReason(''); setAmount('');
  };
  const overLimit = app.amount > r.lim.maxPrincipal;
  const months = monthlyInflows(st);
  return (
    <div className="demo-grid">
      <Panel title="Applications awaiting decision" className="span-2">
        <div className="chip-row">{pending.map((a) => <button key={a.id} className={`chip${a.id === app.id ? ' is-active' : ''}`} onClick={() => setSel(a.id)}>{a.name} · {g(a.amount)}</button>)}</div>
      </Panel>
      <Panel title={`Scorecard · ${app.name}`} actions={<AiBadge kind="trained" />}>
        <div className="result__head" style={{ ['--tone' as string]: r.sc.score >= s.policy.minScore ? '#3fbf7f' : '#ef4f6b' }}>
          <span>Credit score (policy minimum {s.policy.minScore})</span><strong>{r.sc.score}</strong><span>P(repays on time) {pct(r.sc.p)}</span>
        </div>
        <ul className="contrib">{r.sc.parts.map((c) => <li key={c.feature}>{humanise(c.feature)} = {Number(c.value.toFixed(2))} {Math.abs(c.effect) < 0.005 ? 'has no effect on' : c.effect > 0 ? 'raises' : 'lowers'} the score</li>)}</ul>
        <dl className="mini-facts mini-facts--stack">
          <div><dt>Average monthly inflow</dt><dd>{g(r.f.avgMonthlyInflow)} (volatility {r.f.volatility.toFixed(2)}) over {r.f.months} months</dd></div>
          <div><dt>Business & purpose</dt><dd>{app.business} · {app.purpose}</dd></div>
        </dl>
        <p className="model-card">{modelCard(CREDIT_MODEL)}</p>
      </Panel>
      <Panel title="Statement checks" actions={<AiBadge kind="rules" />}>
        <ul className="concepts concepts--block">{r.chk.checks.map((c) => <li key={c.name} className={c.pass ? 'ok' : 'bad'}>{c.pass ? <LuCheck aria-hidden="true" /> : <LuX aria-hidden="true" />} <b>{c.name}</b><br /><small>{c.detail}</small></li>)}</ul>
        {!r.chk.passed && <p className="alert alert--danger"><LuTriangleAlert aria-hidden="true" /> Enhanced review: request the original statement from the provider before lending.</p>}
        <BarChart label="Monthly mobile-money inflow" height={150} data={months.map((v, i) => ({ label: `M${i + 1}`, value: Math.round(v), color: i === months.length - 1 && !r.chk.checks[3].pass ? '#ef4f6b' : '#2fb8a6' }))} />
      </Panel>
      <Panel title="Safe limit and decision" className="span-2" actions={<AiBadge kind="rules" />}>
        <p>Weekly net inflow ≈ <b>{g(r.f.weeklyNet)}</b>; instalment cap {pct(s.policy.capPct)} = <b>{g(r.lim.maxInstalment)}</b>/week → maximum safe amount over {app.weeks} weeks at {PRICE.monthlyFlat * 100}%/month flat: <b>{g(r.lim.maxPrincipal)}</b>. Repayment day: <b>{r.lim.day}</b> ({pct(r.lim.dayShare)} of inflows).</p>
        <Meter value={Math.min(1, app.amount / Math.max(1, r.lim.maxPrincipal))} label="Requested vs safe limit" tone={overLimit ? '#ef4f6b' : '#3fbf7f'} />
        <p className="muted small">Requested {g(app.amount)} is {overLimit ? 'above' : 'within'} the safe limit.</p>
        <div className="form-row">
          <label className="field"><span>Adjusted amount (GHS)</span><input inputMode="numeric" value={amount} placeholder={String(r.lim.maxPrincipal)} onChange={(e) => setAmount(e.target.value)} /></label>
          <label className="field" style={{ gridColumn: 'span 2' }}><span>Reason (required to decline or adjust)</span><input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Amount reduced to fit weekly cash flow" /></label>
        </div>
        <div className="btn-row">
          <button className="btn btn--primary" onClick={() => decide('approve')} disabled={!r.chk.passed || overLimit} title={!r.chk.passed ? 'Statement checks failed' : overLimit ? 'Above safe limit' : undefined}><LuCheck aria-hidden="true" /> Approve {g(app.amount)}</button>
          <button className="btn btn--ghost" onClick={() => decide('adjust')}>Approve adjusted amount</button>
          <button className="btn btn--danger" onClick={() => decide('decline')}><LuX aria-hidden="true" /> Decline</button>
        </div>
        <HumanReview>The AI recommends; the credit officer decides. Declines and adjustments are logged with the officer’s reason and the model inputs.</HumanReview>
      </Panel>
    </div>
  );
};

// ------------------------------------------------------------------ Risk manager
const RiskView = ({ s, update, notify }: Ctx) => {
  const rows = s.loans.map((l) => ({ l, ...lateRisk(l) })).sort((a, b) => b.r - a.r);
  const [pol, setPol] = useState({ minScore: String(s.policy.minScore), capPct: String(Math.round(s.policy.capPct * 100)) });
  const onTime = s.loans.reduce((t, l) => t + l.paid, 0) / Math.max(1, s.loans.reduce((t, l) => t + l.paid + l.late, 0));
  const remind = (id: string) => {
    update((x) => ({ ...x, loans: x.loans.map((l) => (l.id === id ? { ...l, reminded: true } : l)) }), { actor: 'Risk Manager P. Owusu', action: `Sent SMS reminder for ${id}` });
    notify('success', 'Reminder sent', 'SMS queued (simulated).');
  };
  const savePolicy = (e: React.FormEvent) => {
    e.preventDefault();
    const ms = Number(pol.minScore), cp = Number(pol.capPct);
    if (!(ms >= 400 && ms <= 800) || !(cp >= 10 && cp <= 50)) { notify('error', 'Out of range', 'Minimum score 400–800, instalment cap 10–50%.'); return; }
    update((x) => ({ ...x, policy: { minScore: ms, capPct: cp / 100 } }), { actor: 'Risk Manager P. Owusu', action: `Set policy: min score ${ms}, instalment cap ${cp}%` });
    notify('success', 'Policy updated', 'New applications use these thresholds.');
  };
  const decided = s.applications.filter((a) => a.status !== 'Pending review');
  return (
    <div className="demo-grid">
      <div className="kpi-row">
        <Kpi label="Active loans" value={s.loans.length} note={g(s.loans.reduce((t, l) => t + l.principal, 0)) + ' principal'} />
        <Kpi label="On-time payments" value={pct(onTime)} tone="#3fbf7f" />
        <Kpi label="Loans at risk (≥ 40%)" value={rows.filter((x) => x.r >= 0.4).length} tone="#ef4f6b" note="before next due date" />
        <Kpi label="Decisions this week" value={decided.length} tone="#4d8df7" note={`${decided.filter((a) => a.status === 'Declined').length} declined, all with reasons`} />
      </div>
      <PortfolioPanel loans={s.loans} risk={rows} />
      <Panel title="Early delinquency watch" className="span-2" actions={<AiBadge kind="rules" />}>
        <div className="table-wrap"><table className="data-table">
          <thead><tr><th>Loan</th><th>Instalment</th><th>Paid / late</th><th>Risk of missing next</th><th>Why</th><th aria-label="Action" /></tr></thead>
          <tbody>{rows.map(({ l, r, reasons }) => (
            <tr key={l.id}><td><strong>{l.id}</strong><br /><small className="muted">{l.borrower}</small></td><td>{g(l.instalment)}</td><td>{l.paid} / {l.late}</td>
              <td><span className="status-tag" style={{ ['--tone' as string]: r >= 0.4 ? '#ef4f6b' : r >= 0.2 ? '#f2a03d' : '#3fbf7f' }}>{pct(r)}</span></td>
              <td className="small">{reasons.join('; ')}</td>
              <td>{l.reminded ? <span className="muted small">Reminder sent</span> : r >= 0.2 && <button className="btn btn--sm btn--ghost" onClick={() => remind(l.id)}>Send reminder</button>}</td></tr>
          ))}</tbody>
        </table></div>
      </Panel>
      <Panel title="Lending policy">
        <form className="form-stack" onSubmit={savePolicy}>
          <label className="field"><span>Minimum credit score</span><input inputMode="numeric" value={pol.minScore} onChange={(e) => setPol({ ...pol, minScore: e.target.value })} /></label>
          <label className="field"><span>Instalment cap (% of weekly net inflow)</span><input inputMode="numeric" value={pol.capPct} onChange={(e) => setPol({ ...pol, capPct: e.target.value })} /></label>
          <button className="btn btn--primary" type="submit">Save policy</button>
        </form>
      </Panel>
      <Panel title="Decision audit"><AuditLog entries={s.audit} /></Panel>
    </div>
  );
};

// ------------------------------------------------------------------ Loan portfolio dashboard
const outstanding = (l: MfState['loans'][number]) => l.instalment * l.weeksLeft;
const PortfolioPanel = ({ loans, risk }: { loans: MfState['loans']; risk: { l: MfState['loans'][number]; r: number }[] }) => {
  const total = loans.reduce((t, l) => t + outstanding(l), 0);
  const disbursed = loans.reduce((t, l) => t + l.principal, 0);
  // Portfolio at risk: outstanding balance of loans with any late instalment, as a share of all outstanding.
  const par = loans.filter((l) => l.late > 0).reduce((t, l) => t + outstanding(l), 0) / Math.max(1, total);
  const expectedLoss = risk.reduce((t, x) => t + x.r * x.l.instalment, 0);
  const bySector = Object.entries(loans.reduce<Record<string, number>>((m, l) => {
    const sector = (l.borrower.split('·')[1] ?? 'other').trim();
    m[sector] = (m[sector] ?? 0) + outstanding(l); return m;
  }, {})).sort((a, b) => b[1] - a[1]);
  const top = bySector[0];
  return (
    <Panel title="Loan portfolio" className="span-2">
      <div className="kpi-row" style={{ marginBottom: 12 }} data-portfolio>
        <Kpi label="Disbursed" value={g(disbursed)} note={`${loans.length} loans`} />
        <Kpi label="Outstanding" value={g(total)} note="instalments still due" />
        <Kpi label="Portfolio at risk" value={pct(par)} tone={par > 0.1 ? '#ef4f6b' : '#3fbf7f'} note="balance of loans with a late payment" />
        <Kpi label="Next-instalment exposure" value={g(expectedLoss)} tone="#f2a03d" note="risk × instalment, summed" />
      </div>
      <div style={{ maxWidth: 620 }}><BarChart label="Outstanding balance by business type" height={170} data={bySector.map(([k, v]) => ({ label: k, value: Math.round(v) }))} /></div>
      {top && total > 0 && <p className="small muted">Largest exposure: {top[0]} ({pct(top[1] / total)} of the outstanding balance). Approved loans join this portfolio as soon as the officer decides.</p>}
    </Panel>
  );
};
