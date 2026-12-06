import React, { useMemo, useState } from 'react';
import { LuBriefcase, LuScale, LuCalendarClock, LuUpload, LuFileText, LuSend, LuSearch, LuCheck, LuTriangleAlert } from 'react-icons/lu';
import { useDemoState, uid } from '../../core/demoStore';
import { useToast } from '../../core/toast';
import { extractText, DocumentError } from '../../core/documents';
import { AiBadge, AuditLog, DemoShell, HumanReview, Kpi, Panel } from '../../components/demo';
import { extractObligations, highlightRisks, searchClauses, splitClauses, summarise, type Flag } from './ai';
import { LIBRARY, SAMPLE_CONTRACT, seedLegal, type ContractRec, type Decision, type LegalState } from './seed';

type Ctx = { s: LegalState; update: ReturnType<typeof useDemoState<LegalState>>['update']; notify: ReturnType<typeof useToast>['notify'] };
const LEVEL_TONE: Record<string, string> = { High: '#ef4f6b', Medium: '#f2a03d', Low: '#8a9bb0' };
const fmt = (iso: string) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const daysLeft = (iso: string) => Math.ceil((new Date(iso + 'T23:59:59Z').getTime() - Date.now()) / 864e5);
const analyse = (c: ContractRec, us = 'Customer', them = 'Supplier') => {
  const clauses = splitClauses(c.text);
  return { clauses, flags: highlightRisks(clauses, us, them), summary: summarise(clauses), dates: extractObligations(clauses, c.text, [us, them]) };
};

export default function LegalDemo({ presenter, slide, initialRole }: { presenter?: boolean; slide?: string; initialRole?: string }) {
  const { state: s, update, reset } = useDemoState<LegalState>('12', seedLegal);
  const { notify } = useToast();
  const [role, setRole] = useState(initialRole ?? 'client');
  const ctx: Ctx = { s, update, notify };
  return (
    <DemoShell systemNum="12" title="Legal & Contracts" presenter={presenter} slide={slide} role={role} setRole={setRole}
      onReset={() => { reset(); notify('info', 'Demo reset', 'Contracts and obligations restored.'); }}
      roles={[
        { id: 'client', label: 'Business user', icon: <LuBriefcase /> },
        { id: 'lawyer', label: 'Lawyer / paralegal', icon: <LuScale /> },
        { id: 'compliance', label: 'Compliance officer', icon: <LuCalendarClock /> },
      ]}>
      {role === 'client' && <ClientView {...ctx} />}
      {role === 'lawyer' && <LawyerView {...ctx} />}
      {role === 'compliance' && <ComplianceView {...ctx} />}
    </DemoShell>
  );
}

const FlagList = ({ flags }: { flags: Flag[] }) => (
  <ul className="flag-list">{flags.map((f) => (
    <li key={f.id} style={{ ['--tone' as string]: LEVEL_TONE[f.level] }}>
      <div><span className="status-tag" style={{ ['--tone' as string]: LEVEL_TONE[f.level] }}>{f.level}</span> <strong>Clause {f.clause} · {f.type}</strong></div>
      <p>{f.why}</p><p className="small muted">Suggested fix: {f.suggest}</p>
    </li>
  ))}</ul>
);

// ------------------------------------------------------------------ Client
const ClientView = ({ s, update, notify }: Ctx) => {
  const [text, setText] = useState('');
  const [title, setTitle] = useState('');
  const [counterparty, setCounterparty] = useState('');
  const [source, setSource] = useState('');
  const [busy, setBusy] = useState(false);
  const mine = s.contracts.filter((c) => c.text);
  const [openId, setOpenId] = useState<string | null>(mine[mine.length - 1]?.id ?? null);
  const current = s.contracts.find((c) => c.id === openId && c.text);
  const result = useMemo(() => (current ? analyse(current) : null), [current]);
  const onFile = async (f?: File) => {
    if (!f) return;
    setBusy(true);
    try { const r = await extractText(f); setText(r.text); setSource(`${f.name} (${r.kind.toUpperCase()}${r.pages ? `, ${r.pages} pages` : ''})`); setTitle(f.name.replace(/\.[^.]+$/, '')); notify('success', 'Document read', `${r.text.length.toLocaleString()} characters extracted`); }
    catch (e) { notify('error', 'Could not read document', e instanceof DocumentError ? e.message : 'Try a PDF, DOCX or TXT file under 5 MB.'); }
    finally { setBusy(false); }
  };
  const sample = () => { setText(SAMPLE_CONTRACT); setTitle('Supply and services agreement'); setCounterparty('Kente Office Supplies Ltd'); setSource('Sample contract'); };
  const run = (e: React.FormEvent) => {
    e.preventDefault();
    if (text.trim().length < 200) { notify('error', 'Contract text too short', 'Upload a contract or load the sample.'); return; }
    if (!title.trim() || !counterparty.trim()) { notify('error', 'Add a title and the other party’s name'); return; }
    const id = uid('C');
    const rec: ContractRec = { id, title: title.trim(), counterparty: counterparty.trim(), text, source, status: 'Analysed', decisions: {}, at: new Date().toISOString() };
    const a = analyse(rec);
    update((x) => ({ ...x, contracts: [...x.contracts, rec] }), { actor: 'Client Brightpath Logistics', action: `Analysed “${rec.title}”: ${a.flags.filter((f) => f.level === 'High').length} high, ${a.flags.filter((f) => f.level === 'Medium').length} medium risks` });
    setOpenId(id); setText('');
    notify('success', 'Contract analysed', `${a.flags.length} risks found in ${a.clauses.length} clauses.`);
  };
  const request = () => {
    if (!current) return;
    update((x) => ({ ...x, contracts: x.contracts.map((c) => (c.id === current.id ? { ...c, status: 'In review' } : c)) }), { actor: 'Client Brightpath Logistics', action: `Requested lawyer review of “${current.title}”` });
    notify('success', 'Review requested', 'A lawyer will review the flagged clauses.');
  };
  const high = result?.flags.filter((f) => f.level === 'High').length ?? 0;
  return (
    <div className="demo-grid">
      <Panel title="Check a contract before you sign" className="span-2">
        <form className="form-stack" onSubmit={run}>
          <div className="btn-row">
            <label className="btn btn--ghost btn--sm"><LuUpload aria-hidden="true" /> Upload contract (PDF, DOCX, TXT)<input type="file" accept=".pdf,.docx,.txt" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} /></label>
            <button type="button" className="btn btn--ghost btn--sm" onClick={sample}><LuFileText aria-hidden="true" /> Load sample contract</button>
            {busy && <span className="muted small">Reading…</span>}{source && <span className="muted small">{source}</span>}
          </div>
          <div className="form-row">
            <label className="field"><span>Contract title</span><input value={title} onChange={(e) => setTitle(e.target.value)} /></label>
            <label className="field"><span>Other party</span><input value={counterparty} onChange={(e) => setCounterparty(e.target.value)} /></label>
          </div>
          <label className="field"><span>Contract text (you are the “Customer”)</span><textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} /></label>
          <button className="btn btn--primary" type="submit">Analyse contract</button>
        </form>
      </Panel>
      {current && result && (
        <>
          <Panel title={`Risks · ${current.title}`} actions={<AiBadge kind="rules" />}>
            <p className={`alert ${high ? 'alert--danger' : 'alert--ok'}`}>{high ? <LuTriangleAlert aria-hidden="true" /> : <LuCheck aria-hidden="true" />} {high} high · {result.flags.length - high} medium/low risks in {result.clauses.length} clauses</p>
            <FlagList flags={result.flags} />
            <div className="btn-row" style={{ marginTop: 10 }}>
              <span>Status: <b>{current.status}</b>{current.reviewer ? ` by ${current.reviewer}` : ''}</span>
              {current.status === 'Analysed' && <button className="btn btn--primary btn--sm" onClick={request}><LuSend aria-hidden="true" /> Request lawyer review</button>}
            </div>
            {current.status.startsWith('Approved') && (
              <ul className="list-rows" style={{ marginTop: 8 }}>{Object.entries(current.decisions).map(([fid, d]) => (
                <li key={fid}><strong>Clause {fid.split('-')[0]}</strong><span>{d.decision}{d.std ? `: ${LIBRARY.find((l) => l.id === d.std)?.title}` : ''}{d.note ? ` — ${d.note}` : ''}</span></li>
              ))}</ul>
            )}
          </Panel>
          <Panel title="In plain language" actions={<AiBadge kind="llm-optional" />}>
            <ol className="seq seq--single">{result.summary.map((x, i) => <li key={i}>{x}</li>)}</ol>
            <h4>Key dates</h4>
            <ul className="list-rows">{result.dates.obligations.filter((o) => o.due).map((o, i) => <li key={i}><strong>{fmt(o.due!)}</strong><span className="small">{o.text}</span></li>)}</ul>
            <p className="model-card">Extractive summary with a plain-English glossary. This is assistance, not legal advice; a lawyer signs off the review.</p>
          </Panel>
        </>
      )}
      {mine.length > 1 && (
        <Panel title="My contracts" className="span-2">
          <ul className="list-rows">{mine.map((c) => <li key={c.id}><strong>{c.title}</strong><span>{c.counterparty} · {c.status}</span><button className="btn btn--sm btn--ghost" onClick={() => setOpenId(c.id)}>Open</button></li>)}</ul>
        </Panel>
      )}
    </div>
  );
};

// ------------------------------------------------------------------ Lawyer
const LawyerView = ({ s, update, notify }: Ctx) => {
  const queue = s.contracts.filter((c) => c.status === 'In review');
  const [id, setId] = useState<string | null>(queue[0]?.id ?? null);
  const c = s.contracts.find((x) => x.id === id) ?? queue[0];
  const a = useMemo(() => (c?.text ? analyse(c) : null), [c]);
  const [dec, setDec] = useState<Record<string, { decision: Decision; std?: string; note?: string }>>({});
  const [q, setQ] = useState('stop the contract rolling over');
  const hits = useMemo(() => searchClauses(q, LIBRARY), [q]);
  const set = (fid: string, patch: Partial<{ decision: Decision; std?: string; note?: string }>) => setDec((d) => ({ ...d, [fid]: { decision: 'Accept risk', ...d[fid], ...patch } }));
  const signOff = () => {
    if (!c || !a) return;
    const missing = a.flags.filter((f) => f.level === 'High' && !dec[f.id]);
    if (missing.length) { notify('error', 'Decide every high-risk flag', `${missing.length} still open (clauses ${missing.map((m) => m.clause).join(', ')}).`); return; }
    const bad = Object.entries(dec).find(([, d]) => (d.decision === 'Replace with standard clause' && !d.std) || (d.decision === 'Negotiate' && !(d.note && d.note.trim().length >= 5)));
    if (bad) { notify('error', 'Complete each decision', `Choose a standard clause or write negotiation notes for clause ${bad[0].split('-')[0]}.`); return; }
    const changes = Object.values(dec).filter((d) => d.decision !== 'Accept risk').length;
    const obligations = a.dates.obligations.map((o) => ({ id: uid('O'), contract: c.id, text: o.text, owner: o.owner, due: o.due, recurrence: o.recurrence, kind: o.kind, status: 'Open' as const }));
    update((x) => ({ ...x, contracts: x.contracts.map((y) => (y.id === c.id ? { ...y, status: changes ? 'Approved with changes' : 'Approved as is', decisions: dec, reviewer: 'Lawyer Mansa Owusu' } : y)), obligations: [...x.obligations, ...obligations] }),
      { actor: 'Lawyer Mansa Owusu', action: `Signed off “${c.title}”: ${changes} change(s); ${obligations.length} obligations sent to compliance` });
    notify('success', 'Review signed off', `${changes} change(s) required · ${obligations.length} obligations added to the calendar.`);
    setDec({}); setId(null);
  };
  if (!c || !a) return (
    <div className="demo-grid"><Panel title="Review queue" className="span-2"><div className="empty-inline"><LuCheck aria-hidden="true" /><p>No contracts waiting. As the business user, analyse the sample contract and request a review.</p></div></Panel>
      <Panel title="Clause library search" className="span-2" actions={<AiBadge kind="rules" />}><LibrarySearch q={q} setQ={setQ} hits={hits} /></Panel></div>
  );
  return (
    <div className="demo-grid">
      <Panel title={`Review · ${c.title} · ${c.counterparty}`} className="span-2" actions={<AiBadge kind="rules" />}>
        {queue.length > 1 && <label className="field field--inline"><span>Queue</span><select value={c.id} onChange={(e) => { setId(e.target.value); setDec({}); }}>{queue.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select></label>}
        <ul className="review-clauses">{a.flags.map((f) => {
          const clause = a.clauses.find((k) => k.no === f.clause)!;
          const d = dec[f.id];
          const matches = searchClauses(`${f.stdHint} ${clause.text}`, LIBRARY);
          return (
            <li key={f.id} style={{ ['--tone' as string]: LEVEL_TONE[f.level] }}>
              <div><span className="status-tag" style={{ ['--tone' as string]: LEVEL_TONE[f.level] }}>{f.level}</span> <strong>Clause {f.clause} · {f.type}</strong></div>
              <blockquote className="quote">{clause.text}</blockquote>
              <p className="small">{f.why}</p>
              <label className="field field--inline"><span>Decision</span>
                <select aria-label={`Decision for clause ${f.clause} ${f.type}`} value={d?.decision ?? ''} onChange={(e) => set(f.id, { decision: e.target.value as Decision, std: e.target.value === 'Replace with standard clause' ? matches[0]?.clause.id : undefined })}>
                  <option value="" disabled>Choose…</option><option>Accept risk</option><option>Replace with standard clause</option><option>Negotiate</option>
                </select></label>
              {d?.decision === 'Replace with standard clause' && (
                <div className="matches">{matches.map((m) => (
                  <label key={m.clause.id} className={`match${d.std === m.clause.id ? ' is-active' : ''}`}>
                    <input type="radio" name={`std-${f.id}`} checked={d.std === m.clause.id} onChange={() => set(f.id, { std: m.clause.id })} />
                    <span><b>{m.clause.title}</b> <small>similarity {m.score.toFixed(2)}</small><br /><span className="small">{m.clause.text}</span></span>
                  </label>
                ))}</div>
              )}
              {d?.decision === 'Negotiate' && <input className="inline-input" placeholder="Negotiation position (e.g. 30-day notice, cap at 12 months)" value={d.note ?? ''} onChange={(e) => set(f.id, { note: e.target.value })} />}
            </li>
          );
        })}</ul>
        <button className="btn btn--primary" onClick={signOff}><LuCheck aria-hidden="true" /> Sign off review</button>
        <HumanReview>The system flags and suggests; only the lawyer decides and signs off. Decisions are stored with the clause and the standard wording used.</HumanReview>
      </Panel>
      <Panel title="Clause library search" className="span-2" actions={<AiBadge kind="rules" />}><LibrarySearch q={q} setQ={setQ} hits={hits} /></Panel>
    </div>
  );
};

const LibrarySearch = ({ q, setQ, hits }: { q: string; setQ: (v: string) => void; hits: ReturnType<typeof searchClauses> }) => (
  <>
    <label className="field"><span><LuSearch aria-hidden="true" /> Describe the clause you need</span><input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search clause library" /></label>
    {hits.length === 0 ? <p className="muted">No close match. Try other words.</p> : (
      <ul className="list-rows" style={{ marginTop: 8 }}>{hits.map((h) => <li key={h.clause.id} className="list-rows__block"><strong>{h.clause.title} · {h.clause.category} · {h.score.toFixed(2)}</strong><span className="small">{h.clause.text}</span></li>)}</ul>
    )}
  </>
);

// ------------------------------------------------------------------ Compliance
const ComplianceView = ({ s, update, notify }: Ctx) => {
  const open = s.obligations.filter((o) => o.status === 'Open');
  const dated = open.filter((o) => o.due).sort((a, b) => a.due!.localeCompare(b.due!));
  const other = open.filter((o) => !o.due);
  const overdue = dated.filter((o) => daysLeft(o.due!) < 0);
  const soon = dated.filter((o) => daysLeft(o.due!) >= 0 && daysLeft(o.due!) <= 30);
  const [sel, setSel] = useState<string | null>(null);
  const [evidence, setEvidence] = useState('');
  const done = (e: React.FormEvent) => {
    e.preventDefault();
    if (evidence.trim().length < 8) { notify('error', 'Add evidence', 'Describe the document or reference that proves completion.'); return; }
    const o = s.obligations.find((x) => x.id === sel)!;
    update((x) => ({ ...x, obligations: x.obligations.map((y) => (y.id === sel ? { ...y, status: 'Done', evidence: evidence.trim() } : y)) }), { actor: 'Compliance Officer Efua', action: `Completed: ${o.text} — evidence: ${evidence.trim()}` });
    notify('success', 'Obligation completed'); setSel(null); setEvidence('');
  };
  const tone = (d: number) => (d < 0 ? '#ef4f6b' : d <= 30 ? '#f2a03d' : '#3fbf7f');
  return (
    <div className="demo-grid">
      <div className="kpi-row">
        <Kpi label="Open obligations" value={open.length} />
        <Kpi label="Overdue" value={overdue.length} tone="#ef4f6b" />
        <Kpi label="Due in 30 days" value={soon.length} tone="#f2a03d" />
        <Kpi label="Contracts on file" value={s.contracts.length} />
      </div>
      <Panel title="Deadline calendar" className="span-2" actions={<AiBadge kind="rules" />}>
        <ul className="list-rows">{dated.map((o) => {
          const d = daysLeft(o.due!);
          return (
            <li key={o.id}><span className="status-tag" style={{ ['--tone' as string]: tone(d) }}>{d < 0 ? `Overdue ${-d} d` : d === 0 ? 'Today' : `${d} days`}</span>
              <strong>{fmt(o.due!)}</strong><span className="small">{o.text} · {o.owner}{o.recurrence ? ` · ${o.recurrence}` : ''}</span>
              <button className="btn btn--sm btn--ghost" onClick={() => setSel(o.id)}>Mark done</button></li>
          );
        })}</ul>
        {sel && (
          <form className="form-row" style={{ marginTop: 10 }} onSubmit={done}>
            <label className="field"><span>Evidence for “{s.obligations.find((o) => o.id === sel)?.text.slice(0, 50)}…”</span><input value={evidence} onChange={(e) => setEvidence(e.target.value)} placeholder="e.g. Certificate FS-2026-118 uploaded" /></label>
            <button className="btn btn--primary" type="submit">Save</button>
          </form>
        )}
      </Panel>
      <Panel title="Standing duties (triggered by events)">
        {other.length === 0 ? <p className="muted">None yet. They appear when a lawyer signs off a contract.</p> : <ul className="list-rows">{other.map((o) => <li key={o.id} className="list-rows__block"><strong>{o.kind} · {o.owner}</strong><span className="small">{o.text} ({o.recurrence})</span></li>)}</ul>}
      </Panel>
      <Panel title="Activity log"><AuditLog entries={s.audit} /></Panel>
    </div>
  );
};
