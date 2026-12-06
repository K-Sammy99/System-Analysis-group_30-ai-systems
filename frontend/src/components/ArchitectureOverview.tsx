import React from 'react';
import { LuMonitor, LuServer, LuBrainCircuit, LuDatabase } from 'react-icons/lu';

// Four-layer architecture shared by all 21 systems (Presentation, Application/API, AI, Data).
const LAYERS = [
  { n: 1, name: 'Presentation layer', icon: LuMonitor, tone: '#6c63ff',
    body: 'Responsive React + TypeScript interface: dashboards, live demos, diagrams and the slide engine. Works on phone, tablet and desktop.',
    items: ['Role dashboards', 'Live demos', 'Diagram viewer', 'Presentation mode'] },
  { n: 2, name: 'Application / API layer', icon: LuServer, tone: '#4d8df7',
    body: 'Python REST API (Starlette): authentication, role checks, business workflows per system, notifications and audit logging.',
    items: ['Auth & RBAC', 'Domain workflows', 'Audit log', 'File validation'] },
  { n: 3, name: 'Artificial Intelligence layer', icon: LuBrainCircuit, tone: '#1fd1c1',
    body: 'Four AI modules per system: trained scikit-learn models, rule and optimisation engines, and clearly labelled simulations.',
    items: ['Trained models', 'Rules & optimisers', 'Simulated vision/OCR', 'Optional LLM adapter'] },
  { n: 4, name: 'Data & storage layer', icon: LuDatabase, tone: '#9aa5ff',
    body: 'PostgreSQL with one schema per system, migrations and seed data; secure storage for uploaded images and documents.',
    items: ['PostgreSQL schemas', 'Migrations & seeds', 'Object storage', 'Backups'] },
];

export const ArchitectureOverview = () => (
  <div className="arch-stack">
    {LAYERS.map((l, i) => {
      const Icon = l.icon;
      return (
        <div key={l.n} className="arch-layer" data-reveal style={{ ['--tone' as string]: l.tone, ['--stagger' as string]: `${i * 120}ms` }}>
          <div className="arch-layer__head">
            <span className="arch-layer__icon"><Icon aria-hidden="true" /></span>
            <div>
              <span className="arch-layer__num">Layer {l.n}</span>
              <h3>{l.name}</h3>
            </div>
          </div>
          <p>{l.body}</p>
          <ul className="tag-list">{l.items.map((it) => <li key={it} className="tag">{it}</li>)}</ul>
          {i < LAYERS.length - 1 && <span className="arch-flow" aria-hidden="true"><span /></span>}
        </div>
      );
    })}
  </div>
);
