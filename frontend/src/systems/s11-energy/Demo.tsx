import React, { useMemo, useState } from 'react';
import { LuHouse, LuActivity, LuShieldAlert, LuZapOff, LuMapPin, LuWrench, LuCheck, LuTriangleAlert } from 'react-icons/lu';
import { useDemoState, uid } from '../../core/demoStore';
import { useToast } from '../../core/toast';
import { AiBadge, AuditLog, DemoShell, HumanReview, Kpi, Panel } from '../../components/demo';
import { BarChart, Meter as MeterBar } from '../../components/charts';
import { modelCard } from '../model';
import { LOAD_MODEL, THEFT_MODEL, energyBalance, forecastLoad, locateOutage, projectBill, theftRisk } from './ai';
import { seedEnergy, type EnergyState, type Meter } from './seed';

type Ctx = { s: EnergyState; update: ReturnType<typeof useDemoState<EnergyState>>['update']; notify: ReturnType<typeof useToast>['notify'] };
const pct = (x: number) => `${Math.round(x * 100)}%`;
const ghs = (n: number) => `GH₵ ${Math.round(n).toLocaleString()}`;
const hh = (h: number) => `${String(h).padStart(2, '0')}:00`;

export default function EnergyDemo({ presenter, slide, initialRole }: { presenter?: boolean; slide?: string; initialRole?: string }) {
  const { state: s, update, reset } = useDemoState<EnergyState>('11', seedEnergy);
  const { notify } = useToast();
  const [role, setRole] = useState(initialRole ?? 'consumer');
  const ctx: Ctx = { s, update, notify };
  return (
    <DemoShell systemNum="11" title="Smart Energy Grid" presenter={presenter} slide={slide} role={role} setRole={setRole}
      onReset={() => { reset(); notify('info', 'Demo reset', 'Meters, reports and inspections restored.'); }}
      roles={[
        { id: 'consumer', label: 'Household consumer', icon: <LuHouse /> },
        { id: 'engineer', label: 'Grid engineer', icon: <LuActivity /> },
        { id: 'admin', label: 'Utility admin', icon: <LuShieldAlert /> },
      ]}>
      {role === 'consumer' && <ConsumerView {...ctx} />}
      {role === 'engineer' && <EngineerView {...ctx} />}
      {role === 'admin' && <AdminView {...ctx} />}
    </DemoShell>
  );
}

// ------------------------------------------------------------------ Consumer
const ConsumerView = ({ s, update, notify }: Ctx) => {
  const me = s.meters.find((m) => m.no === s.myMeter)!;
  const p = projectBill(s.daily, s.daysInMonth, s.budget);
  const [budget, setBudget] = useState(String(s.budget));
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const b = Number(budget);
    if (!(b >= 50 && b <= 5000)) { notify('error', 'Budget must be GH₵ 50–5,000'); return; }
    update((x) => ({ ...x, budget: b }), { actor: me.customer, action: `Set monthly budget to ${ghs(b)}` });
    notify('success', 'Budget saved', 'You will get an SMS if the forecast goes over it.');
  };
  const reported = s.reports.includes(me.no);
  const report = () => {
    if (reported) { notify('info', 'Already reported', 'Engineers have your report.'); return; }
    update((x) => ({ ...x, reports: [...x.reports, me.no] }), { actor: me.customer, action: `Reported outage at meter ${me.no}` });
    notify('success', 'Outage reported', 'Your report is linked to transformer ' + me.transformer + '.');
  };
  const nb = s.meters.filter((m) => m.transformer === me.transformer && m.no !== me.no);
  const median = [...nb.map((m) => m.monthKwh)].sort((a, b) => a - b)[Math.floor(nb.length / 2)];
  return (
    <div className="demo-grid">
      <div className="kpi-row">
        <Kpi label={`Used so far (day ${s.daily.length})`} value={`${Math.round(p.soFar)} kWh`} />
        <Kpi label="Projected this month" value={`${Math.round(p.kwh)} kWh`} note={`${p.rate.toFixed(1)} kWh/day recently`} />
        <Kpi label="Projected bill" value={ghs(p.bill.cost)} tone={p.over > 0 ? '#ef4f6b' : '#3fbf7f'} note={`budget ${ghs(s.budget)}`} />
        <Kpi label="Similar homes (median)" value={`${median} kWh`} note={`on transformer ${me.transformer}`} />
      </div>
      <Panel title={`Daily usage · meter ${me.no} · ${me.customer}`} className="span-2">
        <BarChart label="Daily usage this month (kWh)" height={180} data={s.daily.map((v, i) => ({ label: String(i + 1), value: v, color: v > 13 ? '#f2a03d' : '#8a9bb0' }))} />
      </Panel>
      <Panel title="Bill forecast" actions={<AiBadge kind="rules" />}>
        {p.over > 0
          ? <p className="alert alert--warn"><LuTriangleAlert aria-hidden="true" /> Forecast {ghs(p.bill.cost)} is {ghs(p.over)} over your budget.{p.safeDaily !== null && ` Keep to about ${p.safeDaily.toFixed(0)} kWh a day to stay within it.`}</p>
          : <p className="alert alert--ok"><LuCheck aria-hidden="true" /> On track: forecast {ghs(p.bill.cost)} within your {ghs(s.budget)} budget.</p>}
        <ul className="list-rows" style={{ marginTop: 10 }}>{p.bill.lines.map((l) => <li key={l.band}><strong>{l.band}</strong><span>{Math.round(l.kwh)} kWh · {ghs(l.cost)}</span></li>)}<li><strong>Service charge</strong><span>{ghs(10.7)}</span></li></ul>
        {p.crossDay && <p className="muted small">At your recent rate you enter the top band on day {p.crossDay}.</p>}
        <p className="model-card">Illustrative stepped tariff for the demo, not a published utility tariff.</p>
      </Panel>
      <Panel title="Budget & outages">
        <form className="form-stack" onSubmit={save}>
          <label className="field"><span>Monthly budget (GH₵)</span><input inputMode="numeric" value={budget} onChange={(e) => setBudget(e.target.value)} /></label>
          <button className="btn btn--ghost" type="submit">Save budget</button>
        </form>
        <button className="btn btn--danger" style={{ marginTop: 14 }} onClick={report}><LuZapOff aria-hidden="true" /> {reported ? 'Outage reported' : 'Report power outage'}</button>
        <p className="muted small">Reports are placed on the network automatically from your meter number.</p>
      </Panel>
    </div>
  );
};

// ------------------------------------------------------------------ Engineer
const EngineerView = ({ s, update, notify }: Ctx) => {
  const cap = s.topo.capacity.F1;
  const [weekend, setWeekend] = useState(s.tomorrowWeekend);
  const f = useMemo(() => forecastLoad(s.todayLoad, s.tempsTomorrow, weekend, false, cap), [s.todayLoad, s.tempsTomorrow, weekend, cap]);
  const peak = f.reduce((a, b) => (b.mw > a.mw ? b : a));
  const hot = f.filter((x) => x.util >= 0.9);
  const loc = s.reports.length ? locateOutage(s.reports, s.topo) : null;
  const storm = () => {
    const t3 = s.topo.transformers.find((t) => t.id === 'T3')!.customers;
    const add = t3.filter((_, i) => i !== 3);
    update((x) => ({ ...x, reports: [...new Set([...x.reports, ...add])] }), { actor: 'Customers (simulated)', action: `${add.length} outage reports from transformer T3 area` });
    notify('info', `${add.length} outage reports received`);
  };
  const [crew, setCrew] = useState('Crew B – Madina');
  const dispatch = () => {
    if (!loc) return;
    const id = uid('OT');
    update((x) => ({ ...x, tickets: [...x.tickets, { id, device: loc.device, kind: loc.kind, reports: [...x.reports], status: 'Crew dispatched', crew, at: new Date().toISOString() }] }),
      { actor: 'Engineer Kwabena', action: `Dispatched ${crew} to ${loc.name} (${pct(loc.confidence)} of customers reporting)` });
    notify('success', 'Crew dispatched', `${crew} → ${loc.name}`);
  };
  const restore = (id: string) => {
    const t = s.tickets.find((x) => x.id === id)!;
    update((x) => ({ ...x, tickets: x.tickets.map((y) => (y.id === id ? { ...y, status: 'Restored' } : y)), reports: x.reports.filter((r) => !t.reports.includes(r)) }),
      { actor: t.crew ?? 'Crew', action: `Restored supply at ${t.device}; ${t.reports.length} customers notified by SMS` });
    notify('success', 'Supply restored', `${t.reports.length} customers notified (simulated SMS).`);
  };
  const openTicket = s.tickets.find((t) => t.status === 'Crew dispatched');
  return (
    <div className="demo-grid">
      <Panel title={`Tomorrow’s load · Madina feeder (capacity ${cap} MW)`} className="span-2" actions={<AiBadge kind="trained" />}>
        <label className="check" style={{ marginBottom: 8 }}><input type="checkbox" checked={weekend} onChange={(e) => setWeekend(e.target.checked)} /> Tomorrow is a weekend</label>
        <BarChart label="Forecast load by hour (MW)" height={200} data={f.map((x) => ({ label: String(x.hour), value: +x.mw.toFixed(1), color: x.util >= 0.9 ? '#ef4f6b' : x.util >= 0.8 ? '#f2a03d' : '#4d8df7' }))} />
        {hot.length
          ? <p className="alert alert--warn"><LuTriangleAlert aria-hidden="true" /> {hot.length} hour(s) above 90% of capacity, peak {peak.mw.toFixed(1)} MW at {hh(peak.hour)} ({pct(peak.util)}). Consider switching T4 to the Adenta feeder from 18:00 to 22:00.</p>
          : <p className="alert alert--ok"><LuCheck aria-hidden="true" /> Peak {peak.mw.toFixed(1)} MW at {hh(peak.hour)} ({pct(peak.util)}): within limits.</p>}
        <p className="model-card">{modelCard(LOAD_MODEL)} · 80% range at peak {peak.low.toFixed(1)}–{peak.high.toFixed(1)} MW</p>
      </Panel>
      <Panel title={`Outage reports (${s.reports.length})`} actions={<AiBadge kind="rules" />}>
        {!s.reports.length ? <div className="empty-inline"><LuCheck aria-hidden="true" /><p>No open reports.</p></div> : (
          <>
            <ul className="tag-list">{s.reports.map((r) => <li key={r} className="tag">{r}</li>)}</ul>
            {loc && (
              <div className="result__head" style={{ ['--tone' as string]: '#f2a03d', marginTop: 10 }}>
                <span>Most likely fault ({loc.kind.toLowerCase()})</span><strong>{loc.device}</strong><span>{loc.why}</span>
              </div>
            )}
            {loc && !openTicket && (
              <div className="btn-row">
                <label className="field field--inline"><span>Crew</span><select value={crew} onChange={(e) => setCrew(e.target.value)}><option>Crew A – Adenta</option><option>Crew B – Madina</option><option>Crew C – Standby</option></select></label>
                <button className="btn btn--primary" onClick={dispatch}><LuMapPin aria-hidden="true" /> Dispatch crew</button>
              </div>
            )}
          </>
        )}
        <button className="btn btn--ghost btn--sm" style={{ marginTop: 10 }} onClick={storm}>Simulate storm fault</button>
        <HumanReview>The location is a suggestion; the crew confirms the fault on site before switching.</HumanReview>
      </Panel>
      <Panel title="Outage tickets">
        {!s.tickets.length ? <p className="muted">No tickets yet.</p> : (
          <ul className="list-rows">{s.tickets.slice().reverse().map((t) => (
            <li key={t.id}><strong>{t.device} · {t.kind}</strong><span className="small">{t.reports.length} reports · {t.crew}</span>
              {t.status === 'Crew dispatched' ? <button className="btn btn--sm btn--primary" onClick={() => restore(t.id)}><LuWrench aria-hidden="true" /> Mark restored</button> : <span className="status-tag" style={{ ['--tone' as string]: '#3fbf7f' }}>{t.status}</span>}</li>
          ))}</ul>
        )}
      </Panel>
    </div>
  );
};

// ------------------------------------------------------------------ Admin
const reasons = (m: Meter) => [
  m.usage_vs_own_history < 0.8 && `usage ${pct(m.usage_vs_own_history)} of own history`,
  m.usage_vs_neighbours < 0.75 && `${pct(m.usage_vs_neighbours)} of similar homes`,
  m.zero_reading_days >= 2 && `${m.zero_reading_days} zero-reading days`,
  m.tamper_alerts >= 1 && `${m.tamper_alerts} tamper alert${m.tamper_alerts > 1 ? 's' : ''}`,
  m.night_day_ratio < 0.6 && 'unusually low night use',
].filter(Boolean) as string[];

const AdminView = ({ s, update, notify }: Ctx) => {
  const balance = s.topo.transformers.map((t) => {
    const billed = s.meters.filter((m) => m.transformer === t.id).reduce((a, m) => a + m.monthKwh, 0);
    return { t, billed, supplied: s.supplied[t.id], ...energyBalance(s.supplied[t.id], billed) };
  });
  const ranked = s.meters.map((m) => ({ m, r: theftRisk(m) })).sort((a, b) => b.r.p - a.r.p);
  const suspects = ranked.filter((x) => x.r.p >= THEFT_MODEL.threshold!);
  const [sel, setSel] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<'Confirmed bypass' | 'Faulty meter' | 'No issue'>('Confirmed bypass');
  const [notes, setNotes] = useState('');
  const record = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sel) return;
    if (notes.trim().length < 10) { notify('error', 'Add inspection notes', 'At least 10 characters describing what was found.'); return; }
    update((x) => ({ ...x, meters: x.meters.map((m) => (m.no === sel ? { ...m, inspection: { outcome, notes: notes.trim() } } : m)) }), { actor: 'Inspector Adjoa', action: `Inspection ${sel}: ${outcome} — ${notes.trim()}` });
    notify('success', 'Inspection recorded', `${sel}: ${outcome}`);
    setSel(null); setNotes('');
  };
  const sup = balance.reduce((a, b) => a + b.supplied, 0), bil = balance.reduce((a, b) => a + b.billed, 0);
  return (
    <div className="demo-grid">
      <div className="kpi-row">
        <Kpi label="Supplied (month)" value={`${sup.toLocaleString()} kWh`} />
        <Kpi label="Billed" value={`${bil.toLocaleString()} kWh`} />
        <Kpi label="Total loss" value={pct((sup - bil) / sup)} tone="#ef4f6b" note="≈ 8% technical is normal" />
        <Kpi label="Meters above threshold" value={suspects.length} tone="#f2a03d" note={`p ≥ ${pct(THEFT_MODEL.threshold!)}`} />
      </div>
      <Panel title="Energy balance by transformer">
        <div className="table-wrap"><table className="data-table data-table--compact">
          <thead><tr><th>Transformer</th><th>Supplied</th><th>Billed</th><th>Loss</th></tr></thead>
          <tbody>{balance.map((b) => <tr key={b.t.id}><td>{b.t.id} <small>{b.t.feeder}</small></td><td>{b.supplied.toLocaleString()}</td><td>{b.billed.toLocaleString()}</td>
            <td><span className="status-tag" style={{ ['--tone' as string]: b.status === 'High' ? '#ef4f6b' : b.status === 'Elevated' ? '#f2a03d' : '#3fbf7f' }}>{pct(b.pct)} {b.status}</span></td></tr>)}</tbody>
        </table></div>
      </Panel>
      <Panel title="Theft risk ranking" actions={<AiBadge kind="trained" />}>
        <ul className="list-rows">{ranked.slice(0, 6).map(({ m, r }) => (
          <li key={m.no} className="list-rows__block">
            <strong>{m.no} · {m.transformer} · {pct(r.p)}</strong>
            <MeterBar value={r.p} label={`${m.no} tampering probability`} tone={r.p >= 0.4 ? '#ef4f6b' : r.p >= 0.15 ? '#f2a03d' : '#8a9bb0'} />
            <span className="small">{reasons(m).join(' · ') || 'no strong signals'}</span>
            {m.inspection ? <span className="status-tag" style={{ ['--tone' as string]: m.inspection.outcome === 'Confirmed bypass' ? '#ef4f6b' : '#3fbf7f' }}>{m.inspection.outcome}</span>
              : r.p >= THEFT_MODEL.threshold! && <button className="btn btn--sm btn--ghost" onClick={() => setSel(m.no)}>Record inspection</button>}
          </li>
        ))}</ul>
        <p className="model-card">{modelCard(THEFT_MODEL)}</p>
      </Panel>
      {sel && (
        <Panel title={`Inspection result · ${sel}`} className="span-2">
          <form className="form-grid" onSubmit={record}>
            <label className="field"><span>Outcome</span><select value={outcome} onChange={(e) => setOutcome(e.target.value as typeof outcome)}><option>Confirmed bypass</option><option>Faulty meter</option><option>No issue</option></select></label>
            <label className="field" style={{ gridColumn: 'span 2' }}><span>Notes (what was found)</span><input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Neutral bypass cable found behind meter box; photos attached" /></label>
            <button className="btn btn--primary" type="submit">Save inspection</button>
          </form>
        </Panel>
      )}
      <Panel title="Activity log" className="span-2">
        <HumanReview>A model score only prioritises inspections. Accounts are flagged only after an inspector records a confirmed bypass, and outcomes are fed back to retrain the model.</HumanReview>
        <AuditLog entries={s.audit} />
      </Panel>
    </div>
  );
};
