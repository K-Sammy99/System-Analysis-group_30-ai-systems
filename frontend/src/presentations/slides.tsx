import React from 'react';
import { LuCircleX, LuTarget, LuUsers, LuCircleCheck, LuPlay, LuCpu, LuTrendingUp, LuShieldCheck, LuRocket, LuCircleHelp } from 'react-icons/lu';
import { systemLabel, type SystemSummary } from '../data/systems';
import type { SystemDefinition } from '../systems/types';
import { href } from '../core/router';
import { SystemArt } from '../components/SystemArt';
import { AiBadge } from '../components/demo';
import { DiagramFrame } from '../diagrams/DiagramFrame';
import { UseCaseDiagram } from '../diagrams/UseCaseDiagram';
import { Dfd0Diagram, Dfd1Diagram } from '../diagrams/DfdDiagrams';
import { ErdDiagram } from '../diagrams/ErdDiagram';
import { ArchitectureDiagram, GanttChart } from '../diagrams/ArchitectureDiagram';
import { Mockup } from '../pages/SystemEnvironment';
import { SCREENSHOTS } from '../data/images';

// The 13-slide Group 30 deck standard, generated from a system definition.
// Slides are laid out on a fixed 1280×720 canvas and scaled to fit the screen.

export interface Slide { n: number; title: string; kicker: string; body: React.ReactNode; notes: string; diagram?: boolean }

const Frame = ({ s, n, kicker, title, children, className }: { s: SystemSummary; n: number; kicker: string; title: string; children: React.ReactNode; className?: string }) => (
  <div className={`slide__inner ${className ?? ''}`}>
    <header className="slide__head">
      <span className="slide__kicker">{kicker}</span>
      <h2 className="slide__title">{title}</h2>
    </header>
    <div className="slide__body">{children}</div>
    <footer className="slide__foot"><span>Group 30 · {s.short} · System Analysis &amp; Design</span><span>{n} / 13</span></footer>
  </div>
);

const DiagramSlide = ({ label, file, children }: { label: string; file: string; children: React.ReactNode }) => (
  <div className="slide__diagram"><DiagramFrame compact label={label} filename={file}>{children}</DiagramFrame></div>
);

export const buildSlides = (s: SystemSummary, d: SystemDefinition): Slide[] => {
  const file = `${s.num}-${s.slug}`;
  const N = d.speakerNotes;
  const slides: Omit<Slide, 'notes'>[] = [
    {
      n: 1, kicker: systemLabel(s), title: s.name,
      body: (
        <div className="slide__inner slide-title">
          <div className="slide-title__text">
            <span className="slide__kicker">Group 30 · System Analysis &amp; Design · Level 200 Computer Science</span>
            <h1>{s.name}</h1>
            <p>{s.tagline}</p>
            <ul className="slide-chips">{d.aiModules.map((m) => <li key={m.name}>{m.name}</li>)}</ul>
            <p className="slide-title__by">Presented by Group 30{s.num === '00' ? ' · Option 1, our original proposal' : ''}</p>
          </div>
          <div className="slide-title__art"><SystemArt system={s} height={420} label={false} /></div>
        </div>
      ),
    },
    {
      n: 2, kicker: 'Why this system?', title: 'Problem statement and objectives',
      body: (
        <Frame s={s} n={2} kicker="Why this system?" title="Problem statement and objectives">
          <div className="slide-cols">
            <div className="slide-card slide-card--bad"><h3>The problem</h3><ul className="slide-list">{d.problems.map((p) => <li key={p}><LuCircleX />{p}</li>)}</ul></div>
            <div className="slide-card slide-card--good"><h3>Objectives</h3><ul className="slide-list">{d.objectives.slice(0, 5).map((p) => <li key={p}><LuTarget />{p}</li>)}</ul></div>
          </div>
        </Frame>
      ),
    },
    {
      n: 3, kicker: 'Who uses it and what is included', title: 'Scope and stakeholders',
      body: (
        <Frame s={s} n={3} kicker="Who uses it and what is included" title="Scope and stakeholders">
          <div className="slide-stake" style={{ gridTemplateColumns: `repeat(${d.stakeholders.length}, 1fr)` }}>
            {d.stakeholders.map((st) => <div key={st.role} className="slide-card"><h3><LuUsers /> {st.role}</h3><ul className="slide-dots">{st.duties.map((x) => <li key={x}>{x}</li>)}</ul></div>)}
          </div>
          <div className="slide-cols slide-cols--tight">
            <div className="slide-card slide-card--good"><h3><LuCircleCheck /> In scope</h3><ul className="slide-dots">{d.scope.inScope.map((x) => <li key={x}>{x}</li>)}</ul></div>
            <div className="slide-card"><h3><LuCircleX /> Out of scope (future work)</h3><ul className="slide-dots">{d.scope.outOfScope.map((x) => <li key={x}>{x}</li>)}</ul></div>
          </div>
        </Frame>
      ),
    },
    {
      n: 4, kicker: 'What it must do, and how well', title: 'Functional and non-functional requirements',
      body: (
        <Frame s={s} n={4} kicker="What it must do, and how well" title="Functional and non-functional requirements">
          <div className="slide-cols slide-cols--req">
            <ol className="slide-fr">{d.functional.map((r) => <li key={r.id}><b>{r.id}</b><span>{r.text}</span>{r.ai && <i>AI</i>}</li>)}</ol>
            <div className="slide-nfr">{d.nonFunctional.map((n) => <div key={n.category} className="slide-card"><h4>{n.category}</h4><p>{n.text}</p></div>)}</div>
          </div>
        </Frame>
      ),
    },
    {
      n: 5, kicker: 'Where AI adds value', title: 'Four core artificial intelligence features',
      body: (
        <Frame s={s} n={5} kicker="Where AI adds value" title="Four core artificial intelligence features">
          <div className="slide-ai">{d.aiModules.map((m, i) => (
            <div key={m.name} className="slide-card slide-ai__card">
              <header><span className="slide-ai__n">{i + 1}</span><h3>{m.name}</h3><AiBadge kind={m.implementation} /></header>
              <p className="slide-ai__tech">{m.technique}</p>
              <p><b>Solves:</b> {m.problem}</p>
              <p className="slide-ai__how">{m.howItWorks}</p>
              <p className="slide-ai__out"><b>Output:</b> {m.output}</p>
            </div>
          ))}</div>
        </Frame>
      ),
    },
    { n: 6, kicker: 'Actors and functions', title: 'Use-case diagram', diagram: true,
      body: <Frame s={s} n={6} kicker="Actors and functions (teal = AI-powered)" title="Use-case diagram"><DiagramSlide label="Use-case diagram" file={`${file}-use-case`}><UseCaseDiagram def={d} title={`${s.short} use-case diagram`} /></DiagramSlide></Frame> },
    { n: 7, kicker: 'The whole system as one process', title: 'DFD Level 0 – context diagram', diagram: true,
      body: <Frame s={s} n={7} kicker="The whole system as one process" title="Data Flow Diagram – Level 0 (context)"><DiagramSlide label="DFD Level 0" file={`${file}-dfd0`}><Dfd0Diagram def={d} title={`${s.short} DFD Level 0`} systemName={s.short} /></DiagramSlide></Frame> },
    { n: 8, kicker: 'Processes, data stores and flows', title: 'DFD Level 1', diagram: true,
      body: <Frame s={s} n={8} kicker="Processes, data stores and flows" title="Data Flow Diagram – Level 1"><DiagramSlide label="DFD Level 1" file={`${file}-dfd1`}><Dfd1Diagram def={d} title={`${s.short} DFD Level 1`} /></DiagramSlide></Frame> },
    { n: 9, kicker: 'Database design (PK = primary key, FK = foreign key)', title: 'Entity Relationship Diagram', diagram: true,
      body: <Frame s={s} n={9} kicker="Database design (PK = primary key, FK = foreign key)" title="Entity Relationship Diagram"><DiagramSlide label="ERD" file={`${file}-erd`}><ErdDiagram def={d} title={`${s.short} ERD`} /></DiagramSlide></Frame> },
    { n: 10, kicker: 'Each layer has one responsibility', title: 'Four-layer system architecture', diagram: true,
      body: <Frame s={s} n={10} kicker="Each layer has one responsibility" title="Four-layer system architecture"><DiagramSlide label="Architecture" file={`${file}-architecture`}><ArchitectureDiagram def={d} roles={d.stakeholders.map((x) => x.role)} title={`${s.short} architecture`} /></DiagramSlide></Frame> },
    {
      n: 11, kicker: 'Wireframes and the working system', title: 'User interface',
      body: (
        <Frame s={s} n={11} kicker="Wireframes and the working system" title="User interface wireframes and live system">
          <div className="slide-mockups">{d.mockups.map((m, i) => {
            const shots = SCREENSHOTS[s.slug] ?? [];
            const shot = shots.find((x) => m.role.toLowerCase().split(/[ /·]+/).some((w) => w.length > 3 && x.label.toLowerCase().includes(w))) ?? shots[i];
            return (
              <div key={m.title} className="slide-ui-col">
                <Mockup m={m} />
                {shot && <figure className="slide-shot"><img src={shot.file} alt={`Live ${s.short} demo, ${shot.label} view`} /><figcaption>Live system · {shot.label} view</figcaption></figure>}
              </div>
            );
          })}</div>
          <div className="slide-demo-cta">
            <p>Wireframes (top) and screenshots of the working demo (bottom), fictional records.</p>
            <a className="btn btn--primary btn--lg demonstrate-btn" href={href(`/systems/${s.num}/demo?present=1&slide=11`)} data-demo-link>
              <LuPlay aria-hidden="true" /> Demonstrate system
            </a>
          </div>
        </Frame>
      ),
    },
    {
      n: 12, kicker: 'Can we build it, with what, and when?', title: 'Feasibility, technology and plan',
      body: (
        <Frame s={s} n={12} kicker="Can we build it, with what, and when?" title="Feasibility, technology stack and 12-week plan">
          <div className="slide-feas">
            {(['technical', 'economic', 'operational'] as const).map((k) => <div key={k} className="slide-card"><h4>{k[0].toUpperCase() + k.slice(1)}</h4><p>{d.feasibility[k]}</p></div>)}
          </div>
          <ul className="slide-chips slide-chips--stack">{d.techStack.flatMap((t) => t.items.slice(0, 3)).map((i) => <li key={i}>{i}</li>)}</ul>
          <div className="slide-gantt"><GanttChart def={d} title={`${s.short} 12-week plan`} /></div>
        </Frame>
      ),
    },
    {
      n: 13, kicker: 'Summary and next steps', title: 'Conclusion',
      body: (
        <Frame s={s} n={13} kicker="Summary and next steps" title="Conclusion, benefits and future roadmap" className="slide-concl">
          <ul className="slide-list slide-list--summary">{d.conclusion.summary.map((x, i) => <li key={x}>{[<LuShieldCheck key="a" />, <LuCpu key="b" />, <LuTrendingUp key="c" />][i % 3]}{x}</li>)}</ul>
          <div className="slide-cols slide-cols--tight">
            <div className="slide-card slide-card--good"><h3>Benefits</h3><ul className="slide-dots">{d.conclusion.benefits.map((x) => <li key={x}>{x}</li>)}</ul></div>
            <div className="slide-card"><h3><LuRocket /> Future roadmap</h3><ul className="slide-chips">{d.conclusion.future.map((x) => <li key={x}>{x}</li>)}</ul></div>
          </div>
          <p className="slide-thanks"><LuCircleHelp /> Thank you. Questions?</p>
        </Frame>
      ),
    },
  ];
  return slides.map((sl, i) => ({ ...sl, notes: N[i] ?? '' }));
};
