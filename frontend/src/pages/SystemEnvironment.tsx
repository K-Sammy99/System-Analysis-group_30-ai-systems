import React, { useEffect, useState } from 'react';
import {
  LuPanelLeftClose, LuPanelLeftOpen, LuPlay, LuPresentation, LuArrowRight, LuCircleCheck, LuCircleX, LuUsers, LuTarget, LuFileDown,
} from 'react-icons/lu';
import type { SystemSummary } from '../data/systems';
import { ALL_SYSTEMS, systemCode, systemLabel } from '../data/systems';
import { OriginalProposal, PDF_URL } from '../components/OptionOne';
import { DEMO_TOURS } from '../data/demoTours';
import { SCREENSHOTS } from '../data/images';
import type { FullSystem } from '../systems/registry';
import { href, navigate } from '../core/router';
import { useReveal } from '../core/motion';
import { Breadcrumbs } from './Pages';
import { SystemArt } from '../components/SystemArt';
import { SystemIcon } from '../components/icons';
import { AiBadge } from '../components/demo';
import { DiagramFrame } from '../diagrams/DiagramFrame';
import { UseCaseDiagram } from '../diagrams/UseCaseDiagram';
import { Dfd0Diagram, Dfd1Diagram } from '../diagrams/DfdDiagrams';
import { ErdDiagram } from '../diagrams/ErdDiagram';
import { ArchitectureDiagram, GanttChart } from '../diagrams/ArchitectureDiagram';

export const SECTIONS = [
  ['A', 'overview', 'System overview'], ['B', 'problem', 'Problem statement'], ['C', 'objectives', 'Objectives'],
  ['D', 'stakeholders', 'Stakeholders'], ['E', 'scope', 'Scope'], ['F', 'functional', 'Functional requirements'],
  ['G', 'nonfunctional', 'Non-functional requirements'], ['H', 'ai', 'Four AI modules'], ['I', 'usecase', 'Use-case diagram'],
  ['J', 'dfd0', 'DFD Level 0'], ['K', 'dfd1', 'DFD Level 1'], ['L', 'erd', 'Entity Relationship Diagram'],
  ['M', 'architecture', 'Layered architecture'], ['N', 'mockups', 'Interface mockups'], ['O', 'demo', 'Live demonstration'],
  ['P', 'feasibility', 'Feasibility'], ['Q', 'stack', 'Technology stack'], ['R', 'timeline', '12-week timeline'], ['S', 'conclusion', 'Conclusion & future work'],
] as const;

const readCollapsed = () => { try { return window.localStorage.getItem('g30-sidebar') === '1'; } catch { return false; } };

const Sidebar = ({ s, active, collapsed, setCollapsed }: { s: SystemSummary; active: string; collapsed: boolean; setCollapsed: (c: boolean) => void }) => (
  <aside className={`env-sidebar${collapsed ? ' is-collapsed' : ''}`} aria-label={`${s.short} sections`}>
    <div className="env-sidebar__head">
      {!collapsed && <span className="env-sidebar__title"><SystemIcon name={s.icon} size={16} /> {systemLabel(s)}</span>}
      <button className="icon-btn icon-btn--sm" onClick={() => setCollapsed(!collapsed)} aria-expanded={!collapsed} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} data-tip={collapsed ? 'Expand' : 'Collapse'}>
        {collapsed ? <LuPanelLeftOpen /> : <LuPanelLeftClose />}
      </button>
    </div>
    <nav>
      <ol className="env-nav">
        {SECTIONS.map(([letter, id, name]) => (
          <li key={id}>
            <a href={`#/systems/${s.num}?s=${id}`} className={active === id ? 'is-active' : undefined} aria-current={active === id ? 'location' : undefined}
              onClick={(e) => { e.preventDefault(); document.getElementById(`sec-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); history.replaceState(null, '', `#/systems/${s.num}?s=${id}`); }}
              data-tip={collapsed ? name : undefined}>
              <span className="env-nav__letter">{letter}</span>{!collapsed && <span>{name}</span>}
            </a>
          </li>
        ))}
      </ol>
    </nav>
    {!collapsed && (
      <label className="field env-sidebar__switch"><span>Switch system</span>
        <select value={s.num} onChange={(e) => navigate(`/systems/${e.target.value}`)}>
          {ALL_SYSTEMS.map((x) => <option key={x.num} value={x.num}>{systemCode(x)} · {x.short}</option>)}
        </select>
      </label>
    )}
  </aside>
);

const Section = ({ id, letter, title, children, lead }: { id: string; letter: string; title: string; children: React.ReactNode; lead?: string }) => (
  <section id={`sec-${id}`} className="env-section" data-reveal aria-labelledby={`h-${id}`}>
    <span className="env-section__letter" aria-hidden="true">{letter}</span>
    <h2 id={`h-${id}`}>{title}</h2>
    {lead && <p className="muted">{lead}</p>}
    {children}
  </section>
);

export const SystemEnvironment = ({ s, full, initialSection }: { s: SystemSummary; full: FullSystem; initialSection?: string }) => {
  const d = full.def;
  const [collapsed, setCollapsedState] = useState(readCollapsed);
  const setCollapsed = (c: boolean) => { setCollapsedState(c); try { window.localStorage.setItem('g30-sidebar', c ? '1' : '0'); } catch { /* ignore */ } };
  const [active, setActive] = useState('overview');
  const ref = useReveal<HTMLDivElement>([s.num]);

  useEffect(() => {
    if (initialSection) setTimeout(() => document.getElementById(`sec-${initialSection}`)?.scrollIntoView({ block: 'start' }), 80);
  }, [initialSection]);
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver((entries) => {
      const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (vis[0]) setActive(vis[0].target.id.replace('sec-', ''));
    }, { rootMargin: '-80px 0px -60% 0px' });
    document.querySelectorAll('.env-section').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [s.num]);

  const dn = `${s.num}-${s.slug}`;
  return (
    <div className="page" ref={ref} style={{ ['--accent' as string]: s.accent }}>
      <header className="system-hero">
        <div className="container system-hero__grid">
          <div>
            <Breadcrumbs items={[{ label: 'Systems', to: '/systems' }, { label: `${systemCode(s)} · ${s.short}` }]} />
            <span className="pill pill--accent"><SystemIcon name={s.icon} size={14} /> {systemLabel(s)} · {s.category}</span>
            <h1>{s.name}</h1>
            <p className="lead">{s.tagline}</p>
            <div className="hero__actions">
              <a className="btn btn--primary" href={href(`/systems/${s.num}/demo`)}><LuPlay aria-hidden="true" /> Live Demo</a>
              <a className="btn btn--ghost" href={href(`/present/${s.num}`)}><LuPresentation aria-hidden="true" /> Presentation</a>
              {s.num === '00' && <a className="btn btn--ghost" href={PDF_URL} download data-pdf><LuFileDown aria-hidden="true" /> Original proposal (PDF)</a>}
            </div>
          </div>
          <SystemArt system={s} height={240} />
        </div>
      </header>

      {s.num === '00' && (
        <section className="container proposal-section" aria-labelledby="proposal-title">
          <h2 id="proposal-title">The original proposal</h2>
          <p className="muted">Option 1 is Group 30’s first project: the 13-page proposal below. Every section on this page, the diagrams, the slides and the live demo are built from it. Select a page to read it full size.</p>
          <OriginalProposal />
        </section>
      )}
      <div className={`container env-layout${collapsed ? ' is-collapsed' : ''}`}>
        <Sidebar s={s} active={active} collapsed={collapsed} setCollapsed={setCollapsed} />
        <div className="env-content">
          <Section id="overview" letter="A" title="System overview">
            {d.overview.map((p) => <p key={p}>{p}</p>)}
          </Section>
          <Section id="problem" letter="B" title="Problem statement">
            <ul className="problem-list">{d.problems.map((p) => <li key={p}><LuCircleX aria-hidden="true" /><span>{p}</span></li>)}</ul>
          </Section>
          <Section id="objectives" letter="C" title="Objectives">
            <ul className="problem-list problem-list--good">{d.objectives.map((p) => <li key={p}><LuTarget aria-hidden="true" /><span>{p}</span></li>)}</ul>
          </Section>
          <Section id="stakeholders" letter="D" title="Stakeholders">
            <div className="card-row">{d.stakeholders.map((st) => (
              <div key={st.role} className="info-card"><h3><LuUsers aria-hidden="true" /> {st.role}</h3><ul className="dot-list">{st.duties.map((x) => <li key={x}>{x}</li>)}</ul></div>
            ))}</div>
          </Section>
          <Section id="scope" letter="E" title="Scope">
            <div className="two-col">
              <div className="info-card"><h3><LuCircleCheck aria-hidden="true" /> In scope</h3><ul className="dot-list">{d.scope.inScope.map((x) => <li key={x}>{x}</li>)}</ul></div>
              <div className="info-card info-card--muted"><h3><LuCircleX aria-hidden="true" /> Out of scope (future work)</h3><ul className="dot-list">{d.scope.outOfScope.map((x) => <li key={x}>{x}</li>)}</ul></div>
            </div>
          </Section>
          <Section id="functional" letter="F" title="Functional requirements" lead="Requirements marked AI depend on one of the four AI modules.">
            <table className="data-table req-table"><tbody>{d.functional.map((r) => (
              <tr key={r.id}><th scope="row">{r.id}</th><td>{r.text}</td><td>{r.ai && <span className="status-tag" style={{ ['--tone' as string]: '#1fd1c1' }}>AI</span>}</td></tr>
            ))}</tbody></table>
          </Section>
          <Section id="nonfunctional" letter="G" title="Non-functional requirements">
            <div className="nfr-grid">{d.nonFunctional.map((n) => <div key={n.category} className="info-card"><h3>{n.category}</h3><p>{n.text}</p></div>)}</div>
          </Section>
          <Section id="ai" letter="H" title="Four AI modules" lead="Each module answers one problem from section B. The badge states exactly what runs on this platform.">
            <div className="ai-cards">{d.aiModules.map((m, i) => (
              <article key={m.name} className="ai-card">
                <header><span className="ai-card__n">{i + 1}</span><div><h3>{m.name}</h3><span className="muted small">{m.technique}</span></div><AiBadge kind={m.implementation} /></header>
                <p><b>Problem:</b> {m.problem}</p>
                <p>{m.howItWorks}</p>
                <dl className="mini-facts mini-facts--stack">
                  <div><dt>Inputs</dt><dd>{m.inputs.join(', ')}</dd></div>
                  <div><dt>Output</dt><dd>{m.output}</dd></div>
                  <div><dt>On this platform</dt><dd>{m.implementationNote}</dd></div>
                  {m.humanReview && <div><dt>Human review</dt><dd>{m.humanReview}</dd></div>}
                </dl>
              </article>
            ))}</div>
          </Section>
          <Section id="usecase" letter="I" title="Use-case diagram" lead="Actors, the system boundary, associations and «include»/«extend» relationships. Teal use cases are AI-powered.">
            <DiagramFrame label={`${s.short} use-case diagram`} filename={`${dn}-use-case`}><UseCaseDiagram def={d} title={`${s.short} use-case diagram`} /></DiagramFrame>
          </Section>
          <Section id="dfd0" letter="J" title="Data Flow Diagram – Level 0 (context)" lead="The whole system as process 0 with its external entities and named data flows.">
            <DiagramFrame label={`${s.short} DFD Level 0`} filename={`${dn}-dfd0`}><Dfd0Diagram def={d} title={`${s.short} DFD Level 0`} systemName={s.short} /></DiagramFrame>
          </Section>
          <Section id="dfd1" letter="K" title="Data Flow Diagram – Level 1" lead="Numbered sub-processes, data stores and labelled flows. Every context-level flow reappears here, so the two levels balance.">
            <DiagramFrame label={`${s.short} DFD Level 1`} filename={`${dn}-dfd1`}><Dfd1Diagram def={d} title={`${s.short} DFD Level 1`} /></DiagramFrame>
          </Section>
          <Section id="erd" letter="L" title="Entity Relationship Diagram" lead={`${d.erd.entities.length} entities with primary and foreign keys, relationship names and crow’s-foot cardinality.`}>
            <DiagramFrame label={`${s.short} ERD`} filename={`${dn}-erd`}><ErdDiagram def={d} title={`${s.short} entity relationship diagram`} /></DiagramFrame>
          </Section>
          <Section id="architecture" letter="M" title="Layered system architecture">
            <DiagramFrame label={`${s.short} architecture`} filename={`${dn}-architecture`}><ArchitectureDiagram def={d} roles={d.stakeholders.map((x) => x.role)} title={`${s.short} four-layer architecture`} /></DiagramFrame>
          </Section>
          <Section id="mockups" letter="N" title="User interface mockups" lead="Wireframes of the three main screens; the live demo (section O) implements them.">
            <div className="mockup-row">{d.mockups.map((m) => <Mockup key={m.title} m={m} />)}</div>
          </Section>
          <Section id="demo" letter="O" title="Live interactive demonstration">
            <div className="demo-teaser">
              <div>
                <p>The demo runs the real workflows with fictional records. {DEMO_TOURS[s.num]}</p>
                <a className="btn btn--primary" href={href(`/systems/${s.num}/demo`)}><LuPlay aria-hidden="true" /> Open the live demo <LuArrowRight aria-hidden="true" /></a>
              </div>
              <ul className="dot-list">{d.stakeholders.map((x) => <li key={x.role}>{x.role} view</li>)}</ul>
            </div>
            {(SCREENSHOTS[s.slug] ?? []).length > 0 && (
              <div className="shot-gallery" data-shots>
                {SCREENSHOTS[s.slug].map((sh) => (
                  <a key={sh.file} className="shot" href={href(`/systems/${s.num}/demo`)}>
                    <img src={sh.thumb} srcSet={`${sh.thumb} 480w, ${sh.file} ${sh.width}w`} sizes="(max-width: 700px) 90vw, 33vw" width={480} height={Math.round(480 * sh.height / sh.width)} loading="lazy" decoding="async"
                      alt={`Screenshot of the ${s.short} live demo in the ${sh.label} view (fictional data)`} />
                    <span>{sh.label} view</span>
                  </a>
                ))}
              </div>
            )}
          </Section>
          <Section id="feasibility" letter="P" title="Feasibility analysis">
            <div className="nfr-grid">{(['technical', 'economic', 'operational', 'schedule'] as const).map((k) => (
              <div key={k} className="info-card"><h3>{k[0].toUpperCase() + k.slice(1)} feasibility</h3><p>{d.feasibility[k]}</p></div>
            ))}</div>
          </Section>
          <Section id="stack" letter="Q" title="Technology stack">
            <div className="stack-grid">{d.techStack.map((t) => <div key={t.layer} className="info-card"><h3>{t.layer}</h3><ul className="tag-list">{t.items.map((i) => <li key={i} className="tag">{i}</li>)}</ul></div>)}</div>
          </Section>
          <Section id="timeline" letter="R" title="12-week implementation timeline">
            <DiagramFrame label={`${s.short} Gantt chart`} filename={`${dn}-gantt`}><GanttChart def={d} title={`${s.short} 12-week Gantt chart`} /></DiagramFrame>
            <table className="data-table data-table--compact"><thead><tr><th>Task</th><th>Weeks</th><th>Deliverable</th></tr></thead>
              <tbody>{d.timeline.map((t) => <tr key={t.name}><td>{t.name}</td><td>{t.start === t.end ? t.start : `${t.start}–${t.end}`}</td><td>{t.deliverable}</td></tr>)}</tbody></table>
          </Section>
          <Section id="conclusion" letter="S" title="Conclusion and future improvements">
            <ul className="dot-list">{d.conclusion.summary.map((x) => <li key={x}>{x}</li>)}</ul>
            <div className="two-col">
              <div className="info-card"><h3>Benefits</h3><ul className="dot-list">{d.conclusion.benefits.map((x) => <li key={x}>{x}</li>)}</ul></div>
              <div className="info-card"><h3>Future improvements</h3><ul className="dot-list">{d.conclusion.future.map((x) => <li key={x}>{x}</li>)}</ul></div>
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
};

export const Mockup = ({ m }: { m: { title: string; role: string; lines: string[]; highlight?: string } }) => (
  <figure className="mockup">
    <div className="mockup__chrome"><span /><span /><span /><small>{m.role}</small></div>
    <div className="mockup__screen">
      <strong>{m.title}</strong>
      {m.lines.map((l) => {
        if (m.highlight && l.includes(m.highlight)) {
          const [a, b] = l.split(m.highlight);
          return <p key={l}>{a}<mark>{m.highlight}</mark>{b}</p>;
        }
        return <p key={l}>{l}</p>;
      })}
      <div className="mockup__bars"><i /><i /><i /></div>
    </div>
  </figure>
);
