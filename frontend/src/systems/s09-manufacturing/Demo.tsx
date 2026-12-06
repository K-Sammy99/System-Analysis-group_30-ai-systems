import React, { useEffect, useMemo, useRef, useState } from 'react';
import { LuMonitor, LuMicroscope, LuFactory, LuPlay, LuSquare, LuCheck, LuX, LuWrench, LuTriangleAlert } from 'react-icons/lu';
import { useDemoState, uid } from '../../core/demoStore';
import { useToast } from '../../core/toast';
import { AiBadge, AuditLog, DemoShell, HumanReview, Kpi, Panel } from '../../components/demo';
import { BarChart, Meter } from '../../components/charts';
import { modelCard, humanise } from '../model';
import { FAILURE_MODEL, bottleSvg, failureRisk, inspect, oee, optimiseSchedule, pearson, simulate, type Bottle } from './ai';
import { seedMfg, type MfgState } from './seed';

type Ctx = { s: MfgState; update: ReturnType<typeof useDemoState<MfgState>>['update']; notify: ReturnType<typeof useToast>['notify'] };
const SENSOR_LABEL: Record<string, (v: number) => string> = {
  vibration_rms_mm_s: (v) => `vibration ${v} mm/s`, bearing_temp_c: (v) => `bearing ${v} °C`, motor_current_a: (v) => `current ${v} A`, hours_since_service: (v) => `${Math.round(v)} h since service`,
};
const pct = (x: number) => `${Math.round(x * 100)}%`;
const svgUrl = (svg: string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);

export default function ManufacturingDemo({ presenter, slide, initialRole }: { presenter?: boolean; slide?: string; initialRole?: string }) {
  const { state: s, update, reset } = useDemoState<MfgState>('09', seedMfg);
  const { notify } = useToast();
  const [role, setRole] = useState(initialRole ?? 'operator');
  const ctx: Ctx = { s, update, notify };
  return (
    <DemoShell systemNum="09" title="Predictive Manufacturing" presenter={presenter} slide={slide} role={role} setRole={setRole}
      onReset={() => { reset(); notify('info', 'Demo reset', 'Line counts, machines and orders restored.'); }}
      roles={[
        { id: 'operator', label: 'Machine operator', icon: <LuMonitor /> },
        { id: 'qa', label: 'QA inspector', icon: <LuMicroscope /> },
        { id: 'manager', label: 'Plant manager', icon: <LuFactory /> },
      ]}>
      {role === 'operator' && <OperatorView {...ctx} />}
      {role === 'qa' && <QaView {...ctx} />}
      {role === 'manager' && <ManagerView {...ctx} />}
    </DemoShell>
  );
}

// ------------------------------------------------------------------ Operator
const nextBottle = (n: number): Bottle => {
  let s = n * 7919 + 3; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const roll = r();
  const fillY = roll < 0.12 ? 92 + Math.round(r() * 10) : roll < 0.17 ? 70 + Math.round(r() * 4) : 80 + Math.round(r() * 4);
  return { id: `BT-${10000 + n}`, fillY, cap: r() > 0.08, labelTilt: Math.round((r() - 0.5) * 8) };
};

const OperatorView = ({ s, update, notify }: Ctx) => {
  const [running, setRunning] = useState(false);
  const [stream, setStream] = useState<{ b: Bottle; pass: boolean; fill: number; reasons: string[] }[]>([]);
  const counter = useRef(s.counts.inspected);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(async () => {
      const b = nextBottle(counter.current++);
      const r = await inspect(bottleSvg(b));
      setStream((x) => [...x.slice(-11), { b, pass: r.pass, fill: r.fillPct, reasons: r.reasons }]);
      setTick((k) => k + 1);
      update((st) => ({
        ...st, counts: { inspected: st.counts.inspected + 1, rejected: st.counts.rejected + (r.pass ? 0 : 1) },
        rejects: r.pass ? st.rejects : [...st.rejects, { id: uid('RJ'), bottleId: b.id, fillY: b.fillY, cap: b.cap, reasons: r.reasons }],
        machines: st.machines.map((m) => ({ ...m, vibration_rms_mm_s: +(m.vibration_rms_mm_s + (m.id === 'M2' ? 0.04 : 0) + (Math.sin(counter.current + m.id.charCodeAt(1)) * 0.05)).toFixed(2), hours_since_service: m.hours_since_service + 0.1 })),
      }));
    }, 650);
    return () => clearInterval(t);
  }, [running, update]);
  const risks = s.machines.map((m) => ({ m, r: failureRisk(m) }));
  const alert = risks.filter((x) => x.r.p >= FAILURE_MODEL.threshold!);
  const [reason, setReason] = useState('Bottle jam');
  const [mins, setMins] = useState('10');
  const stop = (e: React.FormEvent) => {
    e.preventDefault();
    const m = Number(mins);
    if (!(m >= 1 && m <= 480)) { notify('error', 'Minutes must be 1–480'); return; }
    update((st) => ({ ...st, downtimeMin: st.downtimeMin + m, stoppages: [...st.stoppages, { at: new Date().toISOString(), reason, minutes: m }] }), { actor: 'Operator Kwaku', action: `Recorded ${m} min stoppage: ${reason}` });
    notify('success', 'Stoppage recorded', 'OEE availability updated.');
  };
  return (
    <div className="demo-grid">
      <Panel title="Live inspection · batch B-2207 · 330 ml Golden Malt" className="span-2" actions={<AiBadge kind="rules" />}>
        <div className="btn-row" style={{ marginBottom: 10 }}>
          {running ? <button className="btn btn--ghost" onClick={() => setRunning(false)}><LuSquare aria-hidden="true" /> Stop line</button> : <button className="btn btn--primary" onClick={() => setRunning(true)}><LuPlay aria-hidden="true" /> Run line</button>}
          <span className="live-pill">{running && <span className="live-dot" aria-hidden="true" />} Inspected <b>{s.counts.inspected.toLocaleString()}</b> · rejected <b>{s.counts.rejected}</b> ({(s.counts.rejected / Math.max(1, s.counts.inspected) * 100).toFixed(1)}%)</span>
        </div>
        <div className="conveyor" aria-live="polite">
          {stream.length === 0 && <p className="muted">Press Run line to start the camera feed.</p>}
          {stream.map((x) => (
            <figure key={x.b.id} className={`bottle${x.pass ? '' : ' is-reject'}`}>
              <img src={svgUrl(bottleSvg(x.b))} alt={`${x.b.id}: ${x.pass ? 'pass' : x.reasons.join(', ')}`} width={60} height={120} />
              <figcaption>{x.pass ? 'PASS' : 'REJECT'}<small>{x.fill.toFixed(0)}%{x.b.cap ? '' : ' · no cap'}</small></figcaption>
            </figure>
          ))}
        </div>
        <p className="model-card">Each frame is analysed in the browser: fill line found by scanning liquid-coloured pixels; cap found by colour in the cap region. Accept 95–105% of target fill with cap present.</p>
      </Panel>
      <Panel title="Machine health" actions={<AiBadge kind="trained" />}>
        {alert.length > 0 && <p className="alert alert--warn"><LuTriangleAlert aria-hidden="true" /> {alert.map((a) => a.m.name).join(', ')}: failure risk above {pct(FAILURE_MODEL.threshold!)} in next 24 h.</p>}
        <ul className="list-rows">{risks.map(({ m, r }) => (
          <li key={m.id} className="list-rows__block"><strong>{m.name} · {pct(r.p)}</strong>
            <Meter value={r.p} label={`${m.name} failure risk`} tone={r.p >= 0.3 ? '#ef4f6b' : r.p >= 0.1 ? '#f2a03d' : '#3fbf7f'} />
            <span className="small">vibration {m.vibration_rms_mm_s} mm/s · bearing {m.bearing_temp_c} °C · {m.motor_current_a} A · {Math.round(m.hours_since_service)} h since service</span></li>
        ))}</ul>
        <span className="sr-only">{tick}</span>
      </Panel>
      <Panel title="Record a stoppage">
        <form className="form-stack" onSubmit={stop}>
          <label className="field"><span>Reason</span><select value={reason} onChange={(e) => setReason(e.target.value)}><option>Bottle jam</option><option>Label roll change</option><option>Size changeover</option><option>Motor fault</option><option>No syrup</option></select></label>
          <label className="field"><span>Minutes</span><input inputMode="numeric" value={mins} onChange={(e) => setMins(e.target.value)} /></label>
          <button className="btn btn--ghost" type="submit">Record stoppage</button>
        </form>
        <ul className="list-rows" style={{ marginTop: 10 }}>{s.stoppages.slice().reverse().map((x, i) => <li key={i}><strong>{x.reason}</strong><span>{x.minutes} min</span></li>)}</ul>
      </Panel>
    </div>
  );
};

// ------------------------------------------------------------------ QA
const QaView = ({ s, update, notify }: Ctx) => {
  const open = s.rejects.filter((r) => !r.qa);
  const verdict = (id: string, v: 'Confirmed' | 'False reject') => {
    update((st) => ({ ...st, rejects: st.rejects.map((r) => (r.id === id ? { ...r, qa: v } : r)) }), { actor: 'QA Abena', action: `${v} reject ${id}` });
  };
  const confirmAll = () => { open.forEach((r) => verdict(r.id, 'Confirmed')); notify('success', `${open.length} rejects confirmed`); };
  const release = (st: 'Released' | 'On hold') => {
    if (st === 'Released' && open.length) { notify('error', 'Review all rejects first', `${open.length} still open.`); return; }
    update((x) => ({ ...x, batchStatus: st }), { actor: 'QA Abena', action: `Batch B-2207 ${st.toLowerCase()}` });
    notify('success', `Batch ${st.toLowerCase()}`);
  };
  const params: { key: keyof MfgState['batches'][number]; label: string }[] = [
    { key: 'speed', label: 'Line speed (bpm)' }, { key: 'syrupTemp', label: 'Syrup temperature' }, { key: 'nozzleHours', label: 'Nozzle hours' }, { key: 'co2', label: 'CO₂ pressure' }, { key: 'humidity', label: 'Humidity' },
  ];
  const corr = useMemo(() => params.map((p) => ({ ...p, r: pearson(s.batches.map((b) => Number(b[p.key])), s.batches.map((b) => b.defectRate)) })).sort((a, b) => Math.abs(b.r) - Math.abs(a.r)), [s.batches]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="demo-grid">
      <Panel title={`Rejects awaiting review (${open.length})`} className="span-2" actions={<AiBadge kind="rules" />}>
        {open.length === 0 ? <div className="empty-inline"><LuCheck aria-hidden="true" /><p>No open rejects. Run the line in the Operator view to generate some.</p></div> : (
          <>
            <ul className="reject-grid">{open.slice(-12).map((r) => (
              <li key={r.id}>
                <img src={svgUrl(bottleSvg({ id: r.bottleId, fillY: r.fillY, cap: r.cap, labelTilt: 0 }))} alt={`Rejected ${r.bottleId}`} width={50} height={100} />
                <div><strong>{r.bottleId}</strong><small>{r.reasons.join('; ')}</small>
                  <div className="btn-row"><button className="btn btn--sm btn--primary" onClick={() => verdict(r.id, 'Confirmed')} aria-label={`Confirm reject ${r.bottleId}`}><LuCheck /></button><button className="btn btn--sm btn--ghost" onClick={() => verdict(r.id, 'False reject')} aria-label={`Mark ${r.bottleId} as false reject`}><LuX /></button></div></div>
              </li>
            ))}</ul>
            <button className="btn btn--ghost btn--sm" onClick={confirmAll}>Confirm all {open.length}</button>
          </>
        )}
        <div className="btn-row" style={{ marginTop: 12 }}>
          <span>Batch B-2207: <b>{s.batchStatus}</b></span>
          <button className="btn btn--sm btn--primary" onClick={() => release('Released')}>Release batch</button>
          <button className="btn btn--sm btn--danger" onClick={() => release('On hold')}>Hold batch</button>
        </div>
        <HumanReview>The detector rejects automatically to protect customers; QA confirms each reject and alone decides batch release. False rejects are kept for recalibration.</HumanReview>
      </Panel>
      <Panel title="Root causes: correlation with defect rate (last 24 batches)" actions={<AiBadge kind="rules" />}>
        <ul className="corr">{corr.map((c) => (
          <li key={c.key}><span>{c.label}</span><span className="corr__bar"><i style={{ width: `${Math.abs(c.r) * 100}%`, background: Math.abs(c.r) > 0.5 ? '#ef4f6b' : Math.abs(c.r) > 0.3 ? '#f2a03d' : '#8a9bb0' }} /></span><b>r = {c.r.toFixed(2)}</b></li>
        ))}</ul>
        <p className="muted small">Strongest link: <b>{corr[0].label}</b>. Correlation shows where to investigate; it does not prove cause.</p>
      </Panel>
      <Panel title="Defect rate by batch (%)"><BarChart label="Defect rate by batch" height={180} data={s.batches.slice(-10).map((b) => ({ label: b.id.slice(-3), value: +(b.defectRate * 100).toFixed(1), color: b.defectRate > 0.02 ? '#ef4f6b' : '#8a9bb0' }))} /></Panel>
    </div>
  );
};

// ------------------------------------------------------------------ Manager
const ManagerView = ({ s, update, notify }: Ctx) => {
  const good = s.counts.inspected - s.counts.rejected + s.rejects.filter((r) => r.qa === 'False reject').length;
  const o = oee(480, s.downtimeMin, s.counts.inspected, good, 3);
  const fifo = useMemo(() => simulate(s.orders), [s.orders]);
  const opt = useMemo(() => simulate(optimiseSchedule(s.orders)), [s.orders]);
  const approve = () => {
    update((x) => ({ ...x, scheduleApproved: true, orders: opt.rows.map(({ startMin, endMin, late, ...o }) => o) }), { actor: 'Plant Manager Yaw', action: `Approved optimised schedule: ${opt.changeovers} changeovers (FIFO ${fifo.changeovers}), ${opt.late} late (FIFO ${fifo.late})` });
    notify('success', 'Schedule approved', 'Sent to the line.');
  };
  const [task, setTask] = useState('Replace capper motor bearing');
  const raise = (id: string) => {
    const m = s.machines.find((x) => x.id === id)!;
    update((x) => ({ ...x, machines: x.machines.map((y) => (y.id === id ? { ...y, workOrder: task } : y)) }), { actor: 'Plant Manager Yaw', action: `Raised work order for ${m.name}: ${task}` });
    notify('success', 'Work order raised', `${m.name}: ${task}`);
  };
  const complete = (id: string) => {
    const m = s.machines.find((x) => x.id === id)!;
    update((x) => ({ ...x, machines: x.machines.map((y) => (y.id === id ? { ...y, workOrder: undefined, hours_since_service: 0, vibration_rms_mm_s: 2.6, bearing_temp_c: 55, motor_current_a: 10.2 } : y)) }), { actor: 'Maintenance', action: `Completed work order on ${m.name}` });
    notify('success', 'Maintenance completed', 'Sensor readings reset after service.');
  };
  return (
    <div className="demo-grid">
      <div className="kpi-row">
        <Kpi label="OEE (shift)" value={pct(o.oee)} tone="#8a9bb0" note="availability × performance × quality" />
        <Kpi label="Availability" value={pct(o.availability)} note={`${s.downtimeMin} min down of 480`} />
        <Kpi label="Performance" value={pct(o.performance)} note="vs ideal 3 bottles/min (demo scale)" />
        <Kpi label="Quality" value={pct(o.quality)} tone="#3fbf7f" note={`${good.toLocaleString()} good bottles`} />
      </div>
      <Panel title="Production schedule" className="span-2" actions={<AiBadge kind="rules" />}>
        <div className="two-col">
          {[{ t: s.scheduleApproved ? 'Current (approved) sequence' : 'First-in-first-out', r: fifo }, { t: 'Optimised (best of all sequences)', r: opt }].map(({ t, r }) => (
            <div key={t}>
              <h4>{t}</h4>
              <ol className="seq seq--single">{r.rows.map((x) => <li key={x.id} className={x.late ? 'late' : undefined}>{x.product} {x.ml} ml · due {x.dueH} h · ends {(x.endMin / 60).toFixed(1)} h{x.late ? ' · LATE' : ''}</li>)}</ol>
              <p className="small">Changeovers <b>{r.changeovers}</b> · finish <b>{r.makespanH.toFixed(1)} h</b> · late orders <b>{r.late}</b></p>
            </div>
          ))}
        </div>
        <button className="btn btn--primary" onClick={approve} disabled={s.scheduleApproved}>{s.scheduleApproved ? 'Schedule approved' : 'Approve optimised schedule'}</button>
      </Panel>
      <Panel title="Failure risk & work orders" actions={<AiBadge kind="trained" />}>
        <ul className="list-rows">{s.machines.map((m) => {
          const r = failureRisk(m);
          return (
            <li key={m.id} className="list-rows__block"><strong>{m.name} · {pct(r.p)}</strong>
              <span className="small">{r.parts.slice(0, 2).map((p) => SENSOR_LABEL[p.feature]?.(p.value) ?? `${humanise(p.feature)} ${p.value}`).join(' · ')}</span>
              {m.workOrder ? <span className="btn-row"><span className="status-tag" style={{ ['--tone' as string]: '#4d8df7' }}>WO: {m.workOrder}</span><button className="btn btn--sm btn--ghost" onClick={() => complete(m.id)}>Mark done</button></span>
                : r.p >= 0.1 && <button className="btn btn--sm btn--primary" onClick={() => raise(m.id)}><LuWrench aria-hidden="true" /> Raise work order</button>}
            </li>
          );
        })}</ul>
        <label className="field"><span>Work order task</span><input value={task} onChange={(e) => setTask(e.target.value)} /></label>
        <p className="model-card">{modelCard(FAILURE_MODEL)} · failures are {pct((FAILURE_MODEL as { positive_rate?: number }).positive_rate ?? 0)} of training snapshots, so AUC is the meaningful metric.</p>
      </Panel>
      <Panel title="Activity log"><AuditLog entries={s.audit} /></Panel>
    </div>
  );
};
