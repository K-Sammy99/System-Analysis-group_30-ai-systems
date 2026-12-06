import React from 'react';
import {
  LuArrowRight, LuPresentation, LuWorkflow, LuTarget, LuLayers, LuBrainCircuit, LuShieldCheck,
  LuMonitorPlay, LuTimer, LuNotebookPen, LuFileDown, LuClipboardCheck, LuUsers,
} from 'react-icons/lu';
import { SYSTEMS } from '../data/systems';
import { href } from '../core/router';
import { useCountUp, useReveal } from '../core/motion';
import { HeroCanvas } from '../components/HeroCanvas';
import { Logo } from '../components/Layout';
import { SystemCard } from '../components/SystemCard';
import { Directory } from '../components/Directory';
import { ArchitectureOverview } from '../components/ArchitectureOverview';
import { SystemIcon } from '../components/icons';
import { OptionOneSection } from '../components/OptionOne';

const Stat = ({ value, label, note }: { value: number; label: string; note: string }) => {
  const { ref, value: v } = useCountUp(value);
  return (
    <div className="stat" data-reveal>
      <span className="stat__value" ref={ref} aria-label={`${value}`}>{v}</span>
      <span className="stat__label">{label}</span>
      <span className="stat__note">{note}</span>
    </div>
  );
};

const OBJECTIVES = [
  { icon: LuTarget, title: 'Analyse 21 real problems', body: 'Each system starts from a documented pain point in a Ghanaian business setting: hospitals, farms, lenders, factories and more.' },
  { icon: LuLayers, title: 'Design with SAD methods', body: 'Requirements, use cases, DFD Level 0 and 1, an ERD and a four-layer architecture for every system, kept consistent with the demo.' },
  { icon: LuBrainCircuit, title: 'Apply AI where it pays', body: 'Four AI modules per system, each tied to a stated problem and labelled honestly as a trained model, rules or a simulation.' },
  { icon: LuShieldCheck, title: 'Keep people in charge', body: 'Medical, financial, legal, insurance and hiring results always pass a human review step before any decision is recorded.' },
];

const PRESENTATION_FEATURES = [
  { icon: LuMonitorPlay, t: 'Full-screen decks', d: '13 designed slides per system' },
  { icon: LuWorkflow, t: 'Live demo links', d: 'Jump from slide 11 into the working system' },
  { icon: LuNotebookPen, t: 'Speaker notes', d: 'Scripts for every slide' },
  { icon: LuTimer, t: 'Presenter timer', d: 'Pace a 10–15 minute talk' },
  { icon: LuFileDown, t: 'PDF & PowerPoint', d: 'Export for submission' },
  { icon: LuClipboardCheck, t: 'Diagram zoom', d: 'Full-screen DFDs and ERDs' },
];

export const Home = () => {
  const pageRef = useReveal<HTMLDivElement>();
  const [orbitName, setOrbitName] = React.useState('');
  const featured = SYSTEMS.filter((s) => s.featured);

  return (
    <div ref={pageRef} className="page page--home">
      {/* 3. Hero */}
      <section className="hero" aria-labelledby="hero-title">
        <HeroCanvas />
        <div className="hero__glow" aria-hidden="true" />
        <div className="container hero__inner">
          <div className="hero__identity" data-reveal>
            <Logo size={28} />
            <span>Group 30 · System Analysis &amp; Design · Level 200 Computer Science</span>
          </div>
          <h1 id="hero-title" className="hero__title" data-reveal>
            21 AI-powered systems,<br /><span className="gradient-text">analysed, designed and demonstrated live.</span>
          </h1>
          <p className="hero__lead" data-reveal>
            Starting with our first option, the AI-Powered Online Marketplace, then 21 more systems: the problem each solves,
            the full system analysis and design, a working demonstration and a 13-slide presentation you can run full-screen.
          </p>
          <div className="hero__actions" data-reveal>
            <a className="btn btn--primary btn--lg" href={href('/systems/00')}>Option 1: Online Marketplace <LuArrowRight aria-hidden="true" /></a>
            <a className="btn btn--glass btn--lg" href={href('/systems')}>Explore the 21 systems</a>
            <a className="btn btn--glass btn--lg" href={href('/present')}><LuPresentation aria-hidden="true" /> Presentation Centre</a>
          </div>
          <ul className="hero__orbit" aria-label="All 21 systems" data-reveal>
            {SYSTEMS.map((s, i) => (
              <li key={s.num} style={{ ['--accent' as string]: s.accent, ['--i' as string]: i }}>
                <a href={href(`/systems/${s.num}`)} aria-label={`System ${s.num}: ${s.short}`}
                  onMouseEnter={() => setOrbitName(`${s.num} · ${s.short}`)} onMouseLeave={() => setOrbitName('')}
                  onFocus={() => setOrbitName(`${s.num} · ${s.short}`)} onBlur={() => setOrbitName('')}>
                  <SystemIcon name={s.icon} size={18} />
                </a>
              </li>
            ))}
          </ul>
          <p className="hero__orbit-label" aria-hidden="true">{orbitName || 'Point at an icon to see the system’s name'}</p>
        </div>
      </section>

      {/* Option 1: the group's original proposal, first */}
      <OptionOneSection />

      {/* 5. Overview statistics */}
      <section className="section section--tight" aria-label="Project at a glance">
        <div className="container stats">
          <Stat value={21} label="AI-powered systems" note="one platform, 21 modules" />
          <Stat value={84} label="AI modules" note="four per system" />
          <Stat value={105} label="SAD diagrams" note="use case, DFD 0 & 1, ERD, architecture" />
          <Stat value={273} label="presentation slides" note="13 per system" />
        </div>
      </section>

      {/* 4. Introduction and objectives */}
      <section className="section" aria-labelledby="intro-title">
        <div className="container">
          <div className="section-head" data-reveal>
            <span className="eyebrow">Project introduction</span>
            <h2 id="intro-title">From problem statement to working system</h2>
            <p>
              Group 30 applied the system development life cycle to 21 sectors. Every system follows the same analysis standard
              as our original AI-Powered Online Marketplace project, but with its own users, data, AI models and interface.
            </p>
          </div>
          <div className="feature-grid">
            {OBJECTIVES.map((o) => {
              const Icon = o.icon;
              return (
                <div key={o.title} className="feature" data-reveal>
                  <span className="feature__icon"><Icon aria-hidden="true" /></span>
                  <h3>{o.title}</h3>
                  <p>{o.body}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. Featured systems */}
      <section className="section section--alt" aria-labelledby="featured-title">
        <div className="container">
          <div className="section-head section-head--row" data-reveal>
            <div>
              <span className="eyebrow">Featured systems</span>
              <h2 id="featured-title">Five systems to start with</h2>
            </div>
            <a className="btn btn--ghost" href={href('/systems')}>See all 21 <LuArrowRight aria-hidden="true" /></a>
          </div>
          <div className="card-grid card-grid--featured">
            {featured.map((s) => <SystemCard key={s.num} system={s} />)}
          </div>
        </div>
      </section>

      {/* 7–9. Searchable directory, categories and preview cards */}
      <section className="section" id="directory" aria-labelledby="directory-title">
        <div className="container">
          <div className="section-head" data-reveal>
            <span className="eyebrow">System directory</span>
            <h2 id="directory-title">Search and filter all 21 systems</h2>
            <p>Filter by sector or AI technology, search by any word, or open a quick preview of a system’s users and AI modules.</p>
          </div>
          <Directory />
        </div>
      </section>

      {/* 10. Presentation Centre introduction */}
      <section className="section section--alt" aria-labelledby="present-title">
        <div className="container split">
          <div data-reveal>
            <span className="eyebrow">Presentation Centre</span>
            <h2 id="present-title">21 presentations, ready to deliver</h2>
            <p>
              Every system has its own 13-slide deck following the Group 30 standard: problem and objectives, scope, requirements,
              AI features, the four SAD diagrams, architecture, interface, feasibility with a 12-week Gantt chart, and conclusion.
              On slide 11 the presenter clicks <strong>Demonstrate System</strong> to open the live demo, then returns to the deck.
            </p>
            <a className="btn btn--primary" href={href('/present')}>Open the Presentation Centre <LuArrowRight aria-hidden="true" /></a>
          </div>
          <div className="mini-grid" data-reveal>
            {PRESENTATION_FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.t} className="mini-card">
                  <Icon aria-hidden="true" />
                  <strong>{f.t}</strong>
                  <span>{f.d}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 11. Architecture overview */}
      <section className="section" aria-labelledby="arch-title">
        <div className="container">
          <div className="section-head" data-reveal>
            <span className="eyebrow">Project architecture</span>
            <h2 id="arch-title">One four-layer architecture, 21 independent modules</h2>
            <p>Systems share authentication, navigation, the diagram engine and the slide engine, but each owns its data, workflows and AI modules.</p>
          </div>
          <ArchitectureOverview />
          <p className="center" data-reveal><a className="btn btn--ghost" href={href('/architecture')}>Read the architecture in detail <LuArrowRight aria-hidden="true" /></a></p>
        </div>
      </section>

      {/* 12. Group 30 information */}
      <section className="section section--alt" aria-labelledby="group-title">
        <div className="container split">
          <div data-reveal>
            <span className="eyebrow">About the team</span>
            <h2 id="group-title">Group 30</h2>
            <p>
              We are a Level 200 Computer Science group studying System Analysis and Design. This platform is our exhibition:
              each system can be explored by a lecturer, a classmate or a visitor, from the problem statement through to a working demo.
            </p>
            <a className="btn btn--ghost" href={href('/about')}><LuUsers aria-hidden="true" /> About Group 30</a>
          </div>
          <dl className="fact-list" data-reveal>
            <div><dt>Course</dt><dd>System Analysis &amp; Design</dd></div>
            <div><dt>Level</dt><dd>200, Computer Science</dd></div>
            <div><dt>First option</dt><dd><a href={href('/systems/00')}>AI-Powered Online Marketplace</a></dd></div>
            <div><dt>Method</dt><dd>SDLC: requirements → design → build → test</dd></div>
            <div><dt>Data</dt><dd>Fictional sample records only</dd></div>
          </dl>
        </div>
      </section>
    </div>
  );
};
