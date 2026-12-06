import React, { useMemo, useState } from 'react';
import { LuUser, LuPill, LuPackage, LuUpload, LuSend, LuCheck, LuTriangleAlert, LuPrinter } from 'react-icons/lu';
import { useDemoState, uid } from '../../core/demoStore';
import { useToast } from '../../core/toast';
import { AiBadge, AuditLog, DemoShell, HumanReview, Kpi, Panel } from '../../components/demo';
import { modelCard } from '../model';
import { DEMAND_MODEL, FORMULARY, alternatives, blocking, checkPrescription, expiryRisk, parseLine, reorderQty, weeklyForecast, type Alert, type Season } from './ai';
import { SAMPLES, rxSvg, seedPharm, type PharmState, type RxRec } from './seed';

type Ctx = { s: PharmState; update: ReturnType<typeof useDemoState<PharmState>>['update']; notify: ReturnType<typeof useToast>['notify'] };
const ghs = (n: number) => `GH₵ ${n.toFixed(2)}`;
const svgUrl = (svg: string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
const drug = (id: string) => FORMULARY.find((f) => f.id === id)!;
const onHand = (s: PharmState, id: string) => s.stock[id].batches.reduce((t, b) => t + b.qty, 0);
const SEV_TONE: Record<string, string> = { Allergy: '#ef4f6b', Major: '#ef4f6b', Moderate: '#f2a03d', Counsel: '#4d8df7' };
const FREQ_TEXT = ['', 'once a day', 'twice a day', 'three times a day', 'four times a day'];
const linesOf = (text: string) => text.split('\n').map((l) => l.trim()).filter((l) => l.length > 2);

export default function PharmacyDemo({ presenter, slide, initialRole }: { presenter?: boolean; slide?: string; initialRole?: string }) {
  const { state: s, update, reset } = useDemoState<PharmState>('16', seedPharm);
  const { notify } = useToast();
  const [role, setRole] = useState(initialRole ?? 'patient');
  const ctx: Ctx = { s, update, notify };
  return (
    <DemoShell systemNum="16" title="Smart Pharmacy" presenter={presenter} slide={slide} role={role} setRole={setRole}
      onReset={() => { reset(); notify('info', 'Demo reset', 'Prescriptions and stock restored.'); }}
      roles={[
        { id: 'patient', label: 'Patient', icon: <LuUser /> },
        { id: 'pharmacist', label: 'Pharmacist', icon: <LuPill /> },
        { id: 'admin', label: 'Pharmacy admin', icon: <LuPackage /> },
      ]}>
      {role === 'patient' && <PatientView {...ctx} />}
      {role === 'pharmacist' && <PharmacistView {...ctx} />}
      {role === 'admin' && <AdminView {...ctx} />}
    </DemoShell>
  );
}

// ------------------------------------------------------------------ Patient
const PatientView = ({ s, update, notify }: Ctx) => {
  const [pid, setPid] = useState('P1');
  const p = s.patients.find((x) => x.id === pid)!;
  const [pick, setPick] = useState<string>(SAMPLES.find((x) => x.patient === pid)?.id ?? 'RX-A');
  const [typed, setTyped] = useState('');
  const [upload, setUpload] = useState<string | null>(null);
  const toggleAllergy = (a: string) => update((x) => ({ ...x, patients: x.patients.map((y) => (y.id === pid ? { ...y, allergies: y.allergies.includes(a) ? y.allergies.filter((z) => z !== a) : [...y.allergies, a] } : y)) }), { actor: p.name, action: `Updated allergies` });
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    let text = '', source = '', sample: string | undefined;
    if (pick === 'upload') {
      if (!upload) { notify('error', 'Choose a photo of the prescription'); return; }
      if (linesOf(typed).length === 0) { notify('error', 'Type what the prescription says', 'Handwriting recognition is simulated in this demo; uploaded photos need the text typed.'); return; }
      text = typed; source = `${upload} (text typed)`;
    } else { const smp = SAMPLES.find((x) => x.id === pick)!; text = smp.lines.map((l) => l.ocr).join('\n'); source = `${smp.clinic} photo (simulated OCR)`; sample = smp.id; }
    const rx: RxRec = { id: uid('RX'), patient: pid, sample, text, source, status: 'Submitted', choice: {}, at: new Date().toISOString() };
    update((x) => ({ ...x, rxs: [...x.rxs, rx] }), { actor: p.name, action: `Submitted prescription ${rx.id} (${source})` });
    notify('success', 'Prescription sent', 'A pharmacist will verify it before anything is prepared.');
  };
  const mine = s.rxs.filter((r) => r.patient === pid).slice().reverse();
  const choose = (rxId: string, i: number, d: string) => update((x) => ({ ...x, rxs: x.rxs.map((r) => (r.id === rxId ? { ...r, choice: { ...r.choice, [i]: d } } : r)) }), { actor: p.name, action: `Chose ${drug(d).product} for line ${i + 1}` });
  return (
    <div className="demo-grid">
      <Panel title="Me">
        <label className="field"><span>Patient (demo)</span><select value={pid} onChange={(e) => { setPid(e.target.value); setPick(SAMPLES.find((x) => x.patient === e.target.value)?.id ?? 'upload'); }}>{s.patients.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
        <p className="small muted" style={{ marginTop: 8 }}>Allergies</p>
        <div className="chip-row">{['Penicillin', 'NSAID', 'Quinolone'].map((a) => <button key={a} className={`chip${p.allergies.includes(a) ? ' is-active' : ''}`} aria-pressed={p.allergies.includes(a)} onClick={() => toggleAllergy(a)}>{a}</button>)}</div>
        <p className="small">Current medicines: <b>{p.current.join(', ') || 'none'}</b></p>
      </Panel>
      <Panel title="Send a prescription">
        <form className="form-stack" onSubmit={submit}>
          <fieldset className="photo-pick"><legend>Prescription photo</legend>
            {SAMPLES.map((smp) => <label key={smp.id} className={pick === smp.id ? 'is-active' : ''}><input type="radio" name="rx" checked={pick === smp.id} onChange={() => setPick(smp.id)} /><img src={svgUrl(rxSvg(smp, s.patients.find((x) => x.id === smp.patient)!.name))} alt={`Sample prescription from ${smp.clinic}`} width={150} height={103} /><span>{smp.clinic}</span></label>)}
            <label className={pick === 'upload' ? 'is-active' : ''}><input type="radio" name="rx" checked={pick === 'upload'} onChange={() => setPick('upload')} /><LuUpload aria-hidden="true" /><span>{upload ?? 'Upload my own photo'}</span>
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (!f) return; if (!f.type.startsWith('image/')) { notify('error', 'Choose an image file'); return; } setUpload(f.name); setPick('upload'); }} /></label>
          </fieldset>
          {pick === 'upload' && <label className="field"><span>What does it say? (one medicine per line)</span><textarea rows={3} value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="e.g. Flagyl 400mg tds for 7 days" /></label>}
          <button className="btn btn--primary" type="submit"><LuSend aria-hidden="true" /> Send to pharmacist</button>
        </form>
      </Panel>
      <Panel title="My prescriptions & cheaper options" className="span-2" actions={<AiBadge kind="rules" />}>
        {mine.length === 0 ? <p className="muted">Nothing sent yet.</p> : mine.map((r) => (
          <div key={r.id} className="rx-card">
            <div className="btn-row"><strong>{r.id}</strong><span className="status-tag" style={{ ['--tone' as string]: r.status === 'Dispensed' ? '#3fbf7f' : r.status === 'Submitted' ? '#4d8df7' : '#f2a03d' }}>{r.status === 'Dispensed' ? 'Ready for collection' : r.status}</span></div>
            <ul className="list-rows">{linesOf(r.text).map((l, i) => {
              const pl = parseLine(l);
              if (!pl.drug) return <li key={i}><span>{l}</span><span className="small muted">pharmacist will check</span></li>;
              const alts = alternatives(pl.drug, pl.quantity, (id) => onHand(s, id));
              const chosen = r.choice[i] ?? alts[0]?.drug.id;
              const brand = alts.find((a) => a.drug.brand);
              const cheapest = alts[0];
              return (
                <li key={i} className="list-rows__block"><strong>{pl.ingredient} × {pl.quantity}</strong>
                  {alts.map((a) => <label key={a.drug.id} className="check"><input type="radio" name={`${r.id}-${i}`} checked={chosen === a.drug.id} disabled={r.status !== 'Submitted'} onChange={() => choose(r.id, i, a.drug.id)} /> {a.drug.product} · {ghs(a.cost)}</label>)}
                  {brand && cheapest && brand.drug.id !== cheapest.drug.id && <span className="small">Save {ghs(brand.cost - cheapest.cost)} with the generic</span>}
                </li>
              );
            })}</ul>
          </div>
        ))}
      </Panel>
    </div>
  );
};

// ------------------------------------------------------------------ Pharmacist
const ACTIONS = ['Remove line (prescriber informed)', 'Prescriber confirmed — patient counselled'];
const PharmacistView = ({ s, update, notify }: Ctx) => {
  const queue = s.rxs.filter((r) => r.status === 'Submitted');
  const [id, setId] = useState<string | null>(null);
  const rx = queue.find((r) => r.id === id) ?? queue[0];
  const [text, setText] = useState<Record<string, string>>({});
  const [actions, setActions] = useState<Record<string, string>>({});
  const t = rx ? text[rx.id] ?? rx.text : '';
  const pat = rx ? s.patients.find((p) => p.id === rx.patient)! : null;
  const removed = Object.entries(actions).filter(([, v]) => v === ACTIONS[0]).map(([k]) => k);
  const parsed = useMemo(() => linesOf(t).map(parseLine), [t]);
  const active = parsed.map((pl, i) => ({ pl, i })).filter(({ pl }) => !removed.some((k) => pl.ingredient && k.includes(pl.ingredient) && !(pat?.current ?? []).includes(pl.ingredient)));
  const alerts = pat ? checkPrescription(parsed.map((p) => p.ingredient).filter(Boolean) as string[], pat.current, pat.allergies) : [];
  const smp = rx?.sample ? SAMPLES.find((x) => x.id === rx.sample) : null;
  const dispense = () => {
    if (!rx || !pat) return;
    const unmatched = active.filter(({ pl }) => !pl.drug);
    if (unmatched.length) { notify('error', 'Unmatched line', `Correct “${unmatched[0].pl.raw}” to a formulary drug.`); return; }
    const open = alerts.filter((a) => blocking(a) && !actions[a.key]);
    if (open.length) { notify('error', 'Resolve every major alert', `${open.length} still open: ${open.map((a) => a.title).join('; ')}.`); return; }
    const bad = alerts.find((a) => a.severity === 'Allergy' && actions[a.key] !== ACTIONS[0]);
    if (bad) { notify('error', 'Allergy cannot be overridden here', 'Remove the line and agree an alternative with the prescriber.'); return; }
    if (!active.length) { notify('error', 'Nothing left to dispense', 'Use “Refer to prescriber” instead.'); return; }
    const issues: { id: string; qty: number }[] = active.map(({ pl, i }) => ({ id: rx.choice[i] ?? alternatives(pl.drug!, pl.quantity, (d) => onHand(s, d))[0]?.drug.id ?? pl.drug!, qty: pl.quantity }));
    const short = issues.find((x) => onHand(s, x.id) < x.qty);
    if (short) { notify('error', 'Not enough stock', drug(short.id).product); return; }
    const label = active.map(({ pl }, k) => `${drug(issues[k].id).product}: take ${pl.perDose} ${FREQ_TEXT[pl.perDay] ?? `${pl.perDay} times a day`}${pl.prn ? ' when needed' : ''} for ${pl.days} days (${pl.quantity})`);
    update((x) => {
      const stock = { ...x.stock };
      issues.forEach(({ id: did, qty }) => {
        let left = qty;
        stock[did] = { ...stock[did], batches: [...stock[did].batches].sort((a, b) => a.expiry.localeCompare(b.expiry)).map((b) => { const take = Math.min(b.qty, left); left -= take; return { ...b, qty: b.qty - take }; }) };
      });
      return { ...x, stock, rxs: x.rxs.map((r) => (r.id === rx.id ? { ...r, status: 'Dispensed', text: t, actions, label } : r)) };
    }, { actor: 'Pharmacist Abena Owusu (PC licence demo)', action: `Dispensed ${rx.id} for ${pat.name}: ${label.join(' | ')}${Object.keys(actions).length ? ` · alert actions: ${Object.entries(actions).map(([k, v]) => `${k} → ${v}`).join('; ')}` : ''}` });
    notify('success', 'Dispensed', `${active.length} item(s) issued first-expiry-first-out; label printed.`);
    setActions({}); setId(null);
  };
  const refer = () => {
    if (!rx) return;
    update((x) => ({ ...x, rxs: x.rxs.map((r) => (r.id === rx.id ? { ...r, status: 'Referred to prescriber' } : r)) }), { actor: 'Pharmacist Abena Owusu', action: `Referred ${rx.id} back to the prescriber` });
    notify('info', 'Referred to prescriber'); setActions({}); setId(null);
  };
  if (!rx || !pat) return (
    <div className="demo-grid"><Panel title="Verification queue" className="span-2"><div className="empty-inline"><LuCheck aria-hidden="true" /><p>No prescriptions waiting. As a patient, send a sample prescription.</p></div></Panel>
      <Panel title="Recent records" className="span-2"><ul className="list-rows">{s.rxs.filter((r) => r.label).map((r) => <li key={r.id} className="list-rows__block"><strong><LuPrinter aria-hidden="true" /> {r.id}</strong>{r.label!.map((l) => <span key={l} className="small">{l}</span>)}</li>)}</ul></Panel></div>
  );
  return (
    <div className="demo-grid">
      <Panel title={`Verify ${rx.id} · ${pat.name}`} className="span-2" actions={<AiBadge kind="simulated" />}>
        {queue.length > 1 && <label className="field field--inline"><span>Queue</span><select value={rx.id} onChange={(e) => { setId(e.target.value); setActions({}); }}>{queue.map((r) => <option key={r.id} value={r.id}>{r.id}</option>)}</select></label>}
        <div className="two-col">
          <div>
            {smp && <img src={svgUrl(rxSvg(smp, pat.name))} alt="Prescription photo" width={320} height={220} className="rx-photo" />}
            {smp && <p className="small">Recognised text (word confidence): {smp.lines.map((l, i) => <span key={i} className="ocr-line">{l.ocr.split(' ').map((w, j) => <span key={j} className={(l.conf[j] ?? 1) < 0.8 ? 'ocr-low' : undefined} title={`${Math.round((l.conf[j] ?? 1) * 100)}%`}>{w} </span>)}</span>)}</p>}
            <p className="small muted">Source: {rx.source} · Allergies: <b>{pat.allergies.join(', ') || 'none'}</b> · Current: <b>{pat.current.join(', ') || 'none'}</b></p>
          </div>
          <label className="field"><span>Prescription text (edit to correct)</span><textarea rows={5} value={t} onChange={(e) => setText({ ...text, [rx.id]: e.target.value })} /></label>
        </div>
        <div className="table-wrap"><table className="data-table data-table--compact">
          <thead><tr><th>Written</th><th>Matched</th><th>Dose</th><th>Qty</th><th>Note</th></tr></thead>
          <tbody>{parsed.map((pl, i) => {
            const isRemoved = !active.some((a) => a.i === i);
            return <tr key={i} className={isRemoved ? 'is-removed' : undefined}><td>{pl.raw}</td><td>{pl.drug ? `${pl.ingredient} (${Math.round(pl.score * 100)}%)` : <span className="status-tag" style={{ ['--tone' as string]: '#ef4f6b' }}>no match</span>}</td>
              <td>{pl.perDose} × {pl.perDay}/day × {pl.days} d{pl.prn ? ' (prn)' : ''}</td><td>{pl.quantity}</td><td className="small">{isRemoved ? 'removed' : pl.note}</td></tr>;
          })}</tbody>
        </table></div>
      </Panel>
      <Panel title={`Alerts (${alerts.length})`} className="span-2" actions={<AiBadge kind="rules" />}>
        {alerts.length === 0 ? <p className="alert alert--ok"><LuCheck aria-hidden="true" /> No interactions or allergies found in the checked list.</p> : (
          <ul className="flag-list">{alerts.map((a: Alert) => (
            <li key={a.key} style={{ ['--tone' as string]: SEV_TONE[a.severity] }}>
              <div><span className="status-tag" style={{ ['--tone' as string]: SEV_TONE[a.severity] }}>{a.severity}</span> <strong>{a.title}</strong></div>
              <p>{a.detail}. {a.advice}</p>
              {blocking(a) && <label className="field field--inline"><span>Action</span><select aria-label={`Action for ${a.title}`} value={actions[a.key] ?? ''} onChange={(e) => setActions({ ...actions, [a.key]: e.target.value })}><option value="" disabled>Choose…</option>{(a.severity === 'Allergy' ? ACTIONS.slice(0, 1) : ACTIONS).map((x) => <option key={x}>{x}</option>)}</select></label>}
            </li>
          ))}</ul>
        )}
        <div className="btn-row" style={{ marginTop: 10 }}>
          <button className="btn btn--primary" onClick={dispense}><LuCheck aria-hidden="true" /> Dispense & print label</button>
          <button className="btn btn--ghost" onClick={refer}>Refer to prescriber</button>
        </div>
        <HumanReview>Major interactions and allergies block dispensing until the pharmacist records an action; allergies can only be resolved by removing the line. Illustrative interaction subset, not a clinical reference.</HumanReview>
      </Panel>
    </div>
  );
};

// ------------------------------------------------------------------ Admin
const AdminView = ({ s, update, notify }: Ctx) => {
  const [season, setSeason] = useState<Season>({ rainy: false, harmattan: new Date().getMonth() === 11 || new Date().getMonth() <= 1, monthEnd: false });
  const rows = FORMULARY.map((d) => {
    const st = s.stock[d.id]; const f = Math.max(0, weeklyForecast(st.lastWeek, d, season).y);
    const risk = expiryRisk(st.batches, f); const atRisk = risk.reduce((t, b) => t + b.atRisk, 0); const hand = onHand(s, d.id);
    return { d, f, hand, atRisk, risk, reorder: reorderQty(f, hand - atRisk) };
  });
  const toOrder = rows.filter((r) => r.reorder > 0);
  const already = s.pos.length > 0;
  const [confirm, setConfirm] = useState(false);
  const approve = () => {
    update((x) => ({ ...x, pos: toOrder.map((r) => ({ drug: r.d.id, qty: r.reorder, status: 'Approved' as const })) }), { actor: 'Admin Yaw Asare', action: `Approved purchase order: ${toOrder.length} lines, ${ghs(toOrder.reduce((t, r) => t + r.reorder * r.d.unitPrice, 0))}` });
    notify('success', 'Purchase order approved', `${toOrder.length} lines sent to the wholesaler (simulated).`); setConfirm(false);
  };
  const risks = rows.flatMap((r) => r.risk.filter((b) => b.atRisk > 0).map((b) => ({ ...b, d: r.d })));
  return (
    <div className="demo-grid">
      <div className="kpi-row">
        <Kpi label="Products" value={FORMULARY.length} />
        <Kpi label="To reorder" value={toOrder.length} tone="#f2a03d" />
        <Kpi label="Units at expiry risk" value={risks.reduce((t, b) => t + b.atRisk, 0).toLocaleString()} tone="#ef4f6b" />
        <Kpi label="Value at risk" value={ghs(risks.reduce((t, b) => t + b.atRisk * b.d.unitPrice, 0))} />
      </div>
      <Panel title="Demand forecast & reorder (next week)" className="span-2" actions={<AiBadge kind="trained" />}>
        <div className="btn-row" style={{ marginBottom: 8 }}>
          {(['rainy', 'harmattan', 'monthEnd'] as const).map((k) => <label key={k} className="check"><input type="checkbox" checked={season[k]} onChange={(e) => setSeason({ ...season, [k]: e.target.checked })} /> {k === 'rainy' ? 'Rainy season' : k === 'harmattan' ? 'Harmattan' : 'Month end'}</label>)}
        </div>
        <div className="table-wrap"><table className="data-table data-table--compact">
          <thead><tr><th>Product</th><th>Last week</th><th>Forecast</th><th>On hand</th><th>Expiring unsold</th><th>Reorder</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.d.id}><td>{r.d.product}</td><td>{s.stock[r.d.id].lastWeek}</td><td><b>{Math.round(r.f)}</b></td><td>{r.hand}</td><td>{r.atRisk || '—'}</td><td>{r.reorder ? <b>{r.reorder}</b> : '—'}</td></tr>)}</tbody>
        </table></div>
        <p className="model-card">{modelCard(DEMAND_MODEL)} · reorder tops sellable stock up to 5 weeks of forecast.</p>
        {already ? <p className="alert alert--ok"><LuCheck aria-hidden="true" /> Purchase order approved ({s.pos.length} lines).</p> : confirm ? (
          <div className="btn-row"><span>Approve {toOrder.length} lines totalling {ghs(toOrder.reduce((t, r) => t + r.reorder * r.d.unitPrice, 0))}?</span><button className="btn btn--primary btn--sm" onClick={approve}>Approve</button><button className="btn btn--ghost btn--sm" onClick={() => setConfirm(false)}>Cancel</button></div>
        ) : <button className="btn btn--primary" onClick={() => setConfirm(true)} disabled={!toOrder.length}>Review purchase order ({toOrder.length})</button>}
      </Panel>
      <Panel title="Expiry risks (first-expiry-first-out)" actions={<AiBadge kind="rules" />}>
        {risks.length === 0 ? <p className="muted">No batches at risk.</p> : <ul className="list-rows">{risks.map((b) => (
          <li key={b.id} className="list-rows__block"><strong><LuTriangleAlert aria-hidden="true" /> {b.d.product} · batch {b.id}</strong>
            <span className="small">expires in {b.daysLeft} days · {b.atRisk} of {b.qty} will not sell in time · {b.daysLeft < 30 ? 'return to wholesaler now' : 'offer to partner pharmacies / move to front'}</span></li>
        ))}</ul>}
      </Panel>
      <Panel title="Activity log"><AuditLog entries={s.audit} /></Panel>
    </div>
  );
};
