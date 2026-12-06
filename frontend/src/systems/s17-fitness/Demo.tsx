import React, { useEffect, useMemo, useState } from 'react';
import { LuDumbbell, LuUsers, LuChartBar, LuPlay, LuCheck, LuTriangleAlert, LuPhone } from 'react-icons/lu';
import { useDemoState } from '../../core/demoStore';
import { useToast } from '../../core/toast';
import { AiBadge, AuditLog, DemoShell, HumanReview, Kpi, Panel } from '../../components/demo';
import { BarChart, Meter } from '../../components/charts';
import { modelCard } from '../model';
import { assessFitness, type AssessmentInput } from './ai';
import { CHURN_MODEL, CLIPS, HOURS, angles, churnDrivers, churnRisk, crowdForecast, cue, detectJoints, frameSvg, mealPlan, nextLoad, nutrition, poseAt, quietTimes, segmentReps, type Profile } from './ai';
import { seedGym, type GymState } from './seed';

type Ctx = { s: GymState; update: ReturnType<typeof useDemoState<GymState>>['update']; notify: ReturnType<typeof useToast>['notify'] };
const pct = (x: number) => `${Math.round(x * 100)}%`;
const svgUrl = (svg: string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
const hh = (h: number) => `${String(h).padStart(2, '0')}:00`;
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function FitnessDemo({ presenter, slide, initialRole }: { presenter?: boolean; slide?: string; initialRole?: string }) {
  const { state: s, update, reset } = useDemoState<GymState>('17', seedGym);
  const { notify } = useToast();
  const [role, setRole] = useState(initialRole ?? 'member');
  const ctx: Ctx = { s, update, notify };
  return (
    <DemoShell systemNum="17" title="Gym & Fitness" presenter={presenter} slide={slide} role={role} setRole={setRole}
      onReset={() => { reset(); notify('info', 'Demo reset', 'Plans, logs and members restored.'); }}
      roles={[
        { id: 'member', label: 'Gym member', icon: <LuDumbbell /> },
        { id: 'trainer', label: 'Personal trainer', icon: <LuUsers /> },
        { id: 'manager', label: 'Gym manager', icon: <LuChartBar /> },
      ]}>
      {role === 'member' && <MemberView {...ctx} />}
      {role === 'trainer' && <TrainerView {...ctx} />}
      {role === 'manager' && <ManagerView {...ctx} />}
    </DemoShell>
  );
}

// ------------------------------------------------------------------ Member
const FormCheck = ({ s, update, notify }: Ctx) => {
  const [clipId, setClipId] = useState(CLIPS[0].id);
  const clip = CLIPS.find((c) => c.id === clipId)!;
  const frames = useMemo(() => Array.from({ length: clip.frames }, (_, f) => frameSvg(poseAt(clip, f))), [clip]);
  const [frame, setFrame] = useState(0);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ReturnType<typeof segmentReps> | null>(null);
  useEffect(() => { const t = setInterval(() => setFrame((f) => (f + 1) % frames.length), 90); return () => clearInterval(t); }, [frames]);
  const analyse = async () => {
    setBusy(true); setResult(null);
    try {
      const series = [];
      for (const f of frames) series.push(angles(await detectJoints(f)));
      const reps = segmentReps(series);
      setResult(reps);
      const issues = [...new Set(reps.flatMap((r) => r.issues.map((i) => i.split(':')[0].split(' ')[0])))];
      update((x) => ({ ...x, me: { ...x.me, reports: [...x.me.reports, { clip: clip.label, reps: reps.length, good: reps.filter((r) => r.ok).length, issues, at: new Date().toISOString() }] } }), { actor: s.me.name, action: `Form check (${clip.label}): ${reps.filter((r) => r.ok).length}/${reps.length} good reps` });
      notify('success', `${reps.length} reps analysed`, `${reps.filter((r) => r.ok).length} with good form · shared with your trainer`);
    } catch (e) { notify('error', 'Could not analyse video', e instanceof Error ? e.message : ''); } finally { setBusy(false); }
  };
  return (
    <Panel title="Squat form check" className="span-2" actions={<AiBadge kind="rules" />}>
      <div className="chip-row">{CLIPS.map((c) => <button key={c.id} className={`chip${c.id === clipId ? ' is-active' : ''}`} onClick={() => { setClipId(c.id); setResult(null); }}>{c.label}</button>)}</div>
      <div className="form-check">
        <img src={svgUrl(frames[frame])} alt={`${clip.label} video frame ${frame + 1}`} width={160} height={200} className="form-check__video" />
        <div>
          <button className="btn btn--primary" onClick={analyse} disabled={busy}><LuPlay aria-hidden="true" /> {busy ? 'Analysing frames…' : `Analyse ${clip.frames} frames`}</button>
          {result && (
            <>
              <ul className="list-rows" style={{ marginTop: 10 }}>{result.map((r, i) => (
                <li key={i} className="list-rows__block"><strong>{r.ok ? <LuCheck aria-hidden="true" /> : <LuTriangleAlert aria-hidden="true" />} Rep {i + 1}: knee {Math.round(r.minKnee)}° · lean {Math.round(r.maxLean)}°</strong>{r.issues.map((x) => <span key={x} className="small">{x}</span>)}</li>
              ))}</ul>
              <p className={`alert ${result.every((r) => r.ok) ? 'alert--ok' : 'alert--warn'}`} style={{ marginTop: 8 }}>{cue(result.flatMap((r) => r.issues))}</p>
            </>
          )}
          <p className="model-card">Joints found from coloured markers in each frame’s pixels; depth needs knee &lt; 100°, lean must stay under 50°. Coaching guidance only: stop if anything hurts.</p>
        </div>
      </div>
    </Panel>
  );
};

const MemberView = (ctx: Ctx) => {
  const { s, update, notify } = ctx;
  const ex = s.me.exercises;
  const [reps, setReps] = useState<Record<string, string[]>>(() => Object.fromEntries(ex.map((e) => [e.name, Array(e.sets).fill(String(e.reps))])));
  const [rpe, setRpe] = useState<Record<string, number>>(() => Object.fromEntries(ex.map((e) => [e.name, 7])));
  const [changes, setChanges] = useState<string[] | null>(null);
  const log = (e: React.FormEvent) => {
    e.preventDefault();
    const bad = ex.find((x) => (reps[x.name] ?? []).some((r) => !(Number(r) >= 0 && Number(r) <= 30)));
    if (bad) { notify('error', 'Check the reps', `${bad.name}: 0–30 reps per set`); return; }
    const res = ex.map((x) => ({ x, n: nextLoad(x, (reps[x.name] ?? []).map(Number), rpe[x.name]) }));
    const lines = res.map(({ x, n }) => `${x.name} ${x.load} kg → ${n.load} kg (${n.why})`);
    update((st) => ({ ...st, me: { ...st.me, exercises: res.map(({ x, n }) => ({ ...x, load: n.load })), logs: [...st.me.logs, { at: new Date().toISOString(), lines }] } }), { actor: s.me.name, action: `Logged session; next loads: ${lines.join('; ')}` });
    setChanges(lines);
    setReps(Object.fromEntries(res.map(({ x }) => [x.name, Array(x.sets).fill(String(x.reps))])));
    notify('success', 'Session logged', 'Next session updated.');
  };
  const wd = new Date().getDay();
  const fc = crowdForecast(s.history, wd);
  const quiet = quietTimes(fc);
  return (
    <div className="demo-grid">
      <Panel title={`Today’s session · ${s.me.name}`} className="span-2" actions={<AiBadge kind="rules" />}>
        <form onSubmit={log}>
          <div className="table-wrap"><table className="data-table data-table--compact">
            <thead><tr><th>Exercise</th><th>Target</th>{[1, 2, 3].map((n) => <th key={n}>Set {n} reps</th>)}<th>Effort (RPE)</th></tr></thead>
            <tbody>{ex.map((x) => (
              <tr key={x.name}><td>{x.name}</td><td>{x.sets}×{x.reps} @ <b>{x.load} kg</b></td>
                {Array.from({ length: x.sets }, (_, i) => <td key={i}><input className="inline-input" style={{ width: 56 }} inputMode="numeric" aria-label={`${x.name} set ${i + 1} reps`} value={reps[x.name]?.[i] ?? ''} onChange={(e) => setReps({ ...reps, [x.name]: (reps[x.name] ?? []).map((r, j) => (j === i ? e.target.value : r)) })} /></td>)}
                <td><select aria-label={`${x.name} RPE`} value={rpe[x.name]} onChange={(e) => setRpe({ ...rpe, [x.name]: Number(e.target.value) })}>{[6, 7, 8, 9, 10].map((n) => <option key={n}>{n}</option>)}</select></td></tr>
            ))}</tbody>
          </table></div>
          <button className="btn btn--primary" type="submit" style={{ marginTop: 8 }}>Log session</button>
        </form>
        {changes && <ul className="list-rows" style={{ marginTop: 10 }}>{changes.map((c) => <li key={c}><span>{c}</span></li>)}</ul>}
      </Panel>
      <FormCheck {...ctx} />
      <Panel title={`Crowd forecast · ${DAYS[wd]} (capacity ${s.capacity})`} className="span-2" actions={<AiBadge kind="rules" />}>
        <BarChart label="Expected people in the gym by hour" height={170} data={fc.map((v, i) => ({ label: String(HOURS[i]), value: v, color: v / s.capacity >= 0.75 ? '#ef4f6b' : v / s.capacity >= 0.5 ? '#f2a03d' : '#3fbf7f' }))} />
        <p>Quietest times today: <b>{quiet.map((q) => `${hh(q.h)} (${q.v})`).join(', ')}</b></p>
        <p className="model-card">Average of the same weekday and hour over the last 4 weeks of check-ins.</p>
      </Panel>
    </div>
  );
};

// ------------------------------------------------------------------ Trainer
const TrainerView = ({ s, update, notify }: Ctx) => {
  const [p, setP] = useState<Profile>(s.me.profile);
  const [f, setF] = useState({ age: String(p.age), heightCm: String(p.heightCm), weightKg: String(p.weightKg) });
  const n = nutrition(p);
  const meals = mealPlan(n.kcal);
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const age = Number(f.age), h = Number(f.heightCm), w = Number(f.weightKg);
    if (!(age >= 16 && age <= 90 && h >= 120 && h <= 220 && w >= 35 && w <= 250)) { notify('error', 'Check the profile', 'Age 16–90, height 120–220 cm, weight 35–250 kg.'); return; }
    const np = { ...p, age, heightCm: h, weightKg: w };
    setP(np);
    const t = nutrition(np);
    update((x) => ({ ...x, me: { ...x.me, profile: np } }), { actor: 'Trainer Selorm', action: `Set targets for ${s.me.name}: ${t.kcal} kcal, ${t.protein} g protein (${np.goal})` });
    notify('success', 'Targets saved', `${t.kcal} kcal · ${t.protein} g protein`);
  };
  return (
    <div className="demo-grid">
      <AssessmentPanel s={s} update={update} notify={notify} />
      <Panel title={`Client · ${s.me.name}`}>
        <h4>Current plan</h4>
        <ul className="list-rows">{s.me.exercises.map((x) => <li key={x.name}><strong>{x.name}</strong><span>{x.sets}×{x.reps} @ {x.load} kg</span></li>)}</ul>
        <h4>Session history</h4>
        {s.me.logs.length === 0 ? <p className="muted small">No sessions logged yet.</p> : <ul className="list-rows">{s.me.logs.slice().reverse().map((l) => <li key={l.at} className="list-rows__block">{l.lines.map((x) => <span key={x} className="small">{x}</span>)}</li>)}</ul>}
        <h4>Form reports</h4>
        {s.me.reports.length === 0 ? <p className="muted small">No form checks yet.</p> : <ul className="list-rows">{s.me.reports.slice().reverse().map((r) => <li key={r.at}><strong>{r.clip}</strong><span>{r.good}/{r.reps} good{r.issues.length ? ` · ${r.issues.join(', ')}` : ''}</span></li>)}</ul>}
      </Panel>
      <Panel title="Nutrition targets" actions={<AiBadge kind="rules" />}>
        <form className="form-grid" onSubmit={save}>
          <label className="field"><span>Sex</span><select value={p.sex} onChange={(e) => setP({ ...p, sex: e.target.value as Profile['sex'] })}><option value="male">Male</option><option value="female">Female</option></select></label>
          <label className="field"><span>Age</span><input inputMode="numeric" value={f.age} onChange={(e) => setF({ ...f, age: e.target.value })} /></label>
          <label className="field"><span>Height (cm)</span><input inputMode="numeric" value={f.heightCm} onChange={(e) => setF({ ...f, heightCm: e.target.value })} /></label>
          <label className="field"><span>Weight (kg)</span><input inputMode="numeric" value={f.weightKg} onChange={(e) => setF({ ...f, weightKg: e.target.value })} /></label>
          <label className="field"><span>Activity</span><select value={p.activity} onChange={(e) => setP({ ...p, activity: Number(e.target.value) as Profile['activity'] })}><option value={1.375}>Light (1–3 days)</option><option value={1.55}>Moderate (3–5 days)</option><option value={1.725}>High (6–7 days)</option></select></label>
          <label className="field"><span>Goal</span><select value={p.goal} onChange={(e) => setP({ ...p, goal: e.target.value as Profile['goal'] })}><option value="lose">Lose fat (moderate)</option><option value="maintain">Maintain</option><option value="gain">Build muscle</option></select></label>
          <button className="btn btn--primary" type="submit">Save targets</button>
        </form>
        <div className="quote-box" style={{ marginTop: 10 }}>
          <div><span>Resting needs (Mifflin–St Jeor)</span><b>{n.bmr} kcal</b></div>
          <div><span>Maintenance</span><b>{n.tdee} kcal</b></div>
          <div className="quote-box__total"><span>Daily target</span><b>{n.kcal} kcal · {n.protein} g protein</b></div>
        </div>
        <h4>Meal ideas (approximate values)</h4>
        <ul className="list-rows">{meals.plan.map((m) => <li key={m.name}><span>{m.name}</span><span className="small">{m.kcal} kcal · {m.protein} g</span></li>)}</ul>
        <p className="small muted">{meals.kcal} kcal from meals; about {Math.max(0, n.kcal - meals.kcal)} kcal from snacks such as fruit, groundnuts or yoghurt.</p>
      </Panel>
    </div>
  );
};

// ------------------------------------------------------------------ Manager
const ManagerView = ({ s, update, notify }: Ctx) => {
  const ranked = s.members.map((m) => ({ m, r: churnRisk(m) })).sort((a, b) => b.r.p - a.r.p);
  const atRisk = ranked.filter((x) => x.r.p >= CHURN_MODEL.threshold!);
  const [action, setAction] = useState<Record<string, string>>({});
  const assign = (id: string) => {
    const m = s.members.find((x) => x.id === id)!; const what = action[id] ?? 'Personal call from a trainer';
    update((x) => ({ ...x, members: x.members.map((y) => (y.id === id ? { ...y, action: { what, by: 'Manager Dzifa' } } : y)) }), { actor: 'Manager Dzifa', action: `Retention action for ${m.name}: ${what}` });
    notify('success', 'Action assigned', `${m.name}: ${what}`);
  };
  const outcome = (id: string, o: string) => update((x) => ({ ...x, members: x.members.map((y) => (y.id === id && y.action ? { ...y, action: { ...y.action, outcome: o } } : y)) }), { actor: 'Manager Dzifa', action: `Outcome for ${s.members.find((m) => m.id === id)!.name}: ${o}` });
  const avg = DAYS.map((_, wd) => crowdForecast(s.history, wd));
  return (
    <div className="demo-grid">
      <div className="kpi-row">
        <Kpi label="Members" value={s.members.length} />
        <Kpi label="At risk (≥ 40%)" value={atRisk.length} tone="#ef4f6b" />
        <Kpi label="Actions assigned" value={s.members.filter((m) => m.action).length} />
        <Kpi label="Avg visits / 30 days" value={(s.members.reduce((t, m) => t + m.visits_last_30d, 0) / s.members.length).toFixed(1)} />
      </div>
      <RegisterMember s={s} update={update} notify={notify} />
      <Panel title="Churn risk (next 60 days)" className="span-2" actions={<AiBadge kind="trained" />}>
        <ul className="list-rows">{ranked.map(({ m, r }) => (
          <li key={m.id} className="list-rows__block">
            <strong>{m.name} · {m.plan} · {pct(r.p)}</strong>
            <Meter value={r.p} label={`${m.name} churn probability`} tone={r.p >= 0.4 ? '#ef4f6b' : r.p >= 0.2 ? '#f2a03d' : '#3fbf7f'} />
            <span className="small">{churnDrivers(m).join(' · ') || 'engaged'}</span>
            {r.p >= CHURN_MODEL.threshold! && (m.action ? (
              <span className="btn-row"><span className="status-tag" style={{ ['--tone' as string]: '#4d8df7' }}>{m.action.what}</span>
                {!m.action.outcome ? ['Renewed', 'Visits resumed', 'No response'].map((o) => <button key={o} className="btn btn--sm btn--ghost" onClick={() => outcome(m.id, o)}>{o}</button>) : <b>{m.action.outcome}</b>}</span>
            ) : (
              <span className="btn-row"><select aria-label={`Retention action for ${m.name}`} value={action[m.id] ?? 'Personal call from a trainer'} onChange={(e) => setAction({ ...action, [m.id]: e.target.value })}>
                <option>Personal call from a trainer</option><option>Free personal training session</option><option>Invite to a beginner class</option><option>Offer to pause membership</option></select>
                <button className="btn btn--sm btn--primary" onClick={() => assign(m.id)}><LuPhone aria-hidden="true" /> Assign</button></span>
            ))}
          </li>
        ))}</ul>
        <p className="model-card">{modelCard(CHURN_MODEL)}</p>
        <HumanReview>Staff choose and carry out every action; the system never sends offers or messages automatically. Scores use attendance behaviour only.</HumanReview>
      </Panel>
      <Panel title="Average crowd by day and hour" className="span-2" actions={<AiBadge kind="rules" />}>
        <div className="table-wrap"><table className="heat">
          <thead><tr><th />{HOURS.map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>{avg.map((row, wd) => <tr key={wd}><th>{DAYS[wd]}</th>{row.map((v, i) => <td key={i} style={{ background: `color-mix(in srgb, #ef4f6b ${Math.round((v / s.capacity) * 100)}%, transparent)` }} title={`${DAYS[wd]} ${hh(HOURS[i])}: ${v}`}>{v}</td>)}</tr>)}</tbody>
        </table></div>
      </Panel>
      <Panel title="Activity log" className="span-2"><AuditLog entries={s.audit} /></Panel>
    </div>
  );
};

// ------------------------------------------------------------------ Fitness assessment (trainer)
const AssessmentPanel = ({ s, update, notify }: Ctx) => {
  const p = s.me.profile;
  const [f, setF] = useState<Record<keyof Omit<AssessmentInput, 'sex' | 'parq'>, string>>({ age: String(p.age), heightCm: String(p.heightCm), weightKg: String(p.weightKg), waistCm: '86', restingHr: '68', pushUps: '22', plankSec: '75', sitReachCm: '24' });
  const [parq, setParq] = useState(false);
  const last = (s.assessments ?? [])[0];
  const LIMITS: Record<keyof typeof f, [number, number, string]> = { age: [16, 90, 'Age'], heightCm: [120, 220, 'Height'], weightKg: [35, 250, 'Weight'], waistCm: [40, 200, 'Waist'], restingHr: [35, 130, 'Resting heart rate'], pushUps: [0, 150, 'Push-ups'], plankSec: [0, 600, 'Plank'], sitReachCm: [-20, 60, 'Sit-and-reach'] };
  const run = (e: React.FormEvent) => {
    e.preventDefault();
    const bad = (Object.keys(LIMITS) as (keyof typeof f)[]).find((k) => { const v = Number(f[k]); return f[k].trim() === '' || !Number.isFinite(v) || v < LIMITS[k][0] || v > LIMITS[k][1]; });
    if (bad) { notify('error', `Check ${LIMITS[bad][2].toLowerCase()}`, `Enter a number between ${LIMITS[bad][0]} and ${LIMITS[bad][1]}.`); return; }
    const input = { sex: p.sex, parq, ...Object.fromEntries(Object.entries(f).map(([k, v]) => [k, Number(v)])) } as AssessmentInput;
    const a = { ...assessFitness(input), at: new Date().toISOString() };
    update((x) => ({ ...x, assessments: [a, ...(x.assessments ?? [])].slice(0, 5), me: a.clearance ? x.me : { ...x.me, exercises: a.plan.filter((q) => q.load > 0) } }),
      { actor: 'Trainer Selorm', action: `Fitness assessment for ${s.me.name}: ${a.level} (${a.points}/12), BMI ${a.bmi}${a.clearance ? ', doctor clearance required before training' : ', starting plan set'}` });
    a.clearance ? notify('info', 'Doctor clearance needed', 'The health questionnaire flagged a risk; no plan is set until a doctor clears training.')
      : notify('success', `Assessment saved: ${a.level}`, 'Starting plan loaded into the client’s sessions.');
  };
  const field = (k: keyof typeof f, label: string, unit = '') => <label className="field"><span>{label}{unit && <small className="muted"> ({unit})</small>}</span><input inputMode="decimal" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>;
  return (
    <Panel title={`Fitness assessment · ${s.me.name}`} className="span-2" actions={<AiBadge kind="rules" />}>
      <form className="form-grid" onSubmit={run} data-assessment>
        {field('age', 'Age')}{field('heightCm', 'Height', 'cm')}{field('weightKg', 'Weight', 'kg')}{field('waistCm', 'Waist', 'cm')}
        {field('restingHr', 'Resting heart rate', 'bpm')}{field('pushUps', 'Push-ups')}{field('plankSec', 'Plank', 's')}{field('sitReachCm', 'Sit-and-reach', 'cm')}
        <label className="check" style={{ gridColumn: '1 / -1' }}><input type="checkbox" checked={parq} onChange={(e) => setParq(e.target.checked)} /> Health questionnaire (PAR-Q): the member answered “yes” to a heart, chest-pain, dizziness or joint question</label>
        <button className="btn btn--primary" type="submit">Score assessment</button>
      </form>
      {last && (
        <div style={{ marginTop: 12 }} data-assessment-result>
          <p><strong>{last.level}</strong> · {last.points} of 12 fitness points · {new Date(last.at).toLocaleDateString()}</p>
          <div className="table-wrap"><table className="data-table data-table--compact">
            <thead><tr><th>Test</th><th>Result</th><th>Rating</th></tr></thead>
            <tbody>{last.lines.map((l) => <tr key={l.test}><td>{l.test}</td><td>{l.value}</td><td>{l.rating}</td></tr>)}</tbody>
          </table></div>
          {last.clearance
            ? <p className="alert alert--warn"><LuTriangleAlert aria-hidden="true" /> Training paused until a doctor clears this member. The plan below is not applied.</p>
            : <p className="small">Starting plan: {last.plan.map((q) => `${q.name} ${q.sets}×${q.reps}${q.load ? ` @ ${q.load} kg` : ''}`).join(' · ')}</p>}
          {s.assessments && s.assessments.length > 1 && <p className="small muted">Previous: {s.assessments.slice(1).map((x) => `${new Date(x.at).toLocaleDateString()} ${x.level} (${x.points})`).join(' · ')}</p>}
        </div>
      )}
      <HumanReview>Scores are coaching guidance from simple rules, not a medical assessment. Any “yes” on the health questionnaire stops the plan until a doctor clears the member.</HumanReview>
    </Panel>
  );
};

// ------------------------------------------------------------------ Member registration (manager)
const RegisterMember = ({ s, update, notify }: Ctx) => {
  const [f, setF] = useState({ name: '', phone: '', plan: 'Monthly', goal: 'General fitness', trainer: false });
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const name = f.name.trim().replace(/\s+/g, ' ');
    const phone = f.phone.replace(/\s+/g, '');
    if (name.length < 3 || !/^[A-Za-zÀ-ÿ' .-]+$/.test(name)) { notify('error', 'Enter the member’s full name', 'Letters, spaces, apostrophes and hyphens only.'); return; }
    if (!/^0[235]\d{8}$/.test(phone)) { notify('error', 'Enter a Ghanaian mobile number', 'Ten digits starting 02, 03 or 05, e.g. 024 123 4567.'); return; }
    if (s.members.some((m) => m.phone === phone)) { notify('error', 'Already registered', 'A member with this phone number exists.'); return; }
    const id = `M${s.members.length + 1}`;
    update((x) => ({ ...x, members: [...x.members, { id, name, phone, plan: f.plan, goal: f.goal, joined: new Date().toISOString().slice(0, 10), visits_last_30d: 0, visit_change: 0, tenure_months: 0, has_trainer: f.trainer ? 1 : 0, classes_last_30d: 0 }] }),
      { actor: 'Manager Dzifa', action: `Registered member ${name} (${f.plan}, goal: ${f.goal})` });
    notify('success', `${name} registered`, 'Book an induction and fitness assessment with a trainer.');
    setF({ name: '', phone: '', plan: 'Monthly', goal: 'General fitness', trainer: false });
  };
  return (
    <Panel title="Register a member" className="span-2">
      <form className="form-grid" onSubmit={submit} data-register-member>
        <label className="field"><span>Full name</span><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="off" /></label>
        <label className="field"><span>Mobile number</span><input inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="024 123 4567" /></label>
        <label className="field"><span>Membership</span><select value={f.plan} onChange={(e) => setF({ ...f, plan: e.target.value })}><option>Monthly</option><option>Quarterly</option><option>Annual</option></select></label>
        <label className="field"><span>Goal</span><select value={f.goal} onChange={(e) => setF({ ...f, goal: e.target.value })}><option>General fitness</option><option>Lose fat</option><option>Build muscle</option><option>Sports performance</option></select></label>
        <label className="check"><input type="checkbox" checked={f.trainer} onChange={(e) => setF({ ...f, trainer: e.target.checked })} /> Personal trainer package</label>
        <button className="btn btn--primary" type="submit">Register member</button>
      </form>
      <p className="small muted">New members appear in the churn list straight away; with no visits yet, the model rates them as higher risk until they start training.</p>
    </Panel>
  );
};
