import React, { useState } from 'react';
import { LuCar, LuClipboardCheck, LuUserSearch, LuCalculator, LuSend, LuCheck, LuX, LuTriangleAlert } from 'react-icons/lu';
import { useDemoState, uid } from '../../core/demoStore';
import { useToast } from '../../core/toast';
import { AiBadge, AuditLog, DemoShell, HumanReview, Kpi, Panel } from '../../components/demo';
import { Meter } from '../../components/charts';
import { modelCard } from '../model';
import { FRAUD_MODEL, MICRO_LIMIT, SAMPLES, carSvg, estimateDamage, fraudReasons, fraudScore, microDecision, priceQuote, type Estimate, type QuoteIn } from './ai';
import { seedIns, type Claim, type InsState } from './seed';

type Ctx = { s: InsState; update: ReturnType<typeof useDemoState<InsState>>['update']; notify: ReturnType<typeof useToast>['notify'] };
const ghs = (n: number) => `GH₵ ${Math.round(n).toLocaleString()}`;
const pct = (x: number) => `${Math.round(x * 100)}%`;
const svgUrl = (svg: string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
const risk = (c: Claim) => fraudScore(c.facts).p;
const STATUS_TONE: Record<string, string> = { 'Paid (auto)': '#3fbf7f', Paid: '#3fbf7f', Approved: '#3fbf7f', 'With adjuster': '#4d8df7', 'With investigator': '#f2a03d', 'Cleared – back to adjuster': '#4d8df7', Declined: '#8a9bb0', 'Fraud confirmed': '#ef4f6b' };

export default function InsuranceDemo({ presenter, slide, initialRole }: { presenter?: boolean; slide?: string; initialRole?: string }) {
  const { state: s, update, reset } = useDemoState<InsState>('14', seedIns);
  const { notify } = useToast();
  const [role, setRole] = useState(initialRole ?? 'holder');
  const ctx: Ctx = { s, update, notify };
  return (
    <DemoShell systemNum="14" title="Insurance Claims" presenter={presenter} slide={slide} role={role} setRole={setRole}
      onReset={() => { reset(); notify('info', 'Demo reset', 'Policies and claims restored.'); }}
      roles={[
        { id: 'holder', label: 'Policyholder', icon: <LuCar /> },
        { id: 'adjuster', label: 'Claims adjuster', icon: <LuClipboardCheck /> },
        { id: 'investigator', label: 'Fraud investigator', icon: <LuUserSearch /> },
      ]}>
      {role === 'holder' && <HolderView {...ctx} />}
      {role === 'adjuster' && <AdjusterView {...ctx} />}
      {role === 'investigator' && <InvestigatorView {...ctx} />}
    </DemoShell>
  );
}

const EstimateTable = ({ e, onCost }: { e: Estimate; onCost?: (i: number, v: number) => void }) => (
  <div className="table-wrap"><table className="data-table data-table--compact">
    <thead><tr><th>Panel</th><th>Damage</th><th>Action</th><th>Cost</th></tr></thead>
    <tbody>{e.lines.filter((l) => l.action !== 'None' || !onCost).map((l, i) => (
      <tr key={l.panel}><td>{l.panel}</td><td>{pct(l.share)}</td><td>{l.action}</td>
        <td>{onCost && l.action !== 'None' ? <input className="inline-input" style={{ width: 90 }} inputMode="numeric" aria-label={`Cost for ${l.panel}`} value={l.cost} onChange={(ev) => onCost(e.lines.indexOf(l), Number(ev.target.value.replace(/\D/g, '')) || 0)} /> : ghs(l.cost)}</td></tr>
    ))}<tr><td colSpan={3}><b>Total</b></td><td><b>{ghs(e.lines.reduce((t, l) => t + l.cost, 0))}</b></td></tr></tbody>
  </table></div>
);

// ------------------------------------------------------------------ Policyholder
const HolderView = ({ s, update, notify }: Ctx) => {
  const [q, setQ] = useState({ value: '120000', age: '34', yearsLicensed: '10', claimFree: '3', use: 'Private' as QuoteIn['use'], region: 'Greater Accra' as QuoteIn['region'], tracker: true });
  const [quote, setQuote] = useState<ReturnType<typeof priceQuote> | null>(null);
  const getQuote = (e: React.FormEvent) => {
    e.preventDefault();
    const v = Number(q.value), a = Number(q.age), yl = Number(q.yearsLicensed), cf = Number(q.claimFree);
    if (!(v >= 5000 && v <= 2000000)) { notify('error', 'Vehicle value must be GH₵ 5,000–2,000,000'); return; }
    if (!(a >= 18 && a <= 90) || !(yl >= 0 && yl <= a - 17) || !(cf >= 0 && cf <= yl)) { notify('error', 'Check driver details', 'Age 18–90; years licensed and claim-free years must be consistent.'); return; }
    setQuote(priceQuote({ value: v, age: a, yearsLicensed: yl, claimFree: cf, use: q.use, region: q.region, tracker: q.tracker }));
  };
  const pol = s.policies[0];
  const [photo, setPhoto] = useState<keyof typeof SAMPLES | 'upload'>('scratch');
  const [upload, setUpload] = useState<string | null>(null);
  const [desc, setDesc] = useState('Scraped the rear door against a gate while parking at home');
  const [police, setPolice] = useState(false);
  const [injury, setInjury] = useState(false);
  const [night, setNight] = useState(false);
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState<{ claim: Claim; checks: ReturnType<typeof microDecision>['checks'] } | null>(null);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (desc.trim().length < 10) { notify('error', 'Describe what happened', 'At least 10 characters.'); return; }
    if (photo === 'upload' && !upload) { notify('error', 'Add a photo of the damage'); return; }
    setBusy(true);
    try {
      const estimate = photo === 'upload' ? null : await estimateDamage(carSvg(SAMPLES[photo].damage));
      const amount = estimate?.total ?? 0;
      const facts = { days_since_policy_start: pol.startDaysAgo, claim_to_value_ratio: amount / pol.value, prior_claims_2y: s.claims.filter((c) => c.policy === pol.no).length, days_to_report: 0, night_incident: night ? 1 : 0, police_report: police ? 1 : 0 };
      const p = fraudScore(facts).p;
      const d = microDecision({ estimate: amount, fraud: p, policyDays: pol.startDaysAgo, injury, analysed: !!estimate && amount > 0 });
      const claim: Claim = { no: uid('CL'), policy: pol.no, description: desc.trim(), photo, facts, injury, estimate, amount, garage: 'Ridge Auto Works', witnessPhone: '', claimantPhone: pol.phone,
        status: d.approve ? 'Paid (auto)' : d.route === 'Investigator' ? 'With investigator' : 'With adjuster', at: new Date().toISOString() };
      update((x) => ({ ...x, claims: [...x.claims, claim] }), { actor: `Policyholder ${pol.holder}`, action: `Filed ${claim.no}: estimate ${ghs(amount)}, fraud ${pct(p)} → ${claim.status}${d.approve ? ` · ${ghs(amount)} sent by MoMo (simulated)` : ''}` });
      setLast({ claim, checks: d.checks });
      d.approve ? notify('success', 'Claim approved and paid', `${ghs(amount)} sent to ${pol.phone.slice(0, 4)} ••• ${pol.phone.slice(-4)} (simulated).`)
        : notify('info', `Claim sent to the ${d.route.toLowerCase()}`, 'You will get an SMS when it is decided.');
    } catch { notify('error', 'Photo could not be analysed'); } finally { setBusy(false); }
  };
  const mine = s.claims.filter((c) => c.policy === pol.no).slice().reverse();
  return (
    <div className="demo-grid">
      <Panel title="Get a quote" actions={<AiBadge kind="rules" />}>
        <form className="form-grid" onSubmit={getQuote}>
          <label className="field"><span>Vehicle value (GH₵)</span><input inputMode="numeric" value={q.value} onChange={(e) => setQ({ ...q, value: e.target.value })} /></label>
          <label className="field"><span>Driver age</span><input inputMode="numeric" value={q.age} onChange={(e) => setQ({ ...q, age: e.target.value })} /></label>
          <label className="field"><span>Years licensed</span><input inputMode="numeric" value={q.yearsLicensed} onChange={(e) => setQ({ ...q, yearsLicensed: e.target.value })} /></label>
          <label className="field"><span>Claim-free years</span><input inputMode="numeric" value={q.claimFree} onChange={(e) => setQ({ ...q, claimFree: e.target.value })} /></label>
          <label className="field"><span>Use</span><select value={q.use} onChange={(e) => setQ({ ...q, use: e.target.value as QuoteIn['use'] })}><option>Private</option><option>Ride-hailing</option><option>Commercial</option></select></label>
          <label className="field"><span>Region</span><select value={q.region} onChange={(e) => setQ({ ...q, region: e.target.value as QuoteIn['region'] })}><option>Greater Accra</option><option>Other regions</option></select></label>
          <label className="check"><input type="checkbox" checked={q.tracker} onChange={(e) => setQ({ ...q, tracker: e.target.checked })} /> Tracker fitted</label>
          <button className="btn btn--primary" type="submit"><LuCalculator aria-hidden="true" /> Get quote</button>
        </form>
        {quote && (
          <div className="quote-box" style={{ marginTop: 12 }}>
            <div><span>Base (4.5% of value)</span><b>{ghs(quote.base)}</b></div>
            {quote.factors.map((f) => <div key={f.name}><span>{f.name}</span><b>× {f.factor.toFixed(2)}</b></div>)}
            <div className="quote-box__total"><span>Annual premium</span><b>{ghs(quote.premium)}</b></div>
            <div><span>or monthly</span><b>{ghs(quote.monthly)}</b></div>
          </div>
        )}
        <p className="model-card">Illustrative rating table; gender and religion are never used.</p>
      </Panel>
      <Panel title={`File a claim · ${pol.vehicle} · ${pol.reg}`} actions={<AiBadge kind="rules" />}>
        <form className="form-stack" onSubmit={submit}>
          <label className="field"><span>What happened?</span><input value={desc} onChange={(e) => setDesc(e.target.value)} /></label>
          <div className="btn-row"><label className="check"><input type="checkbox" checked={police} onChange={(e) => setPolice(e.target.checked)} /> Police report</label>
            <label className="check"><input type="checkbox" checked={night} onChange={(e) => setNight(e.target.checked)} /> At night</label>
            <label className="check"><input type="checkbox" checked={injury} onChange={(e) => setInjury(e.target.checked)} /> Someone was injured</label></div>
          <fieldset className="photo-pick"><legend>Guided photo (side view)</legend>
            {(Object.keys(SAMPLES) as (keyof typeof SAMPLES)[]).map((k) => (
              <label key={k} className={photo === k ? 'is-active' : ''}><input type="radio" name="photo" checked={photo === k} onChange={() => setPhoto(k)} /><img src={svgUrl(carSvg(SAMPLES[k].damage))} alt={SAMPLES[k].label} width={120} height={60} /><span>{SAMPLES[k].label}</span></label>
            ))}
            <label className={photo === 'upload' ? 'is-active' : ''}><input type="radio" name="photo" checked={photo === 'upload'} onChange={() => setPhoto('upload')} /><span>{upload ?? 'Upload my own photo'}</span>
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (!f) return; if (!f.type.startsWith('image/')) { notify('error', 'Choose an image file'); return; } setUpload(f.name); setPhoto('upload'); }} /></label>
          </fieldset>
          <button className="btn btn--primary" type="submit" disabled={busy}><LuSend aria-hidden="true" /> {busy ? 'Analysing…' : 'Submit claim'}</button>
        </form>
        {last && (
          <div style={{ marginTop: 12 }}>
            <p className={`alert ${last.claim.status === 'Paid (auto)' ? 'alert--ok' : 'alert--warn'}`}>{last.claim.status === 'Paid (auto)' ? <LuCheck aria-hidden="true" /> : <LuTriangleAlert aria-hidden="true" />} {last.claim.no}: {last.claim.status}{last.claim.status === 'Paid (auto)' ? ` · ${ghs(last.claim.amount)}` : ''}</p>
            {last.claim.estimate ? <EstimateTable e={last.claim.estimate} /> : <p className="muted small">Free-form photos cannot be measured automatically; an adjuster will estimate the damage.</p>}
            <ul className="checks">{last.checks.map((c) => <li key={c.text} className={c.ok ? 'ok' : 'bad'}>{c.ok ? <LuCheck aria-hidden="true" /> : <LuX aria-hidden="true" />} {c.text}</li>)}</ul>
          </div>
        )}
      </Panel>
      <Panel title="My claims" className="span-2">
        {mine.length === 0 ? <p className="muted">No claims yet.</p> : <ul className="list-rows">{mine.map((c) => <li key={c.no}><strong>{c.no}</strong><span>{c.description.slice(0, 50)} · {ghs(c.amount)}</span><span className="status-tag" style={{ ['--tone' as string]: STATUS_TONE[c.status] }}>{c.status}</span></li>)}</ul>}
      </Panel>
    </div>
  );
};

// ------------------------------------------------------------------ Adjuster
const AdjusterView = ({ s, update, notify }: Ctx) => {
  const queue = s.claims.filter((c) => c.status === 'With adjuster' || c.status === 'Cleared – back to adjuster');
  const [no, setNo] = useState<string | null>(null);
  const c = s.claims.find((x) => x.no === no) ?? queue[0];
  const [edit, setEdit] = useState<Record<string, Estimate>>({});
  const e = c ? edit[c.no] ?? c.estimate ?? { lines: [{ panel: 'Assessor estimate', share: 0, action: 'Repair' as const, cost: 0 }], total: 0 } : null;
  const [reason, setReason] = useState('');
  const decide = (status: 'Paid' | 'Declined' | 'With investigator') => {
    if (!c || !e) return;
    const amount = e.lines.reduce((t, l) => t + l.cost, 0);
    if (status === 'Paid' && amount <= 0) { notify('error', 'Enter the repair cost first'); return; }
    if (status !== 'Paid' && reason.trim().length < 10) { notify('error', 'A reason is required', 'At least 10 characters; it is shared with the customer or investigator.'); return; }
    update((x) => ({ ...x, claims: x.claims.map((y) => (y.no === c.no ? { ...y, status, amount: status === 'Paid' ? amount : y.amount, estimate: e, reason: reason.trim() || undefined } : y)) }),
      { actor: 'Adjuster Nana Agyei', action: `${c.no} ${status === 'Paid' ? `approved ${ghs(amount)} and paid by MoMo (simulated)` : status === 'Declined' ? `declined: ${reason.trim()}` : `referred to investigator: ${reason.trim()}`}` });
    notify('success', status === 'Paid' ? 'Claim approved and paid' : status === 'Declined' ? 'Claim declined' : 'Referred to investigator');
    setReason(''); setNo(null);
  };
  if (!c || !e) return <div className="demo-grid"><Panel title="Adjuster queue" className="span-2"><div className="empty-inline"><LuCheck aria-hidden="true" /><p>No claims waiting.</p></div></Panel><Panel title="Activity log" className="span-2"><AuditLog entries={s.audit} /></Panel></div>;
  const p = risk(c);
  const pol = s.policies.find((x) => x.no === c.policy)!;
  return (
    <div className="demo-grid">
      <Panel title={`Queue (${queue.length})`}>
        <ul className="list-rows">{queue.map((x) => <li key={x.no}><strong>{x.no}</strong><span>{ghs(x.amount || x.estimate?.total || 0)} · risk {pct(risk(x))}</span><button className="btn btn--sm btn--ghost" onClick={() => setNo(x.no)}>Open</button></li>)}</ul>
      </Panel>
      <Panel title={`${c.no} · ${pol.holder} · ${pol.vehicle}`} actions={<AiBadge kind="trained" />}>
        <p>{c.description}</p>
        <strong>Fraud risk {pct(p)}</strong><Meter value={p} label="Fraud probability" tone={p >= 0.3 ? '#ef4f6b' : p >= 0.15 ? '#f2a03d' : '#3fbf7f'} />
        <p className="small muted">{fraudReasons(c.facts).join(' · ') || 'no risk signals'}</p>
        <p className="model-card">{modelCard(FRAUD_MODEL)}</p>
      </Panel>
      <Panel title="Estimate (edit any line)" className="span-2" actions={<AiBadge kind="rules" />}>
        {c.photo && SAMPLES[c.photo] && <img src={svgUrl(carSvg(SAMPLES[c.photo].damage))} alt="Claim photo" width={240} height={120} />}
        <EstimateTable e={e} onCost={(i, v) => setEdit((m) => ({ ...m, [c.no]: { ...e, lines: e.lines.map((l, j) => (j === i ? { ...l, cost: v } : l)) } }))} />
        <label className="field" style={{ marginTop: 10 }}><span>Reason (required to decline or refer)</span><input value={reason} onChange={(ev) => setReason(ev.target.value)} /></label>
        <div className="btn-row" style={{ marginTop: 8 }}>
          <button className="btn btn--primary" onClick={() => decide('Paid')}><LuCheck aria-hidden="true" /> Approve & pay {ghs(e.lines.reduce((t, l) => t + l.cost, 0))}</button>
          <button className="btn btn--ghost" onClick={() => decide('With investigator')}>Refer to investigator</button>
          <button className="btn btn--danger" onClick={() => decide('Declined')}><LuX aria-hidden="true" /> Decline</button>
        </div>
        <HumanReview>Claims above GH₵ {MICRO_LIMIT.toLocaleString()} and all declines are decided by an adjuster, with the reason shared with the customer.</HumanReview>
      </Panel>
    </div>
  );
};

// ------------------------------------------------------------------ Investigator
const InvestigatorView = ({ s, update, notify }: Ctx) => {
  const cases = s.claims.filter((c) => c.status === 'With investigator').sort((a, b) => risk(b) - risk(a));
  const links = (c: Claim) => s.claims.filter((o) => o.no !== c.no).flatMap((o) => [
    c.garage && o.garage === c.garage ? { o, via: `same garage (${c.garage})` } : null,
    c.witnessPhone && o.witnessPhone === c.witnessPhone ? { o, via: `same witness phone (${c.witnessPhone})` } : null,
    o.claimantPhone === c.claimantPhone && o.policy !== c.policy ? { o, via: 'same claimant phone' } : null,
  ].filter(Boolean) as { o: Claim; via: string }[])
    .reduce((acc, x) => { const hit = acc.find((a) => a.o.no === x.o.no); if (hit) hit.via += ` · ${x.via}`; else acc.push({ ...x }); return acc; }, [] as { o: Claim; via: string }[]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const decide = (c: Claim, status: 'Fraud confirmed' | 'Cleared – back to adjuster') => {
    const n = (notes[c.no] ?? '').trim();
    if (n.length < 10) { notify('error', 'Record your findings', 'At least 10 characters.'); return; }
    update((x) => ({ ...x, claims: x.claims.map((y) => (y.no === c.no ? { ...y, status, reason: n } : y)) }), { actor: 'Investigator Akua Badu', action: `${c.no}: ${status} — ${n}` });
    notify('success', status === 'Fraud confirmed' ? 'Fraud confirmed' : 'Claim cleared', status === 'Fraud confirmed' ? 'Outcome stored for model retraining.' : 'Returned to the adjuster.');
  };
  const confirmed = s.claims.filter((c) => c.status === 'Fraud confirmed');
  return (
    <div className="demo-grid">
      <div className="kpi-row">
        <Kpi label="Open cases" value={cases.length} tone="#f2a03d" />
        <Kpi label="Amount at stake" value={ghs(cases.reduce((t, c) => t + c.amount, 0))} />
        <Kpi label="Confirmed fraud" value={confirmed.length} tone="#ef4f6b" note={ghs(confirmed.reduce((t, c) => t + c.amount, 0)) + ' prevented'} />
        <Kpi label="Model threshold" value={pct(FRAUD_MODEL.threshold!)} note={`test AUC ${FRAUD_MODEL.metrics.auc}`} />
      </div>
      {cases.length === 0 ? <Panel title="Cases" className="span-2"><div className="empty-inline"><LuCheck aria-hidden="true" /><p>No open cases.</p></div></Panel> : cases.map((c) => {
        const p = risk(c); const pol = s.policies.find((x) => x.no === c.policy)!; const l = links(c);
        return (
          <Panel key={c.no} title={`${c.no} · ${pol.holder} · ${ghs(c.amount)}`} actions={<AiBadge kind="trained" />}>
            <strong>Fraud risk {pct(p)}</strong><Meter value={p} label={`${c.no} fraud probability`} tone="#ef4f6b" />
            <p className="small">{c.description}</p>
            <ul className="tag-list">{fraudReasons(c.facts).map((r) => <li key={r} className="tag">{r}</li>)}</ul>
            <h4>Links to other claims ({l.length})</h4>
            <ul className="list-rows">{l.map((x, i) => <li key={i}><strong>{x.o.no}</strong><span className="small">{x.via} · {x.o.status}</span></li>)}</ul>
            <label className="field" style={{ marginTop: 8 }}><span>Findings</span><input value={notes[c.no] ?? ''} onChange={(e) => setNotes({ ...notes, [c.no]: e.target.value })} placeholder="e.g. Garage invoice dated before the incident" /></label>
            <div className="btn-row" style={{ marginTop: 8 }}>
              <button className="btn btn--danger btn--sm" onClick={() => decide(c, 'Fraud confirmed')}>Confirm fraud</button>
              <button className="btn btn--ghost btn--sm" onClick={() => decide(c, 'Cleared – back to adjuster')}>Clear claim</button>
            </div>
          </Panel>
        );
      })}
      <Panel title="Activity log" className="span-2">
        <HumanReview>A high score starts an investigation; it never declines a claim. Investigators record findings, and confirmed outcomes are used to retrain the model.</HumanReview>
        <AuditLog entries={s.audit} />
      </Panel>
    </div>
  );
};
