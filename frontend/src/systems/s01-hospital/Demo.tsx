import React, { useMemo, useState } from 'react';
import { LuLayoutDashboard, LuUser, LuStethoscope, LuPill, LuTriangleAlert, LuCheck, LuCalendarClock, LuFileText, LuPackagePlus } from 'react-icons/lu';
import { useDemoState, uid } from '../../core/demoStore';
import { useToast } from '../../core/toast';
import { AiBadge, AuditLog, DemoShell, HumanReview, Kpi, Panel } from '../../components/demo';
import { BarChart, ForecastChart, Meter } from '../../components/charts';
import { CLINICS, LAB_PANELS, NOSHOW_MODEL, RED_FLAGS, SYMPTOMS, explainLabs, forecastDemand, noShow, triage, type TriageInput, type TriageResult, type Urgency } from './ai';
import { DOCTORS, seedHospital, type Appointment, type HospitalState, type Patient } from './seed';

const URGENCY_ORDER: Record<Urgency, number> = { Emergency: 0, Urgent: 1, Routine: 2 };
const URGENCY_TONE: Record<Urgency, string> = { Emergency: '#ef4f6b', Urgent: '#f2a03d', Routine: '#3fbf7f' };
const UrgencyTag = ({ u, ai }: { u: Urgency; ai?: boolean }) => (
  <span className="status-tag" style={{ ['--tone' as string]: URGENCY_TONE[u] }}>{u}{ai ? ' (AI)' : ''}</span>
);
const age = (dob: string) => Math.floor((Date.now() - new Date(dob).getTime()) / 31557600000);
const fmtSlot = (iso: string) => new Date(iso).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' });
const monthLabels = () => {
  const now = new Date();
  return Array.from({ length: 24 }, (_, i) => new Date(now.getFullYear(), now.getMonth() - 24 + i, 1).toLocaleString([], { month: 'short', year: '2-digit' }));
};

type Ctx = { s: HospitalState; update: ReturnType<typeof useDemoState<HospitalState>>['update']; notify: ReturnType<typeof useToast>['notify'] };

export default function HospitalDemo({ presenter, slide, initialRole }: { presenter?: boolean; slide?: string; initialRole?: string }) {
  const { state: s, update, reset } = useDemoState<HospitalState>('01', seedHospital);
  const { notify } = useToast();
  const [role, setRole] = useState(initialRole ?? (presenter ? 'patient' : 'admin'));
  const ctx: Ctx = { s, update, notify };
  return (
    <DemoShell systemNum="01" title="Smart Hospital" presenter={presenter} slide={slide} role={role} setRole={setRole}
      onReset={() => { reset(); notify('info', 'Demo reset', 'Sample patients, appointments and stock restored.'); }}
      roles={[
        { id: 'admin', label: 'Admin dashboard', icon: <LuLayoutDashboard /> },
        { id: 'patient', label: 'Patient', icon: <LuUser /> },
        { id: 'doctor', label: 'Doctor / Nurse', icon: <LuStethoscope /> },
        { id: 'pharmacy', label: 'Pharmacist', icon: <LuPill /> },
      ]}>
      {role === 'admin' && <AdminView {...ctx} />}
      {role === 'patient' && <PatientView {...ctx} />}
      {role === 'doctor' && <DoctorView {...ctx} />}
      {role === 'pharmacy' && <PharmacyView {...ctx} />}
    </DemoShell>
  );
}

// ------------------------------------------------------------------ Admin
const useForecasts = (s: HospitalState) => useMemo(() => s.drugs.map((d) => {
  const f = forecastDemand(d.history);
  // Cover the upper forecast plus a 20% safety buffer; never order below the reorder level.
  const need = Math.max(Math.round(f.high * 1.2), d.reorderLevel) - d.stock;
  return { drug: d, f, reorder: need > 0 ? Math.ceil(need / 10) * 10 : 0 };
}), [s.drugs]);

const AdminView = ({ s }: Ctx) => {
  const today = new Date().toDateString();
  const todays = s.appointments.filter((a) => new Date(a.slot).toDateString() === today);
  const awaiting = s.appointments.filter((a) => !a.finalUrgency && a.aiUrgency !== 'Routine' && a.status !== 'Completed');
  const fc = useForecasts(s);
  const toReorder = fc.filter((x) => x.reorder > 0);
  const avgRisk = s.appointments.filter((a) => a.status === 'Booked').reduce((t, a, _, arr) => t + a.noShowProb / arr.length, 0);
  return (
    <div className="demo-grid">
      <div className="kpi-row">
        <Kpi label="Appointments today" value={todays.length} note={`${todays.filter((a) => a.status === 'Completed').length} completed`} />
        <Kpi label="Awaiting triage review" value={awaiting.length} note="Emergency or Urgent, not yet confirmed" tone="#ef4f6b" />
        <Kpi label="Avg no-show risk (booked)" value={`${Math.round(avgRisk * 100)}%`} note="from the trained model" tone="#f2a03d" />
        <Kpi label="Drugs to reorder" value={toReorder.length} note="stock below forecast + 20% buffer" tone="#4d8df7" />
      </div>
      <Panel title="Appointments by urgency" actions={<AiBadge kind="rules" />}>
        <BarChart label="Appointments by urgency" data={(['Emergency', 'Urgent', 'Routine'] as Urgency[]).map((u) => ({ label: u, value: s.appointments.filter((a) => (a.finalUrgency ?? a.aiUrgency) === u).length, color: URGENCY_TONE[u] }))} />
      </Panel>
      <Panel title="Load by clinic">
        <BarChart label="Appointments by clinic" data={CLINICS.map((c) => ({ label: c.split(' ')[0], value: s.appointments.filter((a) => a.clinic === c).length }))} />
      </Panel>
      <Panel title="Stock at risk (next 30 days)" actions={<AiBadge kind="trained" />}>
        {toReorder.length === 0 ? <p className="muted">All essential drugs cover the forecast.</p> : (
          <ul className="list-rows">
            {toReorder.map(({ drug, f, reorder }) => (
              <li key={drug.id}><strong>{drug.name}</strong><span>stock {drug.stock} · forecast {f.next} ({f.low}–{f.high})</span><span className="status-tag" style={{ ['--tone' as string]: '#4d8df7' }}>order {reorder}</span></li>
            ))}
          </ul>
        )}
      </Panel>
      <Panel title="Activity log (audit trail)">
        <AuditLog entries={s.audit} />
      </Panel>
    </div>
  );
};

// ------------------------------------------------------------------ Patient
const PatientView = ({ s, update, notify }: Ctx) => {
  const [patientId, setPatientId] = useState(s.patients[1].id);
  const [mode, setMode] = useState<'existing' | 'new'>('existing');
  const [form, setForm] = useState({ name: '', sex: 'F', dob: '', phone: '', distanceKm: '8', smsOptIn: true });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [input, setInput] = useState<TriageInput>({ symptoms: [], redFlags: [], days: 2, ageGroup: 'adult' });
  const [result, setResult] = useState<TriageResult | null>(null);
  const [slot, setSlot] = useState<string | null>(null);
  const patient = s.patients.find((p) => p.id === patientId)!;

  const register = (e: React.FormEvent) => {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (form.name.trim().split(/\s+/).length < 2) err.name = 'Enter first and last name.';
    if (!/^0\d{2}\s?\d{3}\s?\d{3,4}$/.test(form.phone.trim())) err.phone = 'Use a Ghana number such as 024 123 4567.';
    if (!form.dob || new Date(form.dob) > new Date()) err.dob = 'Enter a valid date of birth.';
    const km = Number(form.distanceKm);
    if (!(km > 0 && km < 200)) err.distanceKm = 'Distance must be between 0 and 200 km.';
    setErrors(err);
    if (Object.keys(err).length) { notify('error', 'Please correct the highlighted fields'); return; }
    const p: Patient = { id: uid('P'), name: form.name.trim(), sex: form.sex as 'M' | 'F', dob: form.dob, phone: form.phone.trim(), priorNoShows: 0, distanceKm: km, smsOptIn: form.smsOptIn };
    update((st) => ({ ...st, patients: [...st.patients, p] }), { actor: p.name, action: 'Registered as a new patient' });
    setPatientId(p.id); setMode('existing');
    notify('success', 'Patient registered', `${p.name} can now complete a symptom check.`);
  };

  const ageNow = age(patient.dob);
  const ageGroup = ageNow < 5 ? 'child' : ageNow >= 65 ? 'elderly' : 'adult';
  const assess = () => {
    if (!input.symptoms.length && !input.redFlags.length) { notify('error', 'Select at least one symptom'); return; }
    const r = triage({ ...input, ageGroup });
    setResult(r); setSlot(null);
  };

  const slots = useMemo(() => {
    if (!result) return [];
    const out: { iso: string; lead: number; rain: number }[] = [];
    const now = new Date();
    for (const day of [0, 1, 3, 7]) {
      for (const h of [8, 9, 10, 11, 13, 14, 15]) {
        const d = new Date(); d.setDate(d.getDate() + day); d.setHours(h, 30, 0, 0);
        if (d <= now) continue;
        if (s.appointments.some((a) => a.clinic === result.clinic && a.slot === d.toISOString())) continue;
        out.push({ iso: d.toISOString(), lead: day, rain: day === 1 || day === 7 ? 1 : 0 });
        if (out.filter((o) => o.lead === day).length >= 2) break;
      }
    }
    return out.slice(0, 6);
  }, [result, s.appointments]);

  const chosen = slots.find((x) => x.iso === slot);
  const risk = chosen && result ? noShow({
    lead_days: chosen.lead, prior_no_shows: patient.priorNoShows, distance_km: patient.distanceKm,
    sms_opt_in: patient.smsOptIn ? 1 : 0, specialist_clinic: result.clinic === 'General OPD' ? 0 : 1, rain_forecast: chosen.rain,
  }) : null;

  const book = () => {
    if (!result || !chosen || !risk) return;
    const a: Appointment = {
      id: uid('A'), patientId: patient.id, clinic: result.clinic, doctor: DOCTORS[result.clinic], slot: chosen.iso, status: 'Booked',
      triage: { ...input, ageGroup }, aiUrgency: result.urgency, aiClinic: result.clinic, aiRules: result.rules, noShowProb: risk.p, reminders: risk.remind ? 2 : 0,
    };
    update((st) => ({ ...st, appointments: [...st.appointments, a] }), { actor: patient.name, action: `Booked ${result.clinic} for ${fmtSlot(chosen.iso)} (AI: ${result.urgency}, no-show risk ${Math.round(risk.p * 100)}%)` });
    notify('success', 'Appointment booked', risk.remind ? 'Two SMS reminders scheduled because no-show risk is elevated.' : `See you ${fmtSlot(chosen.iso)}.`);
    setResult(null); setSlot(null); setInput({ symptoms: [], redFlags: [], days: 2, ageGroup: 'adult' });
  };

  const toggle = (key: 'symptoms' | 'redFlags', id: string) =>
    setInput((i) => ({ ...i, [key]: i[key].includes(id) ? i[key].filter((x) => x !== id) : [...i[key], id] }));
  const myLabs = s.labs.filter((l) => l.patientId === patient.id);
  const myAppts = s.appointments.filter((a) => a.patientId === patient.id);

  return (
    <div className="demo-grid demo-grid--patient">
      <Panel title="1 · Patient" className="span-2">
        <div className="seg" role="radiogroup" aria-label="Patient">
          <button role="radio" aria-checked={mode === 'existing'} className={mode === 'existing' ? 'is-active' : ''} onClick={() => setMode('existing')}>Existing patient</button>
          <button role="radio" aria-checked={mode === 'new'} className={mode === 'new' ? 'is-active' : ''} onClick={() => setMode('new')}>Register new patient</button>
        </div>
        {mode === 'existing' ? (
          <div className="form-row">
            <label className="field"><span>Signed in as</span>
              <select value={patientId} onChange={(e) => { setPatientId(e.target.value); setResult(null); }}>
                {s.patients.map((p) => <option key={p.id} value={p.id}>{p.name} · {age(p.dob)} yrs</option>)}
              </select>
            </label>
            <dl className="mini-facts">
              <div><dt>Age group</dt><dd>{ageGroup}</dd></div>
              <div><dt>Distance</dt><dd>{patient.distanceKm} km</dd></div>
              <div><dt>Past no-shows</dt><dd>{patient.priorNoShows}</dd></div>
              <div><dt>SMS reminders</dt><dd>{patient.smsOptIn ? 'On' : 'Off'}</dd></div>
            </dl>
          </div>
        ) : (
          <form className="form-grid" onSubmit={register} noValidate>
            <label className="field"><span>Full name</span><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} aria-invalid={!!errors.name} placeholder="e.g. Akosua Darko" />{errors.name && <em className="field-error">{errors.name}</em>}</label>
            <label className="field"><span>Phone</span><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} aria-invalid={!!errors.phone} placeholder="024 123 4567" />{errors.phone && <em className="field-error">{errors.phone}</em>}</label>
            <label className="field"><span>Date of birth</span><input type="date" value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} aria-invalid={!!errors.dob} />{errors.dob && <em className="field-error">{errors.dob}</em>}</label>
            <label className="field"><span>Sex</span><select value={form.sex} onChange={(e) => setForm({ ...form, sex: e.target.value })}><option value="F">Female</option><option value="M">Male</option></select></label>
            <label className="field"><span>Distance to hospital (km)</span><input inputMode="decimal" value={form.distanceKm} onChange={(e) => setForm({ ...form, distanceKm: e.target.value })} aria-invalid={!!errors.distanceKm} />{errors.distanceKm && <em className="field-error">{errors.distanceKm}</em>}</label>
            <label className="check"><input type="checkbox" checked={form.smsOptIn} onChange={(e) => setForm({ ...form, smsOptIn: e.target.checked })} /> Send me SMS reminders</label>
            <button className="btn btn--primary" type="submit">Register patient</button>
          </form>
        )}
      </Panel>

      <Panel title="2 · Symptom check" actions={<AiBadge kind="rules" />}>
        <fieldset className="check-grid">
          <legend>Symptoms</legend>
          {SYMPTOMS.map((sy) => (
            <label key={sy.id} className="check"><input type="checkbox" checked={input.symptoms.includes(sy.id)} onChange={() => toggle('symptoms', sy.id)} /> {sy.label}</label>
          ))}
        </fieldset>
        <fieldset className="check-grid check-grid--flags">
          <legend><LuTriangleAlert aria-hidden="true" /> Danger signs</legend>
          {RED_FLAGS.map((f) => (
            <label key={f.id} className="check"><input type="checkbox" checked={input.redFlags.includes(f.id)} onChange={() => toggle('redFlags', f.id)} /> {f.label}</label>
          ))}
        </fieldset>
        <div className="form-row">
          <label className="field"><span>For how many days?</span><input type="number" min={0} max={60} value={input.days} onChange={(e) => setInput({ ...input, days: Math.max(0, Number(e.target.value)) })} /></label>
          <label className="field"><span>Temperature °C (optional)</span><input type="number" step="0.1" min={34} max={43} value={input.temperature ?? ''} onChange={(e) => setInput({ ...input, temperature: e.target.value ? Number(e.target.value) : undefined })} /></label>
        </div>
        <button className="btn btn--primary" onClick={assess}>Assess my symptoms</button>
      </Panel>

      <Panel title="3 · Result and booking" actions={result && <AiBadge kind="trained" />}>
        {!result ? (
          <div className="empty-inline"><LuCalendarClock aria-hidden="true" /><p>Complete the symptom check to see your urgency level and available slots.</p></div>
        ) : (
          <div className="result">
            <div className="result__head" style={{ ['--tone' as string]: URGENCY_TONE[result.urgency] }}>
              <span>Suggested urgency</span><strong>{result.urgency}</strong><span>{result.clinic}</span>
            </div>
            {result.urgency === 'Emergency' && <p className="alert alert--danger"><LuTriangleAlert aria-hidden="true" /> Go to the Emergency Unit now or call 112. Do not wait for a booking.</p>}
            <details className="why"><summary>Why this result? ({result.rules.length} rules)</summary><ol>{result.rules.map((r) => <li key={r}>{r}</li>)}</ol></details>
            <HumanReview>This is not a diagnosis. A triage nurse confirms your urgency level when you arrive.</HumanReview>
            {result.urgency !== 'Emergency' && (
              <>
                <h4>Choose a slot</h4>
                <div className="slot-grid">
                  {slots.map((sl) => (
                    <button key={sl.iso} className={`slot${slot === sl.iso ? ' is-active' : ''}`} onClick={() => setSlot(sl.iso)} aria-pressed={slot === sl.iso}>
                      {fmtSlot(sl.iso)}{sl.rain ? <small>rain forecast</small> : null}
                    </button>
                  ))}
                </div>
                {risk && (
                  <div className="risk">
                    <div className="risk__row"><span>No-show risk for this slot</span><strong>{Math.round(risk.p * 100)}% · {risk.band}</strong></div>
                    <Meter value={risk.p} label="No-show probability" tone={risk.p >= 0.35 ? '#f2a03d' : '#3fbf7f'} />
                    <ul className="contrib">{risk.contributions.slice(0, 3).map((c) => <li key={c.feature}>{c.feature.replace(/_/g, ' ')} = {c.value} <b>{Math.abs(c.effect) < 0.005 ? 'does not change' : c.effect > 0 ? 'raises' : 'lowers'}</b> risk</li>)}</ul>
                    <p className="model-card">{NOSHOW_MODEL.algorithm} · trained on {NOSHOW_MODEL.training.rows.toLocaleString()} sample bookings · test accuracy {Math.round(NOSHOW_MODEL.metrics.accuracy * 100)}%, AUC {NOSHOW_MODEL.metrics.auc}</p>
                    <button className="btn btn--primary" onClick={book}><LuCheck aria-hidden="true" /> Confirm booking</button>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </Panel>

      <Panel title="My appointments & lab results" className="span-2">
        <div className="two-col">
          <ul className="list-rows">
            {myAppts.length === 0 && <li className="muted">No appointments yet.</li>}
            {myAppts.map((a) => <li key={a.id}><strong>{fmtSlot(a.slot)}</strong><span>{a.clinic} · {a.status}</span><UrgencyTag u={a.finalUrgency ?? a.aiUrgency} ai={!a.finalUrgency} /></li>)}
          </ul>
          <ul className="list-rows">
            {myLabs.length === 0 && <li className="muted">No lab results.</li>}
            {myLabs.map((l) => (
              <li key={l.id} className="list-rows__block"><strong><LuFileText aria-hidden="true" /> {l.panel}</strong>
                {l.status === 'Released' ? <p>{l.approvedText}<br /><small className="muted">Approved by {l.approvedBy}</small></p> : <p className="muted">Awaiting your doctor’s review before release.</p>}
              </li>
            ))}
          </ul>
        </div>
      </Panel>
    </div>
  );
};

// ------------------------------------------------------------------ Doctor
const DoctorView = ({ s, update, notify }: Ctx) => {
  const [clinic, setClinic] = useState<string>('All clinics');
  const [active, setActive] = useState<string | null>(null);
  const queue = s.appointments
    .filter((a) => a.status !== 'Completed' && a.status !== 'Missed' && (clinic === 'All clinics' || a.clinic === clinic))
    .sort((a, b) => URGENCY_ORDER[a.finalUrgency ?? a.aiUrgency] - URGENCY_ORDER[b.finalUrgency ?? b.aiUrgency] || a.slot.localeCompare(b.slot));
  const name = (id: string) => s.patients.find((p) => p.id === id)?.name ?? id;

  const review = (a: Appointment, u: Urgency) => {
    update((st) => ({ ...st, appointments: st.appointments.map((x) => (x.id === a.id ? { ...x, finalUrgency: u, reviewedBy: a.doctor } : x)) }),
      { actor: a.doctor, action: `${u === a.aiUrgency ? 'Confirmed' : `Overrode AI (${a.aiUrgency} →`} ${u}${u === a.aiUrgency ? '' : ')'} for ${name(a.patientId)}` });
    notify('success', u === a.aiUrgency ? 'Triage confirmed' : 'Triage overridden', `${name(a.patientId)} is now ${u}.`);
  };
  const current = s.appointments.find((a) => a.id === active);

  return (
    <div className="demo-grid">
      <Panel title="Prioritised queue" className="span-2" actions={
        <label className="field field--inline"><span>Clinic</span>
          <select value={clinic} onChange={(e) => setClinic(e.target.value)}><option>All clinics</option>{CLINICS.map((c) => <option key={c}>{c}</option>)}</select>
        </label>}>
        {queue.length === 0 ? <div className="empty-inline"><LuCheck aria-hidden="true" /><p>No patients waiting in this clinic.</p></div> : (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>#</th><th>Patient</th><th>Slot</th><th>Symptoms</th><th>AI triage</th><th>Confirmed</th><th aria-label="Actions" /></tr></thead>
              <tbody>
                {queue.map((a, i) => {
                  const p = s.patients.find((x) => x.id === a.patientId)!;
                  return (
                    <tr key={a.id} className={active === a.id ? 'is-active' : undefined}>
                      <td>{i + 1}</td>
                      <td><strong>{p.name}</strong><br /><small className="muted">{age(p.dob)} yrs · {a.clinic}</small></td>
                      <td>{fmtSlot(a.slot)}</td>
                      <td className="small">{[...a.triage.redFlags.map((f) => '⚠ ' + (RED_FLAGS.find((r) => r.id === f)?.label.split(' ').slice(0, 3).join(' '))), ...a.triage.symptoms.map((x) => SYMPTOMS.find((y) => y.id === x)?.label.split(' ')[0])].join(', ')}</td>
                      <td><UrgencyTag u={a.aiUrgency} /><details className="why why--sm"><summary>rules</summary><ol>{a.aiRules.map((r) => <li key={r}>{r}</li>)}</ol></details></td>
                      <td>{a.finalUrgency ? <><UrgencyTag u={a.finalUrgency} /><br /><small className="muted">{a.reviewedBy}</small></> : (
                        <div className="btn-row">
                          <button className="btn btn--sm btn--primary" onClick={() => review(a, a.aiUrgency)}>Confirm</button>
                          <select aria-label={`Override urgency for ${p.name}`} value="" onChange={(e) => e.target.value && review(a, e.target.value as Urgency)}>
                            <option value="">Override…</option>{(['Emergency', 'Urgent', 'Routine'] as Urgency[]).filter((u) => u !== a.aiUrgency).map((u) => <option key={u}>{u}</option>)}
                          </select>
                        </div>)}
                      </td>
                      <td><button className="btn btn--sm btn--ghost" disabled={!a.finalUrgency} title={a.finalUrgency ? undefined : 'Confirm triage first'} onClick={() => setActive(a.id)}>Consult</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <HumanReview>The AI level only orders the queue after a clinician confirms or overrides it. Unconfirmed Emergency cases are flagged on the admin dashboard.</HumanReview>
      </Panel>
      {current ? <Consultation key={current.id} a={current} s={s} update={update} notify={notify} onDone={() => setActive(null)} /> : (
        <Panel title="Consultation"><div className="empty-inline"><LuStethoscope aria-hidden="true" /><p>Confirm a patient’s triage, then choose <b>Consult</b> to record a diagnosis and prescription.</p></div></Panel>
      )}
      <LabReview s={s} update={update} notify={notify} />
    </div>
  );
};

const Consultation = ({ a, s, update, notify, onDone }: Ctx & { a: Appointment; onDone: () => void }) => {
  const p = s.patients.find((x) => x.id === a.patientId)!;
  const [diagnosis, setDiagnosis] = useState('');
  const [items, setItems] = useState<{ drugId: string; dosage: string; qty: number }[]>([]);
  const [draft, setDraft] = useState({ drugId: s.drugs[0].id, dosage: '', qty: 1 });
  const allergyHit = (drugId: string) => p.allergies && /penicillin/i.test(p.allergies) && /amoxicillin/i.test(s.drugs.find((d) => d.id === drugId)?.name ?? '');
  const add = () => {
    if (!draft.dosage.trim() || draft.qty < 1) { notify('error', 'Enter a dosage and quantity'); return; }
    if (allergyHit(draft.drugId)) { notify('error', 'Allergy alert', `${p.name} is allergic to penicillin; amoxicillin is a penicillin.`); return; }
    setItems([...items, draft]); setDraft({ ...draft, dosage: '', qty: 1 });
  };
  const finish = () => {
    if (diagnosis.trim().length < 3) { notify('error', 'Record a diagnosis before completing'); return; }
    update((st) => ({
      ...st,
      appointments: st.appointments.map((x) => (x.id === a.id ? { ...x, status: 'Completed' } : x)),
      prescriptions: items.length ? [...st.prescriptions, { id: uid('RX'), apptId: a.id, patientId: p.id, doctor: a.doctor, items, status: 'Pending', issuedAt: new Date().toISOString(), diagnosis }] : st.prescriptions,
    }), { actor: a.doctor, action: `Completed consultation for ${p.name}${items.length ? ` and sent ${items.length}-item e-prescription to pharmacy` : ''}` });
    notify('success', 'Consultation saved', items.length ? 'E-prescription sent to the pharmacy queue.' : 'No prescription issued.');
    onDone();
  };
  return (
    <Panel title={`Consultation · ${p.name}`} actions={<button className="btn btn--sm btn--ghost" onClick={onDone}>Close</button>}>
      {p.allergies && <p className="alert alert--warn"><LuTriangleAlert aria-hidden="true" /> Allergy: {p.allergies}</p>}
      <label className="field"><span>Diagnosis</span><input value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} placeholder="e.g. Uncomplicated malaria" /></label>
      <h4>E-prescription</h4>
      <div className="form-row form-row--rx">
        <label className="field"><span>Drug</span><select value={draft.drugId} onChange={(e) => setDraft({ ...draft, drugId: e.target.value })}>{s.drugs.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
        <label className="field"><span>Dosage</span><input value={draft.dosage} onChange={(e) => setDraft({ ...draft, dosage: e.target.value })} placeholder="1 tab twice daily × 3 days" /></label>
        <label className="field"><span>Qty</span><input type="number" min={1} value={draft.qty} onChange={(e) => setDraft({ ...draft, qty: Number(e.target.value) })} /></label>
        <button className="btn btn--ghost" onClick={add}>Add</button>
      </div>
      <ul className="list-rows">{items.map((it, i) => <li key={i}><strong>{s.drugs.find((d) => d.id === it.drugId)?.name}</strong><span>{it.dosage} · qty {it.qty}</span><button className="btn btn--sm btn--ghost" onClick={() => setItems(items.filter((_, j) => j !== i))}>Remove</button></li>)}</ul>
      <button className="btn btn--primary" onClick={finish}><LuCheck aria-hidden="true" /> Complete consultation</button>
    </Panel>
  );
};

const LabReview = ({ s, update, notify }: Ctx) => {
  const pending = s.labs.filter((l) => l.status === 'Awaiting review');
  const [sel, setSel] = useState(pending[0]?.id ?? '');
  const lab = s.labs.find((l) => l.id === sel && l.status === 'Awaiting review') ?? pending[0];
  const patient = lab ? s.patients.find((p) => p.id === lab.patientId)! : null;
  const exp = lab && patient ? explainLabs(lab.panel, lab.values, patient.sex) : null;
  const [text, setText] = useState('');
  const [shownFor, setShownFor] = useState('');
  if (lab && exp && shownFor !== lab.id) { setShownFor(lab.id); setText(exp.summary); }
  const approve = () => {
    if (!lab || !patient) return;
    update((st) => ({ ...st, labs: st.labs.map((l) => (l.id === lab.id ? { ...l, status: 'Released', approvedText: text, approvedBy: 'Dr. Esi Owusu' } : l)) }),
      { actor: 'Dr. Esi Owusu', action: `Approved and released ${lab.panel} explanation to ${patient.name}` });
    notify('success', 'Lab summary released', `${patient.name} can now read it in the patient portal.`);
  };
  return (
    <Panel title="Lab results awaiting approval" actions={<AiBadge kind="llm-optional" />}>
      {!lab || !exp || !patient ? <div className="empty-inline"><LuCheck aria-hidden="true" /><p>No lab results awaiting review.</p></div> : (
        <>
          {pending.length > 1 && <label className="field"><span>Result</span><select value={lab.id} onChange={(e) => setSel(e.target.value)}>{pending.map((l) => <option key={l.id} value={l.id}>{l.panel} · {s.patients.find((p) => p.id === l.patientId)?.name}</option>)}</select></label>}
          <p className="muted">{patient.name} · {lab.panel}</p>
          <table className="data-table data-table--compact">
            <thead><tr><th>Test</th><th>Value</th><th>Range</th><th>Status</th></tr></thead>
            <tbody>{exp.lines.map((l) => <tr key={l.test}><td>{l.test}</td><td>{l.value} {l.unit}</td><td>{l.range}</td><td><span className="status-tag" style={{ ['--tone' as string]: l.status === 'normal' ? '#3fbf7f' : '#f2a03d' }}>{l.status}</span></td></tr>)}</tbody>
          </table>
          <label className="field"><span>Draft explanation (edit before approving)</span><textarea rows={6} value={text} onChange={(e) => setText(e.target.value)} /></label>
          <HumanReview>Nothing reaches the patient until a doctor approves this text.</HumanReview>
          <button className="btn btn--primary" onClick={approve}><LuCheck aria-hidden="true" /> Approve & release</button>
        </>
      )}
    </Panel>
  );
};

// ------------------------------------------------------------------ Pharmacy
const PharmacyView = ({ s, update, notify }: Ctx) => {
  const fc = useForecasts(s);
  const [drugId, setDrugId] = useState(s.drugs[0].id);
  const [ordering, setOrdering] = useState<string | null>(null);
  const sel = fc.find((x) => x.drug.id === drugId)!;
  const labels = monthLabels();
  const next = new Date(); const nextLabel = next.toLocaleString([], { month: 'short', year: '2-digit' });
  const pending = s.prescriptions.filter((r) => r.status === 'Pending');

  const dispense = (rxId: string) => {
    const rx = s.prescriptions.find((r) => r.id === rxId)!;
    const short = rx.items.find((it) => (s.drugs.find((d) => d.id === it.drugId)?.stock ?? 0) < it.qty);
    if (short) { notify('error', 'Insufficient stock', `${s.drugs.find((d) => d.id === short.drugId)?.name} cannot cover quantity ${short.qty}.`); return; }
    update((st) => ({
      ...st,
      prescriptions: st.prescriptions.map((r) => (r.id === rxId ? { ...r, status: 'Dispensed' } : r)),
      drugs: st.drugs.map((d) => { const it = rx.items.find((i) => i.drugId === d.id); return it ? { ...d, stock: d.stock - it.qty } : d; }),
    }), { actor: 'Pharm. Kojo Asare', action: `Verified and dispensed ${rx.id} for ${s.patients.find((p) => p.id === rx.patientId)?.name}` });
    notify('success', 'Dispensed', 'Stock levels updated.');
  };
  const order = (id: string, qty: number) => {
    update((st) => ({ ...st, orders: [...st.orders, { id: uid('PO'), drugId: id, qty, at: new Date().toISOString() }], drugs: st.drugs.map((d) => (d.id === id ? { ...d, stock: d.stock + qty } : d)) }),
      { actor: 'Pharm. Kojo Asare', action: `Approved purchase order for ${qty} × ${s.drugs.find((d) => d.id === id)?.name} (received into stock)` });
    notify('success', 'Purchase order approved', `${qty} units added to stock for this demo.`);
    setOrdering(null);
  };

  return (
    <div className="demo-grid">
      <Panel title="Prescriptions to verify" className="span-2">
        {pending.length === 0 ? <div className="empty-inline"><LuCheck aria-hidden="true" /><p>All prescriptions dispensed. Complete a consultation in the Doctor view to send one here.</p></div> : (
          <ul className="list-rows">
            {pending.map((r) => (
              <li key={r.id} className="list-rows__block">
                <strong>{r.id} · {s.patients.find((p) => p.id === r.patientId)?.name}</strong>
                <span>{r.diagnosis} · {r.doctor}</span>
                <span>{r.items.map((it) => `${s.drugs.find((d) => d.id === it.drugId)?.name} — ${it.dosage} (qty ${it.qty})`).join('; ')}</span>
                <button className="btn btn--sm btn--primary" onClick={() => dispense(r.id)}><LuCheck aria-hidden="true" /> Verify & dispense</button>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      <Panel title="Inventory and 30-day forecast" className="span-2" actions={<AiBadge kind="trained" />}>
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Drug</th><th>Stock</th><th>Forecast next 30 days</th><th>Hold-out error</th><th>Status</th><th aria-label="Actions" /></tr></thead>
            <tbody>
              {fc.map(({ drug, f, reorder }) => (
                <tr key={drug.id} className={drug.id === drugId ? 'is-active' : undefined}>
                  <td><button className="link-btn" onClick={() => setDrugId(drug.id)}>{drug.name}</button><br /><small className="muted">{drug.form}</small></td>
                  <td>{drug.stock}</td>
                  <td>{f.next} <small className="muted">({f.low}–{f.high})</small></td>
                  <td>{Math.round(f.mape * 100)}%</td>
                  <td>{reorder ? <span className="status-tag" style={{ ['--tone' as string]: '#f2a03d' }}>Reorder {reorder}</span> : <span className="status-tag" style={{ ['--tone' as string]: '#3fbf7f' }}>Covered</span>}</td>
                  <td>{reorder > 0 && (ordering === drug.id ? (
                    <span className="confirm-inline">Approve {reorder}? <button className="btn btn--sm btn--primary" onClick={() => order(drug.id, reorder)}>Approve</button><button className="btn btn--sm btn--ghost" onClick={() => setOrdering(null)}>Cancel</button></span>
                  ) : <button className="btn btn--sm btn--ghost" onClick={() => setOrdering(drug.id)}><LuPackagePlus aria-hidden="true" /> Order</button>)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="forecast-box">
          <div>
            <h4>{sel.drug.name}</h4>
            <p className="muted small">Holt-Winters model fitted to 24 months of dispensing (α {sel.f.params.alpha}, β {sel.f.params.beta}, γ {sel.f.params.gamma}). Whisker = 80% prediction interval. Dashed = model fit.</p>
          </div>
          <ForecastChart label={`Monthly demand for ${sel.drug.name}`} history={sel.drug.history} fitted={sel.f.fitted} labels={labels}
            forecast={{ label: nextLabel, value: sel.f.next, low: sel.f.low, high: sel.f.high }} />
        </div>
        <HumanReview>The pharmacist approves every purchase order; the model only recommends quantities.</HumanReview>
      </Panel>
    </div>
  );
};
