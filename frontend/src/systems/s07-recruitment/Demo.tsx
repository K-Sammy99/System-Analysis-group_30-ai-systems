import React, { useMemo, useState } from 'react';
import { LuSearch, LuBriefcase, LuUsers, LuUpload, LuCheck, LuX, LuCalendarPlus, LuWandSparkles, LuFileText } from 'react-icons/lu';
import { useDemoState, uid } from '../../core/demoStore';
import { useToast } from '../../core/toast';
import { extractText } from '../../core/documents';
import { AiBadge, AuditLog, DemoShell, HumanReview, Kpi, Panel } from '../../components/demo';
import { BarChart, Meter } from '../../components/charts';
import { modelCard, humanise } from '../model';
import { ATTRITION_MODEL, SCREENING, attritionRisk, checkAdvert, matchCv, scoreAnswers } from './ai';
import { SAMPLE_CV, seedHr, type Applicant, type HrState } from './seed';

type Ctx = { s: HrState; update: ReturnType<typeof useDemoState<HrState>>['update']; notify: ReturnType<typeof useToast>['notify'] };
const pct = (x: number) => `${Math.round(x * 100)}%`;
const tone = (st: Applicant['status']) => (st === 'Rejected' ? '#ef4f6b' : st === 'New' ? '#8a9bb0' : st === 'Shortlisted' ? '#4d8df7' : '#3fbf7f');

export default function RecruitmentDemo({ presenter, slide, initialRole }: { presenter?: boolean; slide?: string; initialRole?: string }) {
  const { state: s, update, reset } = useDemoState<HrState>('07', seedHr);
  const { notify } = useToast();
  const [role, setRole] = useState(initialRole ?? 'seeker');
  const ctx: Ctx = { s, update, notify };
  return (
    <DemoShell systemNum="07" title="HR & Recruitment" presenter={presenter} slide={slide} role={role} setRole={setRole}
      onReset={() => { reset(); notify('info', 'Demo reset', 'Jobs, applicants and employees restored.'); }}
      roles={[
        { id: 'seeker', label: 'Job seeker', icon: <LuSearch /> },
        { id: 'recruiter', label: 'Recruiter', icon: <LuBriefcase /> },
        { id: 'hr', label: 'HR director', icon: <LuUsers /> },
      ]}>
      {role === 'seeker' && <SeekerView {...ctx} />}
      {role === 'recruiter' && <RecruiterView {...ctx} />}
      {role === 'hr' && <HrView {...ctx} />}
    </DemoShell>
  );
}

// ------------------------------------------------------------------ Job seeker
const SeekerView = ({ s, update, notify }: Ctx) => {
  const jobs = s.jobs.filter((j) => j.status === 'Published');
  const [jobId, setJobId] = useState(jobs[0]?.id ?? '');
  const [cv, setCv] = useState('');
  const [fileInfo, setFileInfo] = useState('');
  const [answers, setAnswers] = useState(['', '', '']);
  const [busy, setBusy] = useState(false);
  const [mine, setMine] = useState<string[]>([]);
  const onFile = async (f?: File) => {
    if (!f) return;
    setBusy(true);
    try { const r = await extractText(f); setCv(r.text); setFileInfo(`${f.name} · ${r.kind.toUpperCase()}${r.pages ? ` · ${r.pages} page(s)` : ''} · ${r.text.split(/\s+/).length} words extracted`); notify('success', 'CV read', 'Text extracted in your browser.'); }
    catch (e) { notify('error', 'Could not read CV', e instanceof Error ? e.message : ''); }
    finally { setBusy(false); }
  };
  const apply = (e: React.FormEvent) => {
    e.preventDefault();
    if (cv.trim().split(/\s+/).length < 25) { notify('error', 'CV too short', 'Upload or paste a CV of at least 25 words.'); return; }
    if (answers.some((a) => a.trim().split(/\s+/).length < 3)) { notify('error', 'Answer all three screening questions'); return; }
    const a: Applicant = { id: uid('C'), jobId, alias: `Candidate ${String.fromCharCode(65 + s.applicants.filter((x) => x.jobId === jobId).length)}`, cv: cv.trim(), answers, status: 'New', source: 'upload', gender: 'M' };
    update((x) => ({ ...x, applicants: [...x.applicants, a] }), { actor: 'Job seeker', action: `Applied for ${jobs.find((j) => j.id === jobId)?.title} (${a.alias})` });
    setMine([...mine, a.id]); notify('success', 'Application submitted', 'You can track its status below.');
    setCv(''); setFileInfo(''); setAnswers(['', '', '']);
  };
  return (
    <div className="demo-grid">
      <Panel title="Open positions">
        <ul className="list-rows">{jobs.map((j) => (
          <li key={j.id} className="list-rows__block"><strong>{j.title}</strong><span className="small">{j.description}</span><span className="small">Skills: {j.required.join(', ')} · {j.minYears}+ years</span>
            <button className={`btn btn--sm ${jobId === j.id ? 'btn--primary' : 'btn--ghost'}`} onClick={() => setJobId(j.id)}>{jobId === j.id ? 'Selected' : 'Apply'}</button></li>
        ))}</ul>
        <h4>My applications</h4>
        <ul className="list-rows">{s.applicants.filter((a) => mine.includes(a.id)).map((a) => <li key={a.id}><strong>{s.jobs.find((j) => j.id === a.jobId)?.title}</strong><span className="status-tag" style={{ ['--tone' as string]: tone(a.status) }}>{a.status}</span>{a.interview && <span className="small">Interview {new Date(a.interview.at).toLocaleString()}</span>}</li>)}
          {mine.length === 0 && <li className="muted">None yet.</li>}</ul>
      </Panel>
      <Panel title={`Apply · ${jobs.find((j) => j.id === jobId)?.title ?? ''}`}>
        <form className="form-stack" onSubmit={apply}>
          <div className="btn-row">
            <label className="btn btn--ghost btn--sm"><LuUpload aria-hidden="true" /> Upload CV (PDF, DOCX, TXT)<input type="file" accept=".pdf,.docx,.txt" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} /></label>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => { setCv(SAMPLE_CV); setFileInfo('Sample CV loaded'); }}><LuFileText aria-hidden="true" /> Use sample CV</button>
            {busy && <span className="spinner" aria-label="Reading file" />}
          </div>
          {fileInfo && <p className="muted small">{fileInfo}</p>}
          <label className="field"><span>CV text (extracted or pasted)</span><textarea rows={6} value={cv} onChange={(e) => setCv(e.target.value)} /></label>
          {SCREENING.map((q, i) => <label key={i} className="field"><span>{i + 1}. {q.q}</span><textarea rows={2} value={answers[i]} onChange={(e) => setAnswers(answers.map((a, j) => (j === i ? e.target.value : a)))} /></label>)}
          <button className="btn btn--primary" type="submit">Submit application</button>
          <p className="model-card">Your name, contact details, age and gender are removed before matching.</p>
        </form>
      </Panel>
    </div>
  );
};

// ------------------------------------------------------------------ Recruiter
const RecruiterView = ({ s, update, notify }: Ctx) => {
  const [jobId, setJobId] = useState('J1');
  const job = s.jobs.find((j) => j.id === jobId)!;
  const ranked = useMemo(() => s.applicants.filter((a) => a.jobId === jobId).map((a) => ({ a, m: matchCv(a.cv, job), sc: scoreAnswers(a.answers) })).sort((x, y) => y.m.score - x.m.score), [s.applicants, jobId, job]);
  const [sel, setSel] = useState<string | null>(null);
  const cur = ranked.find((r) => r.a.id === sel) ?? ranked[0];
  const [reason, setReason] = useState('');
  const [when, setWhen] = useState('');
  const [panel, setPanel] = useState('Hiring manager + HR partner');
  const decide = (status: 'Shortlisted' | 'Rejected') => {
    if (status === 'Rejected' && reason.trim().length < 10) { notify('error', 'A rejection reason is required', 'Explain which requirement was not met.'); return; }
    update((x) => ({ ...x, applicants: x.applicants.map((a) => (a.id === cur.a.id ? { ...a, status, reason: reason.trim() || undefined } : a)) }), { actor: 'Recruiter Ama', action: `${status} ${cur.a.alias} for ${job.title} (match ${cur.m.score})${reason ? ` — ${reason.trim()}` : ''}` });
    notify('success', status === 'Shortlisted' ? 'Candidate shortlisted' : 'Candidate rejected', status === 'Rejected' ? 'The applicant receives the reason.' : 'You can now schedule an interview.'); setReason('');
  };
  const book = (e: React.FormEvent) => {
    e.preventDefault();
    if (!when || new Date(when) < new Date()) { notify('error', 'Choose a future date and time'); return; }
    const h = new Date(when).getHours();
    if (h < 8 || h > 17) { notify('error', 'Interviews run 08:00–17:00'); return; }
    update((x) => ({ ...x, applicants: x.applicants.map((a) => (a.id === cur.a.id ? { ...a, status: 'Interview booked', interview: { at: when, panel } } : a)) }), { actor: 'Recruiter Ama', action: `Booked interview for ${cur.a.alias} on ${new Date(when).toLocaleString()}` });
    notify('success', 'Interview booked', 'Invitation sent by email and SMS (simulated).');
  };
  const [advert, setAdvert] = useState(s.jobs.find((j) => j.id === 'J2')!.advert);
  const chk = checkAdvert(advert);
  const publish = () => {
    if (chk.flags.length) { notify('error', 'Resolve flagged wording first', `${chk.flags.length} phrase(s) still flagged.`); return; }
    update((x) => ({ ...x, jobs: x.jobs.map((j) => (j.id === 'J2' ? { ...j, advert, status: 'Published' } : j)) }), { actor: 'Recruiter Ama', action: 'Published Frontend Developer advert after wording check' });
    notify('success', 'Advert published', 'Job seekers can now apply.');
  };
  return (
    <div className="demo-grid">
      <Panel title="Ranked candidates" className="span-2" actions={<label className="field field--inline"><span>Job</span><select value={jobId} onChange={(e) => { setJobId(e.target.value); setSel(null); }}>{s.jobs.map((j) => <option key={j.id} value={j.id}>{j.title}{j.status === 'Draft' ? ' (draft)' : ''}</option>)}</select></label>}>
        {ranked.length === 0 ? <div className="empty-inline"><p>No applicants yet for this job.</p></div> : (
          <div className="table-wrap"><table className="data-table">
            <thead><tr><th>Candidate</th><th>Match</th><th>Matched skills</th><th>Missing</th><th>Years</th><th>Screening</th><th>Status</th><th aria-label="Select" /></tr></thead>
            <tbody>{ranked.map(({ a, m, sc }) => (
              <tr key={a.id} className={cur?.a.id === a.id ? 'is-active' : undefined}>
                <td><strong>{a.alias}</strong>{a.source === 'upload' && <><br /><small className="muted">new upload</small></>}</td>
                <td><b>{m.score}</b></td><td className="small">{m.matched.join(', ') || '—'}</td><td className="small">{m.missing.join(', ') || '—'}</td><td>{m.years}</td>
                <td>{sc.reduce((t, x) => t + x.score, 0)}/{sc.reduce((t, x) => t + x.of, 0)}</td>
                <td><span className="status-tag" style={{ ['--tone' as string]: tone(a.status) }}>{a.status}</span></td>
                <td><button className="btn btn--sm btn--ghost" onClick={() => setSel(a.id)}>Review</button></td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
        <p className="model-card">Score = 50% required-skill coverage + 30% TF-IDF similarity to the job + 20% experience vs minimum. Names and contact details are hidden.</p>
      </Panel>
      {cur && (
        <Panel title={`Review · ${cur.a.alias}`} actions={<AiBadge kind="rules" />}>
          <div className="risk__row"><span>Match score</span><strong>{cur.m.score} / 100</strong></div>
          <Meter value={cur.m.score / 100} label="Match score" tone="#4d8df7" />
          <ul className="contrib"><li>Required skills {cur.m.matched.length}/{job.required.length} ({pct(cur.m.parts.coverage)})</li><li>Text similarity {cur.m.similarity.toFixed(2)}</li><li>Experience {cur.m.years} yrs vs {job.minYears} required</li>{cur.m.extra.length > 0 && <li>Other skills: {cur.m.extra.join(', ')}</li>}</ul>
          <details className="why"><summary>Screening answers ({cur.sc.reduce((t, x) => t + x.score, 0)} rubric points)</summary><ol>{SCREENING.map((q, i) => <li key={i}><b>{q.q}</b><br />{cur.a.answers[i]} <i>({cur.sc[i].score}/{cur.sc[i].of})</i></li>)}</ol></details>
          {cur.a.status === 'New' && (
            <>
              <label className="field"><span>Reason (required to reject)</span><input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Does not yet meet the Power BI and SQL requirement" /></label>
              <div className="btn-row" style={{ marginTop: 8 }}><button className="btn btn--sm btn--primary" onClick={() => decide('Shortlisted')}><LuCheck aria-hidden="true" /> Shortlist</button><button className="btn btn--sm btn--danger" onClick={() => decide('Rejected')}><LuX aria-hidden="true" /> Reject</button></div>
            </>
          )}
          {cur.a.status === 'Shortlisted' && (
            <form className="form-stack" style={{ marginTop: 10 }} onSubmit={book}>
              <label className="field"><span>Interview date & time</span><input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} /></label>
              <label className="field"><span>Panel</span><input value={panel} onChange={(e) => setPanel(e.target.value)} /></label>
              <button className="btn btn--primary" type="submit"><LuCalendarPlus aria-hidden="true" /> Book interview</button>
            </form>
          )}
          <HumanReview>The ranking only orders the list. Shortlisting and rejection are recruiter decisions, and rejections carry a reason.</HumanReview>
        </Panel>
      )}
      <Panel title="Job advert wording check · Frontend Developer" actions={<AiBadge kind="rules" />}>
        <label className="field"><span>Advert text</span><textarea rows={4} value={advert} onChange={(e) => setAdvert(e.target.value)} /></label>
        <div className="risk__row"><span>Inclusivity score</span><strong>{chk.score}/100</strong></div>
        {chk.flags.length > 0 ? (
          <ul className="concepts concepts--block">{chk.flags.map((f) => <li key={f.term} className="bad"><b>“{f.term}”</b> · {f.type} → suggest “{f.suggest}”</li>)}</ul>
        ) : <p className="muted small">No flagged wording.</p>}
        <div className="btn-row">
          {chk.flags.length > 0 && <button className="btn btn--ghost btn--sm" onClick={() => setAdvert(chk.fixed)}><LuWandSparkles aria-hidden="true" /> Apply suggestions</button>}
          <button className="btn btn--primary btn--sm" onClick={publish} disabled={s.jobs.find((j) => j.id === 'J2')!.status === 'Published'}>Publish advert</button>
        </div>
      </Panel>
    </div>
  );
};

// ------------------------------------------------------------------ HR director
const HrView = ({ s, update, notify }: Ctx) => {
  const rows = s.employees.map((e) => ({ e, r: attritionRisk(e) })).sort((a, b) => b.r.p - a.r.p);
  const [sel, setSel] = useState(rows[0].e.id);
  const cur = rows.find((x) => x.e.id === sel)!;
  const [plan, setPlan] = useState('Workload review with line manager');
  const save = () => {
    update((x) => ({ ...x, employees: x.employees.map((e) => (e.id === sel ? { ...e, plan } : e)) }), { actor: 'HR Director Nana', action: `Action plan for ${cur.e.name}: ${plan}` });
    notify('success', 'Action plan saved');
  };
  const apps = s.applicants;
  const funnel = [
    { label: 'Applied', value: apps.length }, { label: 'Shortlisted', value: apps.filter((a) => a.status === 'Shortlisted' || a.status === 'Interview booked').length },
    { label: 'Interview', value: apps.filter((a) => a.status === 'Interview booked').length }, { label: 'Rejected', value: apps.filter((a) => a.status === 'Rejected').length },
  ];
  const rate = (g: 'F' | 'M') => { const x = apps.filter((a) => a.gender === g && a.status !== 'New'); return x.length ? x.filter((a) => a.status !== 'Rejected').length / x.length : null; };
  return (
    <div className="demo-grid">
      <div className="kpi-row">
        <Kpi label="Employees at high risk (≥ 50%)" value={rows.filter((x) => x.r.p >= 0.5).length} tone="#ef4f6b" note="trained attrition model" />
        <Kpi label="Applicants this month" value={apps.length} />
        <Kpi label="Interviews booked" value={funnel[2].value} tone="#3fbf7f" />
        <Kpi label="Adverts published" value={s.jobs.filter((j) => j.status === 'Published').length} tone="#4d8df7" />
      </div>
      <Panel title="Attrition risk" className="span-2" actions={<AiBadge kind="trained" />}>
        <div className="table-wrap"><table className="data-table">
          <thead><tr><th>Employee</th><th>Dept</th><th>Tenure</th><th>Overtime h/mo</th><th>Satisfaction</th><th>Months since raise</th><th>Risk</th><th aria-label="Select" /></tr></thead>
          <tbody>{rows.map(({ e, r }) => (
            <tr key={e.id} className={e.id === sel ? 'is-active' : undefined}><td><strong>{e.name}</strong>{e.plan && <><br /><small className="muted">Plan: {e.plan}</small></>}</td><td>{e.dept}</td><td>{e.tenure_years}</td><td>{e.overtime_hours_month}</td><td>{e.satisfaction_1_5}</td><td>{e.months_since_raise}</td>
              <td><span className="status-tag" style={{ ['--tone' as string]: r.p >= 0.5 ? '#ef4f6b' : r.p >= 0.3 ? '#f2a03d' : '#3fbf7f' }}>{pct(r.p)}</span></td>
              <td><button className="btn btn--sm btn--ghost" onClick={() => setSel(e.id)}>Drivers</button></td></tr>
          ))}</tbody>
        </table></div>
        <p className="model-card">{modelCard(ATTRITION_MODEL)}</p>
      </Panel>
      <Panel title={`Drivers · ${cur.e.name} (${pct(cur.r.p)})`}>
        <ul className="contrib">{cur.r.parts.map((c) => <li key={c.feature}>{humanise(c.feature)} = {c.value} {Math.abs(c.effect) < 0.005 ? 'has no effect on' : c.effect > 0 ? 'raises' : 'lowers'} risk</li>)}</ul>
        <div className="form-row"><label className="field"><span>Action plan</span><select value={plan} onChange={(e) => setPlan(e.target.value)}><option>Workload review with line manager</option><option>Pay review</option><option>Flexible / remote days</option><option>Career development conversation</option></select></label><button className="btn btn--primary" onClick={save}>Save plan</button></div>
        <HumanReview>Used only to offer support. Risk scores are never used for discipline, promotion or dismissal decisions.</HumanReview>
      </Panel>
      <Panel title="Hiring funnel & fairness">
        <BarChart label="Hiring funnel" height={160} data={funnel.map((f, i) => ({ ...f, color: ['#4d8df7', '#7c74ff', '#3fbf7f', '#ef4f6b'][i] }))} />
        <p className="small">Progression rate after review: women {rate('F') === null ? 'n/a' : pct(rate('F')!)} · men {rate('M') === null ? 'n/a' : pct(rate('M')!)} <span className="muted">(monitored quarterly; large gaps trigger a review)</span></p>
      </Panel>
      <Panel title="Activity log" className="span-2"><AuditLog entries={s.audit} /></Panel>
    </div>
  );
};
