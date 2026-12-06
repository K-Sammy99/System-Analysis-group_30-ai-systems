import React, { useMemo, useState } from 'react';
import { LuHardHat, LuShieldAlert, LuTruck, LuPlay, LuCheck, LuX, LuTriangleAlert, LuOctagonX } from 'react-icons/lu';
import { useDemoState, uid } from '../../core/demoStore';
import { useToast } from '../../core/toast';
import { AiBadge, AuditLog, DemoShell, HumanReview, Kpi, Panel } from '../../components/demo';
import { BarChart, Meter } from '../../components/charts';
import { modelCard } from '../model';
import { DELAY_MODEL, MATERIAL_MODEL, cementPlan, checkPPE, clashes, delayDrivers, delayRisk, workerSvg, type Element } from './ai';
import { seedCon, type ConState } from './seed';

type Ctx = { s: ConState; update: ReturnType<typeof useDemoState<ConState>>['update']; notify: ReturnType<typeof useToast>['notify'] };
const pct = (x: number) => `${Math.round(x * 100)}%`;
const svgUrl = (svg: string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
const TRADE_TONE: Record<string, string> = { Structure: '#8a9bb0', HVAC: '#4d8df7', Plumbing: '#3fbf7f', Electrical: '#f2a03d' };

export default function ConstructionDemo({ presenter, slide, initialRole }: { presenter?: boolean; slide?: string; initialRole?: string }) {
  const { state: s, update, reset } = useDemoState<ConState>('18', seedCon);
  const { notify } = useToast();
  const [role, setRole] = useState(initialRole ?? 'engineer');
  const ctx: Ctx = { s, update, notify };
  return (
    <DemoShell systemNum="18" title="Construction Safety" presenter={presenter} slide={slide} role={role} setRole={setRole}
      onReset={() => { reset(); notify('info', 'Demo reset', 'Site data restored.'); }}
      roles={[
        { id: 'engineer', label: 'Site engineer', icon: <LuHardHat /> },
        { id: 'safety', label: 'Safety officer', icon: <LuShieldAlert /> },
        { id: 'procurement', label: 'Procurement', icon: <LuTruck /> },
      ]}>
      {role === 'engineer' && <EngineerView {...ctx} />}
      {role === 'safety' && <SafetyView {...ctx} />}
      {role === 'procurement' && <ProcurementView {...ctx} />}
    </DemoShell>
  );
}

// ------------------------------------------------------------------ Engineer
const Section = ({ els, hits }: { els: Element[]; hits: Set<string> }) => {
  const X = (x: number) => 20 + (x + 1) * 52, Z = (z: number) => 200 - z * 48;
  return (
    <svg viewBox="0 0 420 220" className="section-view" role="img" aria-label="Section view of coordinated elements (x against height)">
      <line x1="10" x2="410" y1={Z(0)} y2={Z(0)} className="section-view__ground" />
      {els.map((e) => (
        <g key={e.id}>
          <rect x={X(e.min[0])} y={Z(e.max[2])} width={(e.max[0] - e.min[0]) * 52} height={(e.max[2] - e.min[2]) * 48} fill={TRADE_TONE[e.trade]} fillOpacity={0.55} stroke={hits.has(e.id) ? '#ef4f6b' : TRADE_TONE[e.trade]} strokeWidth={hits.has(e.id) ? 2.5 : 1} />
          <text x={X(e.max[0]) + 3} y={Z(e.max[2]) + 9} className="section-view__label">{e.id}</text>
        </g>
      ))}
      <text x="12" y="14" className="section-view__label">Height (m) · grid A section</text>
    </svg>
  );
};

const EngineerView = ({ s, update, notify }: Ctx) => {
  const open = s.milestones.filter((m) => !m.done);
  const [actual, setActual] = useState(String(s.milestones[2].actualPct));
  const saveProgress = (e: React.FormEvent) => {
    e.preventDefault();
    const v = Number(actual);
    if (!(v >= 0 && v <= 100)) { notify('error', 'Progress must be 0–100%'); return; }
    update((x) => ({ ...x, milestones: x.milestones.map((m) => (m.id === 'MS3' ? { ...m, actualPct: v } : m)) }), { actor: 'Engineer Kojo Ansah', action: `Level 1 columns & slab progress updated to ${v}%` });
    notify('success', 'Progress updated');
  };
  const cl = clashes(s.elements);
  const hits = new Set(cl.flatMap((c) => [c.a.id, c.b.id]));
  const [el, setEl] = useState('D1');
  const [mm, setMm] = useState('-300');
  const [note, setNote] = useState('Duct lowered below beam; ceiling void confirmed with architect');
  const move = (e: React.FormEvent) => {
    e.preventDefault();
    const d = Number(mm) / 1000;
    if (!Number.isFinite(d) || Math.abs(d) > 1) { notify('error', 'Move between −1000 and 1000 mm'); return; }
    if (note.trim().length < 10) { notify('error', 'Describe the resolution'); return; }
    const before = cl.length;
    const els = s.elements.map((x) => (x.id === el ? { ...x, min: [x.min[0], x.min[1], +(x.min[2] + d).toFixed(3)] as [number, number, number], max: [x.max[0], x.max[1], +(x.max[2] + d).toFixed(3)] as [number, number, number] } : x));
    const after = clashes(els).length;
    update((x) => ({ ...x, elements: els, resolutions: { ...x.resolutions, [el]: note.trim() } }), { actor: 'Engineer Kojo Ansah', action: `Moved ${el} ${mm} mm: ${note.trim()} (clashes ${before} → ${after})` });
    notify(after < before ? 'success' : 'info', `Clash check re-run: ${after} remaining`, after < before ? 'Resolution recorded.' : 'That change did not reduce clashes.');
  };
  return (
    <div className="demo-grid">
      <Panel title="Milestone delay risk" className="span-2" actions={<AiBadge kind="trained" />}>
        <ul className="list-rows">{open.map((m) => { const r = delayRisk(m); return (
          <li key={m.id} className="list-rows__block"><strong>{m.name} · {pct(r.p)} risk of finishing late</strong>
            <Meter value={r.p} label={`${m.name} delay risk`} tone={r.p >= 0.6 ? '#ef4f6b' : r.p >= 0.35 ? '#f2a03d' : '#3fbf7f'} />
            <span className="small">planned {m.plannedPct}% · actual {m.actualPct}%{delayDrivers(m).length ? ` · ${delayDrivers(m).join(' · ')}` : ''}</span></li>
        ); })}</ul>
        <form className="form-row" style={{ marginTop: 10 }} onSubmit={saveProgress}>
          <label className="field"><span>Level 1 columns & slab: actual % complete</span><input inputMode="numeric" value={actual} onChange={(e) => setActual(e.target.value)} /></label>
          <button className="btn btn--ghost" type="submit">Update progress</button>
        </form>
        <p className="model-card">{modelCard(DELAY_MODEL)}</p>
      </Panel>
      <Panel title={`Clash check (${cl.length} found)`} className="span-2" actions={<AiBadge kind="rules" />}>
        <div className="two-col">
          <Section els={s.elements} hits={hits} />
          <div>
            {cl.length === 0 ? <p className="alert alert--ok"><LuCheck aria-hidden="true" /> No clashes.</p> : (
              <ul className="list-rows">{cl.map((c) => <li key={c.a.id + c.b.id} className="list-rows__block"><strong>{c.kind === 'Hard' ? <LuTriangleAlert aria-hidden="true" /> : null} {c.kind} clash: {c.a.name} × {c.b.name}</strong><span className="small">{c.kind === 'Hard' ? `${c.amount} mm overlap` : `only ${c.amount} mm clear (needs ${c.a.trade === 'HVAC' || c.b.trade === 'HVAC' ? 100 : 50} mm)`}</span></li>)}</ul>
            )}
            <form className="form-stack" style={{ marginTop: 10 }} onSubmit={move}>
              <div className="form-row">
                <label className="field"><span>Element</span><select value={el} onChange={(e) => setEl(e.target.value)}>{s.elements.filter((x) => x.trade !== 'Structure').map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
                <label className="field"><span>Move vertically (mm)</span><input inputMode="numeric" value={mm} onChange={(e) => setMm(e.target.value)} /></label>
              </div>
              <label className="field"><span>Resolution note</span><input value={note} onChange={(e) => setNote(e.target.value)} /></label>
              <button className="btn btn--primary" type="submit">Apply & re-check</button>
            </form>
          </div>
        </div>
        <HumanReview>The checker finds conflicts; engineers and designers agree each resolution, and the model owner updates the design.</HumanReview>
      </Panel>
    </div>
  );
};

// ------------------------------------------------------------------ Safety
const SafetyView = ({ s, update, notify }: Ctx) => {
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState<{ svg: string; helmet: boolean; vest: boolean; id: string } | null>(null);
  const processed = s.events.length;
  const next = async (count = 1) => {
    setBusy(true);
    let k = processed;
    const evs = [];
    try {
      for (let i = 0; i < count && k < s.queue.length; i++, k++) {
        const w = s.queue[k]; const svg = workerSvg(w); const r = await checkPPE(svg);
        evs.push({ id: uid('PE'), worker: w.id, at: new Date().toISOString(), helmet: r.helmet, vest: r.vest });
        setLast({ svg, helmet: r.helmet, vest: r.vest, id: w.id });
      }
      update((x) => ({ ...x, events: [...x.events, ...evs] }));
      const bad = evs.filter((e) => !e.helmet || !e.vest).length;
      if (bad) notify('error', `${bad} PPE alert${bad > 1 ? 's' : ''}`, 'Confirm or dismiss below.');
    } catch { notify('error', 'Camera frame could not be analysed'); } finally { setBusy(false); }
  };
  const alerts = s.events.filter((e) => !e.helmet || !e.vest);
  const decide = (id: string, d: 'Confirmed' | 'Dismissed') => {
    const e = s.events.find((x) => x.id === id)!;
    update((x) => ({ ...x, events: x.events.map((y) => (y.id === id ? { ...y, decision: d, note: d === 'Confirmed' ? 'Worker stopped and issued PPE; toolbox talk' : 'False alert (recorded for recalibration)' } : y)) }), { actor: 'Safety Officer Efua Addo', action: `${d} PPE alert for ${e.worker} (${!e.helmet ? 'no hard hat' : ''}${!e.helmet && !e.vest ? ', ' : ''}${!e.vest ? 'no vest' : ''})` });
    notify('success', `Alert ${d.toLowerCase()}`);
  };
  const compliance = processed ? (processed - alerts.filter((a) => a.decision !== 'Dismissed').length) / processed : 1;
  const [inc, setInc] = useState('');
  const record = (e: React.FormEvent) => {
    e.preventDefault();
    if (inc.trim().length < 10) { notify('error', 'Describe the incident', 'At least 10 characters.'); return; }
    update((x) => ({ ...x, incidents: [...x.incidents, { at: new Date().toISOString(), text: inc.trim() }] }), { actor: 'Safety Officer Efua Addo', action: `Incident recorded: ${inc.trim()}` });
    notify('success', 'Incident recorded'); setInc('');
  };
  const toggleStop = () => { update((x) => ({ ...x, stopWork: !x.stopWork }), { actor: 'Safety Officer Efua Addo', action: s.stopWork ? 'Lifted stop-work in Zone B' : 'Stop-work ordered in Zone B' }); notify(s.stopWork ? 'success' : 'error', s.stopWork ? 'Work resumed in Zone B' : 'Stop-work ordered in Zone B'); };
  return (
    <div className="demo-grid">
      <div className="kpi-row">
        <Kpi label="Entries checked" value={`${processed} / ${s.queue.length}`} />
        <Kpi label="PPE compliance" value={pct(compliance)} tone={compliance >= 0.95 ? '#3fbf7f' : '#f2a03d'} />
        <Kpi label="Open alerts" value={alerts.filter((a) => !a.decision).length} tone="#ef4f6b" />
        <Kpi label="Zone B" value={s.stopWork ? 'STOPPED' : 'Working'} tone={s.stopWork ? '#ef4f6b' : '#3fbf7f'} />
      </div>
      <Panel title="Entrance camera · Zone B (level 1 slab)" actions={<AiBadge kind="rules" />}>
        <div className="form-check">
          {last ? <img src={svgUrl(last.svg)} alt={`Worker ${last.id} at the entrance`} width={160} height={220} className={`form-check__video${!last.helmet || !last.vest ? ' is-bad' : ''}`} /> : <div className="form-check__video empty">No one at the gate</div>}
          <div>
            {last && <p><b>{last.id}</b>: hard hat {last.helmet ? '✓' : '✗'} · vest {last.vest ? '✓' : '✗'}</p>}
            <div className="btn-row"><button className="btn btn--primary" onClick={() => next(1)} disabled={busy || processed >= s.queue.length}><LuPlay aria-hidden="true" /> Next worker</button>
              <button className="btn btn--ghost" onClick={() => next(s.queue.length)} disabled={busy || processed >= s.queue.length}>Run remaining</button></div>
            <p className="model-card">Head and torso regions checked for hard-hat and hi-vis colours. No face recognition.</p>
          </div>
        </div>
      </Panel>
      <Panel title={`PPE alerts (${alerts.length})`}>
        {alerts.length === 0 ? <p className="muted">No alerts yet.</p> : <ul className="list-rows">{alerts.map((a) => (
          <li key={a.id}><strong>{a.worker}</strong><span>{!a.helmet ? 'no hard hat' : ''}{!a.helmet && !a.vest ? ' · ' : ''}{!a.vest ? 'no vest' : ''}</span>
            {a.decision ? <span className="status-tag" style={{ ['--tone' as string]: a.decision === 'Confirmed' ? '#ef4f6b' : '#8a9bb0' }}>{a.decision}</span>
              : <span className="btn-row"><button className="btn btn--sm btn--primary" onClick={() => decide(a.id, 'Confirmed')} aria-label={`Confirm alert for ${a.worker}`}><LuCheck /></button><button className="btn btn--sm btn--ghost" onClick={() => decide(a.id, 'Dismissed')} aria-label={`Dismiss alert for ${a.worker}`}><LuX /></button></span>}</li>
        ))}</ul>}
        <HumanReview>Every alert is confirmed by the safety officer before any action with the worker.</HumanReview>
      </Panel>
      <Panel title="Incidents & stop-work" className="span-2">
        <form className="form-row" onSubmit={record}><label className="field"><span>Incident / near miss</span><input value={inc} onChange={(e) => setInc(e.target.value)} placeholder="e.g. Unsecured plank fell from level 1 scaffold; area cordoned" /></label><button className="btn btn--ghost" type="submit">Record</button></form>
        <button className={`btn ${s.stopWork ? 'btn--primary' : 'btn--danger'}`} onClick={toggleStop}><LuOctagonX aria-hidden="true" /> {s.stopWork ? 'Lift stop-work' : 'Order stop-work in Zone B'}</button>
        <AuditLog entries={s.audit} />
      </Panel>
    </div>
  );
};

// ------------------------------------------------------------------ Procurement
const ProcurementView = ({ s, update, notify }: Ctx) => {
  const p = useMemo(() => cementPlan(s.plan, s.stock + s.orders.reduce((t, o) => t + o.qty, 0), s.leadDays), [s.plan, s.stock, s.orders]);
  const [confirm, setConfirm] = useState(false);
  const order = () => {
    update((x) => ({ ...x, orders: [...x.orders, { qty: p.order, due: new Date(Date.now() + x.leadDays * 864e5).toISOString().slice(0, 10), status: 'Ordered' }] }), { actor: 'Procurement Adwoa Mensah', action: `Ordered ${p.order} bags of cement (lead time ${s.leadDays} days)` });
    notify('success', 'Order placed', `${p.order} bags (simulated supplier order)`); setConfirm(false);
  };
  const toggleRain = (i: number) => update((x) => ({ ...x, plan: x.plan.map((d, j) => (j === i ? { ...d, rain: !d.rain } : d)) }));
  const delivered = (late: boolean) => {
    update((x) => ({ ...x, stock: x.stock + (x.orders[0]?.qty ?? 0), orders: x.orders.slice(1), milestones: x.milestones.map((m) => (m.id === 'MS3' && late ? { ...m, lateDeliveries: m.lateDeliveries + 1 } : m)) }), { actor: 'Procurement Adwoa Mensah', action: `Cement delivery received ${late ? 'late' : 'on time'}` });
    notify('success', `Delivery recorded ${late ? '(late — feeds the delay model)' : 'on time'}`);
  };
  return (
    <div className="demo-grid">
      <div className="kpi-row">
        <Kpi label="Cement in stock" value={`${s.stock} bags`} note={s.orders.length ? `+${s.orders.reduce((t, o) => t + o.qty, 0)} on order` : undefined} />
        <Kpi label="Days of cover" value={p.cover.toFixed(1)} tone={p.urgent ? '#ef4f6b' : '#3fbf7f'} note={`lead time ${s.leadDays} days`} />
        <Kpi label="Next 7 days need" value={`${Math.round(p.need)} bags`} />
        <Kpi label="Suggested order" value={`${p.order} bags`} tone="#f2a03d" />
      </div>
      <Panel title="Cement forecast from the work plan" className="span-2" actions={<AiBadge kind="trained" />}>
        <BarChart label="Forecast cement bags per day" height={170} data={p.use.map((u, i) => ({ label: s.plan[i].date.slice(5), value: Math.round(u), color: s.plan[i].activity === 'Concreting' ? '#4d8df7' : '#8a9bb0' }))} />
        <div className="table-wrap"><table className="data-table data-table--compact">
          <thead><tr><th>Date</th><th>Activity</th><th>Area m²</th><th>Workers</th><th>Rain</th><th>Bags</th></tr></thead>
          <tbody>{s.plan.map((d, i) => <tr key={d.date}><td>{d.date}</td><td>{d.activity}</td><td>{d.area}</td><td>{d.workers}</td><td><input type="checkbox" checked={d.rain} onChange={() => toggleRain(i)} aria-label={`Rain on ${d.date}`} /></td><td><b>{Math.round(p.use[i])}</b></td></tr>)}</tbody>
        </table></div>
        <p className="model-card">{modelCard(MATERIAL_MODEL)}</p>
        {p.urgent && <p className="alert alert--warn"><LuTriangleAlert aria-hidden="true" /> Stock covers only {p.cover.toFixed(1)} days but delivery takes {s.leadDays}: order today.</p>}
        {confirm ? <div className="btn-row"><span>Order {p.order} bags of cement?</span><button className="btn btn--primary btn--sm" onClick={order}>Place order</button><button className="btn btn--ghost btn--sm" onClick={() => setConfirm(false)}>Cancel</button></div>
          : <button className="btn btn--primary" onClick={() => setConfirm(true)} disabled={p.order <= 0}>Review order ({p.order} bags)</button>}
      </Panel>
      <Panel title="Deliveries" className="span-2">
        {s.orders.length === 0 ? <p className="muted">Nothing on order.</p> : <div className="btn-row"><span>{s.orders[0].qty} bags due {s.orders[0].due}</span><button className="btn btn--sm btn--ghost" onClick={() => delivered(false)}>Received on time</button><button className="btn btn--sm btn--ghost" onClick={() => delivered(true)}>Received late</button></div>}
      </Panel>
    </div>
  );
};
