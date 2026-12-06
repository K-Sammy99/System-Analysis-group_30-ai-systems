import React from 'react';
import {
  LuArrowLeft, LuArrowRight, LuChevronRight, LuCompass, LuConstruction, LuHouse, LuPlay, LuPresentation, LuUsers,
} from 'react-icons/lu';
import { ALL_SYSTEMS, MARKETPLACE, findSystem, systemCode, systemLabel, type SystemSummary } from '../data/systems';
import { href } from '../core/router';
import { useReveal } from '../core/motion';
import { Directory } from '../components/Directory';
import { ArchitectureOverview } from '../components/ArchitectureOverview';
import { SystemArt } from '../components/SystemArt';
import { SystemIcon } from '../components/icons';
import { isBuilt } from '../systems/registry';

export const Breadcrumbs = ({ items }: { items: { label: string; to?: string }[] }) => (
  <nav className="breadcrumbs" aria-label="Breadcrumb">
    <ol>
      <li><a href={href('/')}><LuHouse aria-hidden="true" /><span className="sr-only">Home</span></a></li>
      {items.map((it, i) => (
        <li key={i}>
          <LuChevronRight aria-hidden="true" />
          {it.to && i < items.length - 1 ? <a href={href(it.to)}>{it.label}</a> : <span aria-current="page">{it.label}</span>}
        </li>
      ))}
    </ol>
  </nav>
);

const PageHead = ({ eyebrow, title, lead, crumbs }: { eyebrow: string; title: string; lead: string; crumbs: { label: string; to?: string }[] }) => (
  <header className="page-head">
    <div className="container">
      <Breadcrumbs items={crumbs} />
      <span className="eyebrow">{eyebrow}</span>
      <h1>{title}</h1>
      <p className="lead">{lead}</p>
    </div>
  </header>
);

export const SystemsPage = ({ query }: { query: string }) => {
  const ref = useReveal<HTMLDivElement>();
  return (
    <div className="page" ref={ref}>
      <PageHead eyebrow="System directory" title="All 21 AI-powered systems" crumbs={[{ label: 'Systems' }]}
        lead="Search, filter by sector or AI technology, and open any system’s environment, live demo or presentation." />
      <section className="section section--tight"><div className="container">
        <div className="option-strip" data-reveal style={{ ['--accent' as string]: MARKETPLACE.accent }}>
          <span className="pill pill--accent">Option 1 · our original proposal</span>
          <strong>{MARKETPLACE.name}</strong>
          <span className="muted small">{MARKETPLACE.ai.join(' · ')}</span>
          <span className="btn-row">
            <a className="btn btn--primary btn--sm" href={href('/systems/00')}>View <LuArrowRight aria-hidden="true" /></a>
            <a className="btn btn--ghost btn--sm" href={href('/systems/00/demo')}>Live demo</a>
            <a className="btn btn--ghost btn--sm" href={href('/present/00')}>Present</a>
          </span>
        </div>
        <Directory initialQuery={query} />
      </div></section>
    </div>
  );
};

/** Planned phase for each part of a system environment (shown honestly until built). */
const phaseFor = (num: string) => {
  const n = Number(num);
  if (n <= 5) return 3;
  if (n <= 10) return 4;
  if (n <= 15) return 5;
  if (n <= 20) return 6;
  return 7;
};

const SystemNav = ({ s }: { s: SystemSummary }) => {
  const i = ALL_SYSTEMS.findIndex((x) => x.num === s.num);
  const prev = ALL_SYSTEMS[(i + ALL_SYSTEMS.length - 1) % ALL_SYSTEMS.length];
  const next = ALL_SYSTEMS[(i + 1) % ALL_SYSTEMS.length];
  return (
    <div className="pager">
      <a className="pager__link" href={href(`/systems/${prev.num}`)}><LuArrowLeft aria-hidden="true" /><span><small>Previous</small>{systemCode(prev)} · {prev.short}</span></a>
      <a className="pager__link pager__link--next" href={href(`/systems/${next.num}`)}><span><small>Next</small>{systemCode(next)} · {next.short}</span><LuArrowRight aria-hidden="true" /></a>
    </div>
  );
};

export const SystemPage = ({ num, view }: { num: string; view?: string }) => {
  const s = findSystem(num);
  const ref = useReveal<HTMLDivElement>([num, view]);
  if (!s) return <NotFound />;
  const phase = phaseFor(s.num);
  const isDemo = view === 'demo';
  return (
    <div className="page" ref={ref} style={{ ['--accent' as string]: s.accent }}>
      <header className="system-hero">
        <div className="container system-hero__grid">
          <div>
            <Breadcrumbs items={[{ label: 'Systems', to: '/systems' }, { label: `${systemCode(s)} · ${s.short}`, to: `/systems/${s.num}` }, ...(isDemo ? [{ label: 'Live demo' }] : [])]} />
            <span className="pill pill--accent"><SystemIcon name={s.icon} size={14} /> {systemLabel(s)} · {s.category}</span>
            <h1>{s.name}</h1>
            <p className="lead">{s.tagline}</p>
            <div className="hero__actions">
              {isDemo
                ? <a className="btn btn--ghost" href={href(`/systems/${s.num}`)}><LuArrowLeft aria-hidden="true" /> System overview</a>
                : <a className="btn btn--primary" href={href(`/systems/${s.num}/demo`)}><LuPlay aria-hidden="true" /> Live Demo</a>}
              <a className="btn btn--ghost" href={href(`/present/${s.num}`)}><LuPresentation aria-hidden="true" /> Presentation</a>
            </div>
          </div>
          <SystemArt system={s} height={240} />
        </div>
      </header>

      <section className="section section--tight">
        <div className="container">
          <div className="status-banner" role="status" data-reveal>
            <LuConstruction aria-hidden="true" />
            <div>
              <strong>{isDemo ? 'The live demo for this system is built in Phase ' : 'The full environment for this system is built in Phase '}{phase}.</strong>
              <span>
                {isDemo
                  ? ` It will include a ${s.roles.join(', ')} dashboard, a complete workflow, the ${s.ai[0]} demonstration and a reset button.`
                  : ' It will add functional and non-functional requirements, the four SAD diagrams, the ERD, architecture, mockups, feasibility and the 12-week plan.'}
              </span>
            </div>
          </div>

          <div className="overview-grid">
            <article className="panel" data-reveal>
              <h2>Problem</h2>
              <p>{s.problem}</p>
            </article>
            <article className="panel" data-reveal>
              <h2>Users</h2>
              <ul className="dot-list">{s.roles.map((r) => <li key={r}>{r}</li>)}</ul>
            </article>
            <article className="panel panel--wide" data-reveal>
              <h2>Four AI modules</h2>
              <ol className="ai-grid">
                {s.ai.map((a, i) => (
                  <li key={a} className="ai-tile"><span className="ai-tile__n">{i + 1}</span><span>{a}</span></li>
                ))}
              </ol>
              <ul className="tag-list">{s.tech.map((t) => <li key={t} className="tag">{t}</li>)}</ul>
            </article>
          </div>
          <SystemNav s={s} />
        </div>
      </section>
    </div>
  );
};

export const PresentationCentre = ({ num }: { num?: string }) => {
  const ref = useReveal<HTMLDivElement>([num]);
  const s = num ? findSystem(num) : undefined;
  return (
    <div className="page" ref={ref}>
      <PageHead eyebrow="Presentation Centre" title={s ? `${s.short}: presentation` : 'Option 1 and 21 system presentations'}
        crumbs={s ? [{ label: 'Presentation Centre', to: '/present' }, { label: `${systemCode(s)} · ${s.short}` }] : [{ label: 'Presentation Centre' }]}
        lead="Each deck has 13 slides following the Group 30 standard, with full-screen mode, speaker notes, a timer, PDF and PowerPoint export, and a link from slide 11 into the live demo." />
      <section className="section section--tight">
        <div className="container">
          {s && !isBuilt(s.num) && (
            <div className="status-banner" role="status" data-reveal>
              <LuConstruction aria-hidden="true" />
              <div>
                <strong>The System {s.num} deck is generated when its environment is built (Phase {phaseFor(s.num)}).</strong>
                <span> Decks marked “Ready” below can be presented now.</span>
              </div>
            </div>
          )}
          <ol className="deck-list">
            {ALL_SYSTEMS.map((x) => {
              const ready = isBuilt(x.num);
              return (
                <li key={x.num} data-reveal className={x.num === s?.num ? 'is-current' : undefined} style={{ ['--accent' as string]: x.accent }}>
                  <span className={`deck-list__num${x.num === '00' ? ' deck-list__num--option' : ''}`}>{x.num === '00' ? 'Opt 1' : x.num}</span>
                  <SystemIcon name={x.icon} />
                  <span className="deck-list__name">{x.name}{x.num === '00' && <small className="muted"> · our first option (original proposal)</small>}</span>
                  <span className="deck-list__meta">{ready ? <span className="status-tag" style={{ ['--tone' as string]: '#3fbf7f' }}>Ready · 13 slides</span> : `Phase ${phaseFor(x.num)}`}</span>
                  {ready
                    ? <a className="btn btn--primary btn--sm" href={href(`/present/${x.num}`)}><LuPresentation aria-hidden="true" /> Present</a>
                    : <a className="btn btn--ghost btn--sm" href={href(`/systems/${x.num}`)}>Overview <LuArrowRight aria-hidden="true" /></a>}
                </li>
              );
            })}
          </ol>
        </div>
      </section>
    </div>
  );
};

export const ArchitecturePage = () => {
  const ref = useReveal<HTMLDivElement>();
  return (
    <div className="page" ref={ref}>
      <PageHead eyebrow="Architecture" title="How the platform is built" crumbs={[{ label: 'Architecture' }]}
        lead="One shared shell and four engines (documentation, diagrams, slides and demos) read a typed definition of each system, so all 21 stay consistent." />
      <section className="section section--tight"><div className="container"><ArchitectureOverview /></div></section>
    </div>
  );
};

export const AboutPage = () => {
  const ref = useReveal<HTMLDivElement>();
  return (
    <div className="page" ref={ref}>
      <PageHead eyebrow="About" title="Group 30" crumbs={[{ label: 'Group 30' }]}
        lead="A Level 200 Computer Science group, System Analysis and Design course." />
      <section className="section section--tight">
        <div className="container split">
          <div className="panel" data-reveal>
            <h2><LuUsers aria-hidden="true" /> The project</h2>
            <p>
              Our original project analysed an AI-Powered Online Marketplace. We then applied the same method to 20 business sectors
              and added a 21st system, an online learning management platform, giving 21 systems analysed to one standard.
            </p>
          </div>
          <div className="panel" data-reveal>
            <h2>Honest AI labels</h2>
            <p>
              Every AI result on this platform shows how it was produced: <strong>Trained model</strong> (a scikit-learn model trained
              on sample data), <strong>Rules</strong> (a deterministic algorithm) or <strong>Simulated</strong> (a prepared example standing
              in for vision, OCR, speech or language-model output).
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

export const NotFound = () => (
  <div className="page">
    <section className="section">
      <div className="container empty-state">
        <LuCompass size={44} aria-hidden="true" />
        <h1>Page not found</h1>
        <p>That address does not match any page or system. System numbers run from 01 to 21.</p>
        <a className="btn btn--primary" href={href('/')}>Back to home</a>
      </div>
    </section>
  </div>
);
