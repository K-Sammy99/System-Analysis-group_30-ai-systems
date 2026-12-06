import React, { useMemo, useState } from 'react';
import { LuGraduationCap, LuPresentation, LuLifeBuoy, LuLayoutDashboard, LuCheck, LuX, LuBookOpen, LuSend, LuPlay, LuUpload } from 'react-icons/lu';
import { useDemoState, uid } from '../../core/demoStore';
import { useToast } from '../../core/toast';
import { AiBadge, AuditLog, DemoShell, HumanReview, Kpi, Panel } from '../../components/demo';
import { BarChart, Meter } from '../../components/charts';
import { modelCard, humanise } from '../model';
import { BANK, DROPOUT_MODEL, SHORT_Q, buildIndex, dropoutRisk, estimateAbility, markAnswer, nextItem, type Item } from './ai';
import { seedEdu, type EduState, type Student } from './seed';

type Ctx = { s: EduState; update: ReturnType<typeof useDemoState<EduState>>['update']; notify: ReturnType<typeof useToast>['notify'] };
const riskOf = (st: Student) => dropoutRisk({ attendance_rate: st.attendance, active_days_30: st.activeDays, average_score: st.avgScore, score_trend: st.trend, late_submissions: st.late });
const pct = (x: number) => `${Math.round(x * 100)}%`;
const QUIZ_LEN = 6;

export default function ElearningDemo({ presenter, slide, initialRole }: { presenter?: boolean; slide?: string; initialRole?: string }) {
  const { state: s, update, reset } = useDemoState<EduState>('04', seedEdu);
  const { notify } = useToast();
  const [role, setRole] = useState(initialRole ?? 'student');
  const ctx: Ctx = { s, update, notify };
  return (
    <DemoShell systemNum="04" title="Adaptive E-Learning" presenter={presenter} slide={slide} role={role} setRole={setRole}
      onReset={() => { reset(); notify('info', 'Demo reset', 'Cohort, submissions and notes restored.'); }}
      roles={[
        { id: 'student', label: 'Student', icon: <LuGraduationCap /> },
        { id: 'lecturer', label: 'Lecturer', icon: <LuPresentation /> },
        { id: 'advisor', label: 'Academic Advisor', icon: <LuLifeBuoy /> },
        { id: 'admin', label: 'Course dashboard', icon: <LuLayoutDashboard /> },
      ]}>
      {role === 'student' && <StudentView {...ctx} />}
      {role === 'lecturer' && <LecturerView {...ctx} />}
      {role === 'advisor' && <AdvisorView {...ctx} />}
      {role === 'admin' && <AdminView {...ctx} />}
    </DemoShell>
  );
}

// ------------------------------------------------------------------ Student
const StudentView = (ctx: Ctx) => (
  <div className="demo-grid">
    <QuizPanel {...ctx} />
    <TutorPanel {...ctx} />
    <ShortAnswerPanel {...ctx} />
    <Panel title="My mastery history">
      {ctx.s.attempts.length === 0 ? <p className="muted">Complete an adaptive quiz to record your first mastery estimate.</p> : (
        <BarChart label="Mastery per attempt" height={160} data={ctx.s.attempts.map((a, i) => ({ label: `#${i + 1}`, value: Math.round(a.mastery * 100), color: '#7b6cf6' }))} unit="%" />
      )}
    </Panel>
  </div>
);

const QuizPanel = ({ update, notify }: Ctx) => {
  const [asked, setAsked] = useState<{ item: Item; choice: number; correct: boolean }[]>([]);
  const [current, setCurrent] = useState<Item | null>(null);
  const [choice, setChoice] = useState<number | null>(null);
  const est = estimateAbility(asked.map((a) => ({ b: a.item.b, correct: a.correct })));
  const done = asked.length >= QUIZ_LEN;
  const start = () => { setAsked([]); setChoice(null); setCurrent(nextItem(0, [])); };
  const submit = () => {
    if (!current || choice === null) { notify('error', 'Choose an answer'); return; }
    const correct = choice === current.answer;
    const next = [...asked, { item: current, choice, correct }];
    setAsked(next); setChoice(null);
    const e = estimateAbility(next.map((a) => ({ b: a.item.b, correct: a.correct })));
    if (next.length >= QUIZ_LEN) {
      setCurrent(null);
      update((st) => ({
        ...st, attempts: [...st.attempts, { at: new Date().toISOString(), theta: e.theta, mastery: e.mastery, n: next.length }],
        topicStats: next.reduce((ts, a) => ({ ...ts, [a.item.topic]: { correct: (ts[a.item.topic]?.correct ?? 0) + (a.correct ? 1 : 0), total: (ts[a.item.topic]?.total ?? 0) + 1 } }), st.topicStats),
      }), { actor: 'Ama Serwaa (student)', action: `Completed adaptive quiz: θ ${e.theta.toFixed(2)}, mastery ${pct(e.mastery)}` });
      notify('success', 'Quiz complete', `Estimated mastery ${pct(e.mastery)}.`);
    } else setCurrent(nextItem(e.theta, next.map((a) => a.item.id)));
  };
  const weakest = Object.entries(asked.reduce<Record<string, number[]>>((m, a) => ({ ...m, [a.item.topic]: [...(m[a.item.topic] ?? []), a.correct ? 1 : 0] }), {}))
    .map(([t, v]) => ({ t, r: v.reduce((x, y) => x + y, 0) / v.length })).sort((a, b) => a.r - b.r)[0];
  return (
    <Panel title="Adaptive quiz · CS-204 Database Systems" actions={<AiBadge kind="rules" />}>
      <div className="risk__row"><span>Ability θ = {est.theta.toFixed(2)} (±{est.se.toFixed(2)})</span><strong>Mastery {pct(est.mastery)}</strong></div>
      <Meter value={est.mastery} label="Mastery" tone="#7b6cf6" />
      {!current && !done && <button className="btn btn--primary" style={{ marginTop: 12 }} onClick={start}><LuPlay aria-hidden="true" /> Start {QUIZ_LEN}-question quiz</button>}
      {current && (
        <div className="quiz">
          <p className="muted small">Question {asked.length + 1} of {QUIZ_LEN} · {current.topic} · difficulty {current.b > 0 ? '+' : ''}{current.b.toFixed(1)} (chosen closest to your θ)</p>
          <p className="quiz__stem">{current.stem}</p>
          <div className="quiz__opts" role="radiogroup" aria-label="Answer options">
            {current.options.map((o, i) => <button key={i} role="radio" aria-checked={choice === i} className={`slot${choice === i ? ' is-active' : ''}`} onClick={() => setChoice(i)}>{String.fromCharCode(65 + i)}. {o}</button>)}
          </div>
          <button className="btn btn--primary" onClick={submit}>Submit answer</button>
        </div>
      )}
      {asked.length > 0 && (
        <ol className="quiz-trail">{asked.map((a, i) => <li key={i} className={a.correct ? 'ok' : 'bad'}>{a.correct ? <LuCheck aria-hidden="true" /> : <LuX aria-hidden="true" />} {a.item.topic} · b {a.item.b.toFixed(1)}</li>)}</ol>
      )}
      {done && (
        <div className="result">
          <p><b>Result:</b> mastery {pct(est.mastery)}. {weakest && weakest.r < 1 ? <>Revise <b>{weakest.t}</b> next.</> : 'Excellent — try the harder transactions questions next time.'}</p>
          <button className="btn btn--ghost btn--sm" onClick={start}>Try another quiz</button>
        </div>
      )}
    </Panel>
  );
};

const TutorPanel = ({ s, update, notify }: Ctx) => {
  const search = useMemo(() => buildIndex(s.passages), [s.passages]);
  const [q, setQ] = useState('');
  const [log, setLog] = useState<{ q: string; hits: ReturnType<typeof search> }[]>([]);
  const ask = (text = q) => {
    if (text.trim().length < 4) { notify('error', 'Type a question first'); return; }
    const hits = search(text).filter((h) => h.score > 0.05).slice(0, 2);
    setLog([...log, { q: text, hits }]); setQ('');
    update((st) => st, { actor: 'Ama Serwaa (student)', action: `Asked tutor: “${text.slice(0, 60)}”` });
  };
  return (
    <Panel title="24/7 course tutor" actions={<AiBadge kind="llm-optional" />}>
      <div className="chat">
        {log.length === 0 && <p className="muted small">Answers come only from your lecturer’s notes ({s.passages.length} indexed passages).</p>}
        {log.map((m, i) => (
          <div key={i}>
            <p className="chat__q">{m.q}</p>
            {m.hits.length === 0 ? <p className="chat__a">I could not find this in the course notes. Your question has been flagged for the lecturer.</p> : m.hits.map((h) => (
              <p key={h.p.id} className="chat__a"><LuBookOpen aria-hidden="true" /> <span><b>Slide {h.p.slide} · {h.p.title}:</b> {h.p.text} <small className="muted">(match {h.score.toFixed(2)})</small></span></p>
            ))}
          </div>
        ))}
      </div>
      <form className="chat__form" onSubmit={(e) => { e.preventDefault(); ask(); }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask about this course…" aria-label="Question for the tutor" />
        <button className="btn btn--primary btn--sm" type="submit"><LuSend aria-hidden="true" /> Ask</button>
      </form>
      <div className="chip-row">{['What is a transitive dependency?', 'Difference between WHERE and HAVING', 'What does a foreign key enforce?'].map((x) => <button key={x} className="chip" onClick={() => ask(x)}>{x}</button>)}</div>
    </Panel>
  );
};

const ShortAnswerPanel = ({ update, notify }: Ctx) => {
  const [text, setText] = useState('');
  const submit = () => {
    if (text.trim().split(/\s+/).length < 5) { notify('error', 'Answer too short', 'Write at least a sentence or two.'); return; }
    update((st) => ({ ...st, submissions: [...st.submissions, { id: uid('SB'), studentId: 'S0', answer: text.trim(), status: 'Awaiting lecturer' }] }), { actor: 'Ama Serwaa (student)', action: 'Submitted short answer for lecturer marking' });
    notify('success', 'Answer submitted', 'Your lecturer will confirm the mark.'); setText('');
  };
  return (
    <Panel title="Short-answer question">
      <p><b>{SHORT_Q.question}</b></p>
      <label className="field"><span>Your answer</span><textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} /></label>
      <button className="btn btn--primary" onClick={submit}><LuSend aria-hidden="true" /> Submit</button>
      <p className="model-card">Marked out of 10 against the lecturer’s rubric. A suggested mark is prepared for the lecturer, who confirms it before you see it.</p>
    </Panel>
  );
};

// ------------------------------------------------------------------ Lecturer
const LecturerView = ({ s, update, notify }: Ctx) => {
  const pending = s.submissions.filter((x) => x.status === 'Awaiting lecturer');
  const [marks, setMarks] = useState<Record<string, number>>({});
  const name = (id: string) => (id === 'S0' ? 'Ama Serwaa' : s.students.find((x) => x.id === id)?.name ?? id);
  const confirm = (id: string, ai: number) => {
    const m = marks[id] ?? ai;
    if (!(m >= 0 && m <= 10)) { notify('error', 'Mark must be between 0 and 10'); return; }
    update((st) => ({ ...st, submissions: st.submissions.map((x) => (x.id === id ? { ...x, aiMark: ai, finalMark: m, status: 'Confirmed' } : x)) }),
      { actor: 'Dr. Mensah (lecturer)', action: `${m === ai ? 'Confirmed' : `Adjusted AI mark ${ai} →`} ${m}/10 for ${name(s.submissions.find((x) => x.id === id)!.studentId)}` });
    notify('success', 'Mark released', `${m}/10`);
  };
  const [title, setTitle] = useState(''); const [body, setBody] = useState(''); const [slideNo, setSlideNo] = useState('30');
  const addPassage = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3 || body.trim().split(/\s+/).length < 8) { notify('error', 'Add a title and at least a sentence of notes'); return; }
    update((st) => ({ ...st, passages: [...st.passages, { id: uid('p'), slide: Number(slideNo) || 0, title: title.trim(), text: body.trim() }] }), { actor: 'Dr. Mensah (lecturer)', action: `Indexed notes: slide ${slideNo} “${title.trim()}”` });
    notify('success', 'Notes indexed', 'The tutor can now answer from this passage.'); setTitle(''); setBody('');
  };
  const topics = Object.entries(s.topicStats).map(([t, v]) => ({ t, r: v.correct / v.total })).sort((a, b) => a.r - b.r);
  return (
    <div className="demo-grid">
      <Panel title="Short answers awaiting confirmation" className="span-2" actions={<AiBadge kind="rules" />}>
        {pending.length === 0 ? <div className="empty-inline"><LuCheck aria-hidden="true" /><p>All marks confirmed.</p></div> : (
          <ul className="review-list review-list--text">{pending.map((sb) => {
            const m = markAnswer(sb.answer);
            return (
              <li key={sb.id}>
                <div>
                  <strong>{name(sb.studentId)}</strong>
                  <p className="quote">{sb.answer}</p>
                  <ul className="concepts">{m.hits.map((h) => <li key={h.concept} className={h.found ? 'ok' : 'bad'}>{h.found ? <LuCheck aria-hidden="true" /> : <LuX aria-hidden="true" />} {h.concept} ({h.marks})</li>)}</ul>
                  {m.tooShort && <p className="muted small">Answer is very short; mark capped at 2.</p>}
                  <div className="btn-row">
                    <span>Suggested <b>{m.suggested}/10</b> · similarity to model answer {m.similarity.toFixed(2)}</span>
                    <label className="field field--inline"><span>Final</span><input type="number" min={0} max={10} style={{ width: 70 }} value={marks[sb.id] ?? m.suggested} onChange={(e) => setMarks({ ...marks, [sb.id]: Number(e.target.value) })} /></label>
                    <button className="btn btn--sm btn--primary" onClick={() => confirm(sb.id, m.suggested)}>Confirm & release</button>
                  </div>
                </div>
              </li>
            );
          })}</ul>
        )}
        <HumanReview>The assistant only suggests. Marks are released after the lecturer confirms or edits them; both values are stored.</HumanReview>
      </Panel>
      <Panel title="Topic heatmap · % correct (class)">
        <ul className="heat">{topics.map(({ t, r }) => <li key={t} style={{ ['--h' as string]: `${Math.round(r * 120)}` }}><span>{t}</span><b>{pct(r)}</b></li>)}</ul>
        <p className="muted small">Weakest topic: <b>{topics[0].t}</b>. Consider a revision session.</p>
      </Panel>
      <Panel title="Upload lecture notes">
        <form className="form-stack" onSubmit={addPassage}>
          <div className="form-row"><label className="field"><span>Slide</span><input inputMode="numeric" value={slideNo} onChange={(e) => setSlideNo(e.target.value)} /></label><label className="field"><span>Title</span><input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Views" /></label></div>
          <label className="field"><span>Notes text</span><textarea rows={3} value={body} onChange={(e) => setBody(e.target.value)} placeholder="A view is a stored query that behaves like a virtual table…" /></label>
          <button className="btn btn--primary" type="submit"><LuUpload aria-hidden="true" /> Index passage</button>
        </form>
      </Panel>
    </div>
  );
};

// ------------------------------------------------------------------ Advisor
const AdvisorView = ({ s, update, notify }: Ctx) => {
  const scored = s.students.map((st) => ({ st, r: riskOf(st) })).sort((a, b) => b.r.p - a.r.p);
  const [sel, setSel] = useState(scored[0].st.id);
  const cur = scored.find((x) => x.st.id === sel)!;
  const [action, setAction] = useState('Meeting scheduled');
  const [note, setNote] = useState('');
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (note.trim().length < 10) { notify('error', 'Add a short note (10+ characters)'); return; }
    update((st) => ({ ...st, interventions: [...st.interventions, { id: uid('IV'), studentId: sel, action, note: note.trim(), at: new Date().toISOString() }] }), { actor: 'Mrs. Ofori (advisor)', action: `${action} for ${cur.st.name}` });
    notify('success', 'Intervention recorded'); setNote('');
  };
  return (
    <div className="demo-grid">
      <Panel title="Students by dropout risk" className="span-2" actions={<AiBadge kind="trained" />}>
        <div className="table-wrap"><table className="data-table">
          <thead><tr><th>Student</th><th>Attendance</th><th>Active days</th><th>Avg score</th><th>Trend</th><th>Late</th><th>Risk</th><th aria-label="Select" /></tr></thead>
          <tbody>{scored.map(({ st, r }) => (
            <tr key={st.id} className={st.id === sel ? 'is-active' : undefined}>
              <td><strong>{st.name}</strong></td><td>{pct(st.attendance)}</td><td>{st.activeDays}</td><td>{st.avgScore}</td><td>{st.trend > 0 ? '+' : ''}{st.trend}</td><td>{st.late}</td>
              <td><span className="status-tag" style={{ ['--tone' as string]: r.p >= 0.5 ? '#ef4f6b' : r.p >= 0.3 ? '#f2a03d' : '#3fbf7f' }}>{pct(r.p)}</span></td>
              <td><button className="btn btn--sm btn--ghost" onClick={() => setSel(st.id)}>Review</button></td>
            </tr>
          ))}</tbody>
        </table></div>
        <p className="model-card">{modelCard(DROPOUT_MODEL)}</p>
      </Panel>
      <Panel title={`Why ${cur.st.name} is at ${pct(cur.r.p)} risk`}>
        <ul className="contrib">{cur.r.parts.map((c) => <li key={c.feature}>{humanise(c.feature)} = {c.value} {Math.abs(c.effect) < 0.005 ? 'has no effect on' : c.effect > 0 ? 'raises' : 'lowers'} risk ({c.effect >= 0 ? '+' : ''}{c.effect.toFixed(2)} log-odds)</li>)}</ul>
        <HumanReview>The score prompts a conversation; it is never used to grade or penalise a student.</HumanReview>
      </Panel>
      <Panel title="Record an intervention">
        <form className="form-stack" onSubmit={save}>
          <label className="field"><span>Action</span><select value={action} onChange={(e) => setAction(e.target.value)}><option>Meeting scheduled</option><option>Study plan agreed</option><option>Referred to counselling</option><option>Peer tutor assigned</option></select></label>
          <label className="field"><span>Note</span><textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} /></label>
          <button className="btn btn--primary" type="submit"><LuCheck aria-hidden="true" /> Save</button>
        </form>
        <ul className="list-rows" style={{ marginTop: 12 }}>{s.interventions.filter((i) => i.studentId === sel).map((i) => <li key={i.id} className="list-rows__block"><strong>{i.action}</strong><p>{i.note}</p></li>)}</ul>
      </Panel>
    </div>
  );
};

const AdminView = ({ s }: Ctx) => {
  const risks = s.students.map(riskOf);
  return (
    <div className="demo-grid">
      <div className="kpi-row">
        <Kpi label="Enrolled students" value={s.students.length} note="CS-204 cohort" />
        <Kpi label="At risk (≥ 50%)" value={risks.filter((r) => r.p >= 0.5).length} tone="#ef4f6b" note="trained early-warning model" />
        <Kpi label="Marks awaiting lecturer" value={s.submissions.filter((x) => x.status === 'Awaiting lecturer').length} tone="#f2a03d" />
        <Kpi label="Indexed note passages" value={s.passages.length} tone="#7b6cf6" />
      </div>
      <Panel title="Question bank by difficulty"><BarChart label="Questions per difficulty band" data={['< -1', '-1 to 0', '0 to 1', '> 1'].map((l, i) => ({ label: l, value: BANK.filter((q) => (i === 0 ? q.b < -1 : i === 1 ? q.b >= -1 && q.b < 0 : i === 2 ? q.b >= 0 && q.b < 1 : q.b >= 1)).length, color: '#7b6cf6' }))} /></Panel>
      <Panel title="Activity log"><AuditLog entries={s.audit} /></Panel>
    </div>
  );
};
