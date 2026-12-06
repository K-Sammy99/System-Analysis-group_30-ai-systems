import React from 'react';
import { LuArrowLeft, LuPresentation, LuTriangleAlert } from 'react-icons/lu';
import { findSystem, systemCode, systemLabel } from '../data/systems';
import { useFullSystem } from '../systems/registry';
import { href } from '../core/router';
import { NotFound, SystemPage, Breadcrumbs } from './Pages';
import { SystemEnvironment } from './SystemEnvironment';
import { SystemIcon } from '../components/icons';
import { useAuth } from '../core/auth';
import { usePreloadDemo } from '../core/demoStore';

export const LoadingSkeleton = ({ label }: { label: string }) => (
  <div className="container skeleton-page" role="status" aria-live="polite">
    <span className="sr-only">{label}</span>
    <div className="skeleton skeleton--title" /><div className="skeleton skeleton--line" /><div className="skeleton skeleton--line short" />
    <div className="skeleton-grid"><div className="skeleton skeleton--card" /><div className="skeleton skeleton--card" /><div className="skeleton skeleton--card" /></div>
  </div>
);

export const LoadError = () => (
  <div className="container"><div className="empty-state"><LuTriangleAlert size={40} aria-hidden="true" /><h3>This system could not be loaded</h3>
    <p>Check your connection and try again.</p><button className="btn btn--primary" onClick={() => window.location.reload()}>Reload</button></div></div>
);

export const SystemRoute = ({ num, view, query }: { num: string; view?: string; query: URLSearchParams }) => {
  const s = findSystem(num);
  const full = useFullSystem(s?.num ?? '');
  const { user } = useAuth();
  const preloaded = usePreloadDemo(s?.num ?? '00');
  if (!s) return <NotFound />;
  if (full.status === 'missing') return <SystemPage num={num} view={view} />;
  if (full.status === 'error') return <LoadError />;
  if (full.status === 'loading' || !full.data) return <LoadingSkeleton label={`Loading ${s.short}`} />;
  if (view === 'demo') {
    if (!preloaded) return <LoadingSkeleton label={`Loading ${s.short} demo data`} />;
    const presenter = query.get('present') === '1';
    const Demo = full.data.Demo;
    return (
      <div className="page" style={{ ['--accent' as string]: s.accent }}>
        {!presenter && (
          <header className="page-head page-head--demo">
            <div className="container">
              <Breadcrumbs items={[{ label: 'Systems', to: '/systems' }, { label: `${systemCode(s)} · ${s.short}`, to: `/systems/${s.num}` }, { label: 'Live demo' }]} />
              {user && <p className="signed-note">Signed in as <b>{user.name}</b> ({user.role}){user.system === s.num ? ' — the demo opens in your view; other role tabs remain available for presentation.' : '.'}</p>}
              <div className="demo-title">
                <div><span className="pill pill--accent"><SystemIcon name={s.icon} size={14} /> {systemLabel(s)}</span><h1>{s.short}: live demo</h1></div>
                <div className="btn-row">
                  <a className="btn btn--ghost btn--sm" href={href(`/systems/${s.num}`)}><LuArrowLeft aria-hidden="true" /> System documentation</a>
                  <a className="btn btn--ghost btn--sm" href={href(`/present/${s.num}`)}><LuPresentation aria-hidden="true" /> Presentation</a>
                </div>
              </div>
            </div>
          </header>
        )}
        <div className={presenter ? 'demo-stage' : 'container'}><Demo presenter={presenter} slide={query.get('slide') ?? undefined} initialRole={query.get('role') ?? (user?.system === s.num ? user.demoRole : undefined)} /></div>
      </div>
    );
  }
  return <SystemEnvironment s={s} full={full.data} initialSection={query.get('s') ?? undefined} />;
};
