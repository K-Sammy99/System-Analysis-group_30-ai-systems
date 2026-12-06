import React, { useEffect, useMemo, useState } from 'react';
import { LuGraduationCap, LuPresentation, LuLandmark, LuBookOpen, LuMessageCircle, LuCheck, LuUpload, LuFileText, LuLock, LuTriangleAlert, LuSend } from 'react-icons/lu';
import { useDemoState } from '../../core/demoStore';
import { useToast } from '../../core/toast';
import { extractText, DocumentError } from '../../core/documents';
import { AiBadge, AuditLog, DemoShell, HumanReview, Kpi, Panel } from '../../components/demo';
import { BarChart } from '../../components/charts';
import { modelCard } from '../model';
import { GRADE_MODEL, draftQuestions, examNeeded, forecastMark, gradeBand, itemAnalysis, markExam, parseSyllabus, similarityPairs, tutor, type Draft, type Outline } from './ai';
import { SAMPLE_SYLLABUS, SEED_RESOURCES, seedLms, type LmsState, type Resource } from './seed';

type Ctx = { s: LmsState; update: ReturnType<typeof useDemoState<LmsState>>['update']; notify: ReturnType<typeof useToast>['notify'] };
const pct = (x: number) => `${Math.round(x * 100)}%`;
const BLOOM_TONE: Record<string, string> = { Remember: '#8a9bb0', Understand: '#4d8df7', Apply: '#3fbf7f', Analyse: '#f2a03d', Evaluate: '#d47bea', Create: '#ef4f6b', Unclassified: '#555' };
const GRADES = ['A', 'B+', 'B', 'C+', 'C', 'D+', 'D', 'F'];

export default function OnlineLearningDemo({ presenter, slide, initialRole }: { presenter?: boolean; slide?: string; initialRole?: string }) {
  const { state: s, update, reset } = useDemoState<LmsState>('21', seedLms);
  const { notify } = useToast();
  const [role, setRole] = useState(initialRole ?? 'student');
  const ctx: Ctx = { s, update, notify };
  return (
    <DemoShell systemNum="21" title="Online Learning (LMS)" presenter={presenter} slide={slide} role={role} setRole={setRole}
      onReset={() => { reset(); notify('info', 'Demo reset', 'Course, exam and grades restored.'); }}
      roles={[
        { id: 'student', label: 'Student', icon: <LuGraduationCap /> },
        { id: 'lecturer', label: 'Lecturer', icon: <LuPresentation /> },
        { id: 'hod', label: 'Head of Department', icon: <LuLandmark /> },
      ]}>
      {role === 'student' && <StudentView {...ctx} />}
      {role === 'lecturer' && <LecturerView {...ctx} />}
      {role === 'hod' && <HodView {...ctx} />}
    </DemoShell>
  );
}

// ------------------------------------------------------------------ Student
const QUESTIONS = ['What is a data store?', 'When are DFD levels balanced?', 'What is a black hole in a DFD?', 'How do I cook jollof?'];
const StudentView = ({ s, update, notify }: Ctx) => {
  const [lid, setLid] = useState('L3');
  const lesson = s.lessons.find((l) => l.id === lid)!;
  const [examOn, setExamOn] = useState(false);
  const [assignmentMode, setAssignmentMode] = useState(false);
  const [q, setQ] = useState(QUESTIONS[0]);
  const [reply, setReply] = useState<ReturnType<typeof tutor> | null>(null);
  const [secs, setSecs] = useState(20 * 60);
  useEffect(() => { if (!examOn) return; const t = setInterval(() => setSecs((x) => Math.max(0, x - 1)), 1000); return () => clearInterval(t); }, [examOn]);
  const ask = (e?: React.FormEvent, text = q) => { e?.preventDefault(); setQ(text); setReply(tutor(text, lesson, examOn ? 'exam' : assignmentMode ? 'assignment' : 'study')); };
  const complete = () => { update((x) => ({ ...x, done: [...new Set([...x.done, lid])] }), { actor: 'Abena Owusu', action: `Completed ${lesson.title}` }); notify('success', 'Lesson completed'); };
  const answer = (i: number, o: number) => update((x) => ({ ...x, myExam: { ...x.myExam, answers: x.myExam.answers.map((a, j) => (j === i ? o : a)) } }));
  const submit = () => {
    const missing = s.myExam.answers.filter((a) => a === null).length;
    if (missing) { notify('error', `${missing} question(s) unanswered`, 'Answer every question before submitting.'); return; }
    const score = markExam(s.myExam.answers, s.items);
    update((x) => ({ ...x, myExam: { ...x.myExam, submitted: true, score }, responses: [...x.responses, x.myExam.answers] }), { actor: 'Abena Owusu', action: 'Submitted CSC 205 mid-semester exam (auto-marked)' });
    setExamOn(false); notify('success', 'Exam submitted', 'Marked automatically; results appear when grades are released.');
  };
  const me = s.students[0];
  const f = forecastMark(me);
  const [target, setTarget] = useState(70);
  const need = examNeeded(me.coursework, target);
  const progress = s.done.length / s.lessons.length;
  return (
    <div className="demo-grid">
      <Panel title="CSC 205 Systems Analysis & Design" className="span-2">
        <div className="btn-row" style={{ marginBottom: 8 }}>
          {s.lessons.map((l) => <button key={l.id} className={`chip${l.id === lid ? ' is-active' : ''}`} onClick={() => { setLid(l.id); setReply(null); }}>{s.done.includes(l.id) ? '✓ ' : ''}{l.title.split('·')[0].trim()}</button>)}
          <span className="small muted">{pct(progress)} of lessons completed</span>
        </div>
        <article className="lesson">
          <h4><LuBookOpen aria-hidden="true" /> {lesson.title}</h4>
          {lesson.paragraphs.map((p, i) => <section key={i} className={reply && 'source' in reply && reply.source === p.heading ? 'is-cited' : undefined}><h5>{p.heading}</h5><p>{p.text}</p></section>)}
        </article>
        <LessonResources s={s} update={update} lesson={lid} />
        <button className="btn btn--ghost btn--sm" onClick={complete} disabled={s.done.includes(lid)}>{s.done.includes(lid) ? 'Completed' : 'Mark lesson complete'}</button>
      </Panel>
      <Panel title="Lesson tutor" actions={<AiBadge kind="llm-optional" />}>
        <label className="check"><input type="checkbox" checked={assignmentMode} onChange={(e) => { setAssignmentMode(e.target.checked); setReply(null); }} /> I am working on Assignment 1 (hints only)</label>
        <form className="chat__form" style={{ marginTop: 8 }} onSubmit={ask}><input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Ask the lesson tutor" /><button className="btn btn--primary btn--sm" type="submit"><LuMessageCircle aria-hidden="true" /> Ask</button></form>
        <div className="chip-row" style={{ marginTop: 8 }}>{QUESTIONS.map((x) => <button key={x} className="chip" onClick={() => ask(undefined, x)}>{x}</button>)}</div>
        {reply && (
          <div className={`tutor-reply tutor-reply--${reply.kind}`} aria-live="polite">
            {reply.kind === 'locked' && <LuLock aria-hidden="true" />}
            <p>{reply.text}</p>
            {'source' in reply && reply.kind === 'answer' && <small>Source: {lesson.title} → “{reply.source}”, paragraph {reply.para}</small>}
          </div>
        )}
        <p className="model-card">Answers are quoted from the open lesson only. The tutor is locked during exams.</p>
      </Panel>
      <Panel title="Mid-semester exam (8 questions)">
        {s.myExam.submitted ? (
          <p className="alert alert--ok"><LuCheck aria-hidden="true" /> Submitted. {s.released ? `Released mark: ${markExam(s.myExam.answers, s.items)}/8` : 'Results appear when the department releases grades.'}</p>
        ) : !examOn ? (
          <button className="btn btn--primary" onClick={() => { setExamOn(true); setReply(null); notify('info', 'Exam started', 'The tutor is now locked.'); }}>Start exam</button>
        ) : (
          <div className="exam">
            <p className="exam__timer"><LuLock aria-hidden="true" /> Tutor locked · {String(Math.floor(secs / 60)).padStart(2, '0')}:{String(secs % 60).padStart(2, '0')} left · autosaved</p>
            {s.items.map((it, i) => (
              <fieldset key={it.id} className="exam__q"><legend>{i + 1}. {it.stem}</legend>
                {it.options.map((o, oi) => <label key={oi} className="check"><input type="radio" name={it.id} checked={s.myExam.answers[i] === oi} onChange={() => answer(i, oi)} /> {String.fromCharCode(65 + oi)}. {o}</label>)}
              </fieldset>
            ))}
            <button className="btn btn--primary" onClick={submit}><LuSend aria-hidden="true" /> Submit exam</button>
          </div>
        )}
      </Panel>
      <Panel title="My grade forecast" actions={<AiBadge kind="trained" />}>
        <div className="result__head" style={{ ['--tone' as string]: f.mark >= 50 ? '#3fbf7f' : '#ef4f6b' }}>
          <span>Forecast final mark</span><strong>{Math.round(f.mark)}% · {gradeBand(f.mark)}</strong><span>range {Math.round(f.low)}–{Math.round(f.high)}%</span>
        </div>
        <p className="small">Coursework so far {me.coursework}% (40% of the final mark) · attendance {me.attendance_pct}% · lessons {me.lessons_completed_pct}%</p>
        <label className="field field--inline"><span>Target</span><select value={target} onChange={(e) => setTarget(Number(e.target.value))}>{[50, 60, 70, 80].map((t) => <option key={t} value={t}>{gradeBand(t)} ({t}%)</option>)}</select></label>
        <p className={`alert ${need > 100 ? 'alert--warn' : 'alert--ok'}`} style={{ marginTop: 8 }}>{need > 100 ? `A ${gradeBand(target)} is no longer reachable; aim for ${gradeBand(Math.min(80, 0.4 * me.coursework + 60))}.` : `For ${gradeBand(target)} you need ${Math.ceil(need)}% in the final exam.`}</p>
        <p className="model-card">{modelCard(GRADE_MODEL)}</p>
      </Panel>
    </div>
  );
};

// ------------------------------------------------------------------ Lecturer
const LecturerView = ({ s, update, notify }: Ctx) => {
  const [syl, setSyl] = useState('');
  const [outline, setOutline] = useState<Outline | null>(null);
  const [drafts, setDrafts] = useState<(Draft & { ok: boolean })[]>([]);
  const onFile = async (f?: File) => {
    if (!f) return;
    try { const r = await extractText(f); setSyl(r.text); notify('success', 'Syllabus read', `${r.text.length.toLocaleString()} characters`); }
    catch (e) { notify('error', 'Could not read file', e instanceof DocumentError ? e.message : 'Use PDF, DOCX or TXT under 5 MB.'); }
  };
  const build = () => {
    const o = parseSyllabus(syl);
    if (!o.modules.length) { notify('error', 'No modules found', 'Use headings like “Week 1: Title” with “- lesson” bullets and “LO: …” outcomes.'); return; }
    setOutline(o);
    setDrafts(draftQuestions(s.lessons.map((l) => ({ title: l.title, body: l.paragraphs.map((p) => p.text).join(' ') }))).map((d) => ({ ...d, ok: true })));
  };
  const publish = () => {
    if (!outline) return;
    const n = drafts.filter((d) => d.ok).length;
    update((x) => ({ ...x, published: true, outline: JSON.stringify(outline.modules.map((m) => m.title)) }), { actor: 'Lecturer Dr. Owusu-Ansah', action: `Published CSC 205: ${outline.modules.length} modules, ${outline.modules.reduce((t, m) => t + m.lessons.length, 0)} lessons, ${n} approved questions` });
    notify('success', 'Course published', `${n} questions added to the bank.`);
  };
  const items = s.items.filter((it) => s.itemStatus[it.id] !== 'Retire');
  const analysis = useMemo(() => itemAnalysis(s.responses, s.items), [s.responses, s.items]);
  const decide = (id: string, d: 'Keep' | 'Retire' | 'Rekey', newKey?: string) => {
    update((x) => ({ ...x, itemStatus: { ...x.itemStatus, [id]: d }, items: d === 'Rekey' && newKey ? x.items.map((it) => (it.id === id ? { ...it, key: newKey.charCodeAt(0) - 65 } : it)) : x.items }),
      { actor: 'Lecturer Dr. Owusu-Ansah', action: `${id}: ${d}${newKey ? ` (key changed to ${newKey}; all scripts re-marked)` : ''}` });
    notify('success', `${id}: ${d}`, d === 'Rekey' ? 'All scripts re-marked with the corrected key.' : undefined);
  };
  const pairs = similarityPairs(s.submissions);
  const flagged = pairs.filter((p) => p.flag);
  const decideSim = (a: string, b: string, d: string) => {
    update((x) => ({ ...x, submissions: x.submissions.map((y) => (y.id === a || y.id === b ? { ...y, decision: d } : y)) }), { actor: 'Lecturer Dr. Owusu-Ansah', action: `Similarity ${a}/${b}: ${d}` });
    notify('success', 'Decision recorded', d);
  };
  return (
    <div className="demo-grid">
      <ResourceManager s={s} update={update} notify={notify} />
      <Panel title="AI course builder" className="span-2" actions={<AiBadge kind="llm-optional" />}>
        <div className="btn-row">
          <label className="btn btn--ghost btn--sm"><LuUpload aria-hidden="true" /> Upload syllabus<input type="file" accept=".pdf,.docx,.txt" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} /></label>
          <button className="btn btn--ghost btn--sm" onClick={() => setSyl(SAMPLE_SYLLABUS)}><LuFileText aria-hidden="true" /> Use sample syllabus</button>
          <button className="btn btn--primary btn--sm" onClick={build}>Build outline</button>
        </div>
        <label className="field" style={{ marginTop: 8 }}><span>Syllabus text</span><textarea rows={4} value={syl} onChange={(e) => setSyl(e.target.value)} /></label>
        {outline && (
          <>
            <div className="outline">{outline.modules.map((m, i) => (
              <div key={i} className="outline__module"><strong>Module {i + 1}: {m.title}</strong>
                <ul>{m.lessons.map((l) => <li key={l}>{l}</li>)}</ul>
                {m.outcomes.map((o) => <p key={o.text} className="small"><span className="status-tag" style={{ ['--tone' as string]: BLOOM_TONE[o.level] }}>{o.level}</span> {o.text}{o.verb ? <em> (“{o.verb}”)</em> : null}</p>)}
              </div>
            ))}</div>
            <h4>Draft questions from lesson text ({drafts.filter((d) => d.ok).length} approved)</h4>
            <ul className="list-rows">{drafts.map((d, i) => (
              <li key={i} className="list-rows__block"><label className="check"><input type="checkbox" checked={d.ok} onChange={(e) => setDrafts(drafts.map((x, j) => (j === i ? { ...x, ok: e.target.checked } : x)))} /> <span>{d.stem}</span></label>
                <span className="small">{d.options.map((o, oi) => `${String.fromCharCode(65 + oi)}. ${o}${oi === d.answer ? ' ✓' : ''}`).join(' · ')} · from {d.source.split('·')[0]}</span></li>
            ))}</ul>
            <button className="btn btn--primary" style={{ marginTop: 8 }} onClick={publish} disabled={s.published}>{s.published ? 'Course published' : 'Approve & publish course'}</button>
          </>
        )}
        <HumanReview>The builder proposes; the lecturer edits, approves each question and publishes.</HumanReview>
      </Panel>
      <Panel title={`Item analysis · mid-semester exam (${s.responses.length} scripts)`} className="span-2" actions={<AiBadge kind="rules" />}>
        <div className="table-wrap"><table className="data-table data-table--compact">
          <thead><tr><th>Item</th><th>Difficulty p</th><th>Discrimination D</th><th>A/B/C/D chosen</th><th>Flags</th><th>Decision</th></tr></thead>
          <tbody>{analysis.map((a) => (
            <tr key={a.item.id} className={a.flags.length ? 'is-flagged' : undefined}><td title={a.item.stem}>{a.item.id} <small>(key {String.fromCharCode(65 + a.item.key)})</small></td><td>{a.p.toFixed(2)}</td><td>{a.d.toFixed(2)}</td><td>{a.counts.join(' / ')}</td>
              <td className="small">{a.flags.join('; ') || '—'}</td>
              <td>{s.itemStatus[a.item.id] ? <b>{s.itemStatus[a.item.id]}</b> : a.flags.length ? (
                <span className="btn-row">
                  <button className="btn btn--sm btn--ghost" onClick={() => decide(a.item.id, 'Keep')}>Keep</button>
                  <button className="btn btn--sm btn--ghost" onClick={() => decide(a.item.id, 'Retire')}>Retire</button>
                  {a.upperTopWrong && <button className="btn btn--sm btn--primary" onClick={() => decide(a.item.id, 'Rekey', a.upperTopWrong!)}>Rekey to {a.upperTopWrong}</button>}
                </span>) : '—'}</td></tr>
          ))}</tbody>
        </table></div>
        <p className="model-card">p = share correct; D = top 27% minus bottom 27% correct. Flags: p &gt; 0.90 or &lt; 0.25, D &lt; 0.2, unused distractors. {items.length} of {s.items.length} items in use.</p>
      </Panel>
      <Panel title={`Assignment 1 similarity (${flagged.length} flagged)`} className="span-2" actions={<AiBadge kind="rules" />}>
        <ul className="list-rows">{pairs.slice(0, 4).map((p) => (
          <li key={p.a.id + p.b.id} className="list-rows__block"><strong>{p.flag ? <LuTriangleAlert aria-hidden="true" /> : null} {p.a.who} ↔ {p.b.who}</strong>
            <span className="small">cosine {p.cosine.toFixed(2)} · shared 5-word phrases {pct(p.shared)}</span>
            {p.flag && (p.a.decision ? <b>{p.a.decision}</b> : <span className="btn-row"><button className="btn btn--sm btn--ghost" onClick={() => decideSim(p.a.id, p.b.id, 'No concern after review')}>No concern</button><button className="btn btn--sm btn--danger" onClick={() => decideSim(p.a.id, p.b.id, 'Referred to academic integrity panel')}>Refer to panel</button></span>)}</li>
        ))}</ul>
        <HumanReview>Similarity is evidence for review, never an automatic penalty; students are heard before any decision.</HumanReview>
      </Panel>
    </div>
  );
};

// ------------------------------------------------------------------ HoD
const HodView = ({ s, update, notify }: Ctx) => {
  const rows = s.students.map((x) => ({ x, f: forecastMark(x) }));
  const courses = [...new Set(s.students.map((x) => x.course))];
  const pass = rows.filter((r) => r.f.mark >= 50).length / rows.length;
  const atRisk = rows.filter((r) => r.f.mark < 50).sort((a, b) => a.f.mark - b.f.mark);
  const flagged = itemAnalysis(s.responses, s.items).filter((a) => a.flags.some((f) => f.startsWith('negative')) && !s.itemStatus[a.item.id]);
  const dist = GRADES.map((g) => ({ label: g, value: rows.filter((r) => gradeBand(r.f.mark) === g).length, color: g === 'F' ? '#ef4f6b' : '#22c3b5' }));
  const release = () => {
    if (flagged.length) { notify('error', 'Resolve miskeyed items first', `${flagged.map((a) => a.item.id).join(', ')} still flagged for negative discrimination.`); return; }
    update((x) => ({ ...x, released: true }), { actor: 'HoD Prof. Mensah-Bonsu', action: 'Moderated and released CSC 205 mid-semester results to the student records system (simulated)' });
    notify('success', 'Grades released', 'Sent to the student records system (simulated).');
  };
  return (
    <div className="demo-grid">
      <div className="kpi-row">
        <Kpi label="Students" value={rows.length} />
        <Kpi label="Forecast pass rate" value={pct(pass)} tone={pass >= 0.75 ? '#3fbf7f' : '#f2a03d'} />
        <Kpi label="At risk (< 50%)" value={atRisk.length} tone="#ef4f6b" />
        <Kpi label="Results" value={s.released ? 'Released' : 'Awaiting release'} />
      </div>
      <Panel title="Forecast grade distribution" actions={<AiBadge kind="trained" />}>
        <BarChart label="Students by forecast grade" height={180} data={dist} />
        <div className="table-wrap"><table className="data-table data-table--compact">
          <thead><tr><th>Course</th><th>Students</th><th>Mean forecast</th><th>Forecast pass</th></tr></thead>
          <tbody>{courses.map((c) => { const cr = rows.filter((r) => r.x.course === c); return <tr key={c}><td>{c}</td><td>{cr.length}</td><td>{Math.round(cr.reduce((t, r) => t + r.f.mark, 0) / cr.length)}%</td><td>{pct(cr.filter((r) => r.f.mark >= 50).length / cr.length)}</td></tr>; })}</tbody>
        </table></div>
        <p className="model-card">{modelCard(GRADE_MODEL)}</p>
      </Panel>
      <Panel title="At-risk students" actions={<AiBadge kind="trained" />}>
        <ul className="list-rows">{atRisk.slice(0, 8).map((r) => <li key={r.x.id}><strong>{r.x.name} · {r.x.course}</strong><span className="small">forecast {Math.round(r.f.mark)}% · attendance {r.x.attendance_pct}% · lessons {r.x.lessons_completed_pct}%</span></li>)}</ul>
        <HumanReview>Forecasts guide advising and moderation; they never change a student’s actual marks.</HumanReview>
      </Panel>
      <Panel title="Moderation & release" className="span-2">
        {flagged.length > 0 && <p className="alert alert--warn"><LuTriangleAlert aria-hidden="true" /> {flagged.map((a) => a.item.id).join(', ')} flagged for negative discrimination; the lecturer should review before release.</p>}
        <button className="btn btn--primary" onClick={release} disabled={s.released}>{s.released ? 'Results released' : 'Release CSC 205 results'}</button>
        <AuditLog entries={s.audit} />
      </Panel>
    </div>
  );
};

// ------------------------------------------------------------------ Lesson resources (video, PDF, links)
// Files a lecturer uploads in the demo stay in this browser tab (object URLs); a deployed system would keep
// them in object storage. Only their details are saved with the demo state.
const uploaded = new Map<string, string>();
const allResources = (s: LmsState) => s.resources ?? SEED_RESOURCES;
const resolveUrl = (r: Resource) => (r.local ? uploaded.get(r.id) : r.url);
const KIND_LABEL = { video: 'Video', pdf: 'PDF', link: 'Link' } as const;

const LessonResources = ({ s, update, lesson }: { s: LmsState; update: Ctx['update']; lesson: string }) => {
  const list = allResources(s).filter((r) => r.lesson === lesson);
  const open = (r: Resource) => { if (!(s.opened ?? []).includes(r.id)) update((x) => ({ ...x, opened: [...(x.opened ?? []), r.id] }), { actor: 'Abena Owusu', action: `Opened resource “${r.title}”` }); };
  if (!list.length) return <p className="small muted" style={{ margin: '10px 0' }}>No extra resources for this lesson yet.</p>;
  return (
    <section className="resources" aria-label="Learning resources" data-resources>
      <h5>Learning resources</h5>
      {list.map((r) => {
        const url = resolveUrl(r);
        const seen = (s.opened ?? []).includes(r.id);
        return (
          <div key={r.id} className="resource">
            <span className={`status-tag resource__kind resource__kind--${r.kind}`}>{KIND_LABEL[r.kind]}</span>
            <strong>{r.title}</strong>{seen && <span className="small muted"> · opened</span>}
            {r.kind === 'video' && (url
              ? <video controls preload="metadata" poster={r.poster} src={url} onPlay={() => open(r)} aria-label={r.title} data-lesson-video>
                  {r.captions && <track kind="captions" src={r.captions} srcLang="en" label="English" default />}
                </video>
              : <p className="small muted">This video was uploaded in an earlier browser session; ask the lecturer to upload it again.</p>)}
            {r.kind !== 'video' && (url
              ? <a className="btn btn--ghost btn--sm" href={url} target="_blank" rel="noopener noreferrer" onClick={() => open(r)}>{r.kind === 'pdf' ? 'Open PDF' : 'Open link'}</a>
              : <p className="small muted">Uploaded in an earlier browser session.</p>)}
          </div>
        );
      })}
    </section>
  );
};

const MAX_VIDEO = 200 * 1024 * 1024, MAX_PDF = 20 * 1024 * 1024;
const ResourceManager = ({ s, update, notify }: Ctx) => {
  const [lesson, setLesson] = useState('L3');
  const [kind, setKind] = useState<Resource['kind']>('link');
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const list = allResources(s);
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const t = title.trim();
    if (t.length < 3 || t.length > 120) { notify('error', 'Give the resource a title', '3–120 characters.'); return; }
    const id = `R${Date.now().toString(36).toUpperCase()}`;
    let res: Resource;
    if (file) {
      if (kind === 'link') { notify('error', 'Links are added by address', 'Choose Video or PDF to upload a file.'); return; }
      const isVideo = /^video\/(mp4|webm|ogg)$/.test(file.type);
      if (kind === 'video' && (!isVideo || file.size > MAX_VIDEO)) { notify('error', 'Video not accepted', 'Use an MP4, WebM or Ogg video under 200 MB.'); return; }
      if (kind === 'pdf') {
        const head = new TextDecoder().decode(await file.slice(0, 5).arrayBuffer());
        if (head !== '%PDF-' || file.size > MAX_PDF) { notify('error', 'PDF not accepted', 'The file must be a real PDF (checked by its content) under 20 MB.'); return; }
      }
      uploaded.set(id, URL.createObjectURL(file));
      res = { id, lesson, kind, title: t, url: '', local: true, by: 'Dr. Mensah' };
    } else {
      let u: URL;
      try { u = new URL(url.trim()); } catch { notify('error', 'Enter a full web address', 'For example https://www.youtube.com/watch?v=…'); return; }
      if (u.protocol !== 'https:') { notify('error', 'Only secure https:// links are allowed'); return; }
      res = { id, lesson, kind, title: t, url: u.toString(), by: 'Dr. Mensah' };
    }
    update((x) => ({ ...x, resources: [...allResources(x), res] }), { actor: 'Dr. Mensah', action: `Added ${KIND_LABEL[res.kind].toLowerCase()} “${t}” to ${s.lessons.find((l) => l.id === lesson)?.title.split('·')[0].trim()}` });
    notify('success', 'Resource added', 'Students see it under the lesson straight away.');
    setTitle(''); setUrl(''); setFile(null);
  };
  const remove = (r: Resource) => update((x) => ({ ...x, resources: allResources(x).filter((y) => y.id !== r.id) }), { actor: 'Dr. Mensah', action: `Removed resource “${r.title}”` });
  return (
    <Panel title="Lesson resources" className="span-2">
      <form className="form-grid" onSubmit={add} data-resource-form>
        <label className="field"><span>Lesson</span><select value={lesson} onChange={(e) => setLesson(e.target.value)}>{s.lessons.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}</select></label>
        <label className="field"><span>Type</span><select value={kind} onChange={(e) => setKind(e.target.value as Resource['kind'])}><option value="link">Web link (https)</option><option value="video">Video</option><option value="pdf">PDF</option></select></label>
        <label className="field"><span>Title</span><input value={title} onChange={(e) => setTitle(e.target.value)} /></label>
        <label className="field"><span>Web address</span><input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…" disabled={!!file} /></label>
        {kind !== 'link' && <label className="field"><span>…or upload a file</span><input type="file" accept={kind === 'video' ? 'video/mp4,video/webm,video/ogg' : 'application/pdf'} onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></label>}
        <button className="btn btn--primary" type="submit"><LuUpload aria-hidden="true" /> Add resource</button>
      </form>
      <ul className="list-rows" style={{ marginTop: 10 }}>{list.map((r) => (
        <li key={r.id}><span><span className={`status-tag resource__kind resource__kind--${r.kind}`}>{KIND_LABEL[r.kind]}</span> {r.title}<br /><small className="muted">{s.lessons.find((l) => l.id === r.lesson)?.title}{(s.opened ?? []).includes(r.id) ? ' · opened by Abena' : ''}</small></span>
          <button className="btn btn--sm btn--ghost" onClick={() => remove(r)} aria-label={`Remove ${r.title}`}>Remove</button></li>))}</ul>
      <p className="small muted">Uploads are checked by type, size and (for PDFs) file content. In this demo an uploaded file stays in this browser tab; the deployed system would store it in object storage.</p>
    </Panel>
  );
};
