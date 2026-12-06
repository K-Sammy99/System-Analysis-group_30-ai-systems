import React, { useState } from 'react';
import { useSyncStatus, type SyncStatus } from '../core/demoStore';
import { LuRotateCcw, LuCpu, LuListChecks, LuFlaskConical, LuSparkles, LuUserCheck, LuArrowLeft, LuHistory } from 'react-icons/lu';
import type { AiImplementation } from '../systems/types';
import type { AuditEntry } from '../core/demoStore';
import { href } from '../core/router';

// Building blocks shared by all 21 live demos: the shell with role tabs and reset,
// honest AI badges, KPI tiles, panels, the human-review notice and the activity log.

export const AI_BADGE: Record<AiImplementation, { label: string; icon: React.ReactNode; tip: string }> = {
  trained: { label: 'Trained model', icon: <LuCpu />, tip: 'A machine-learning model trained on generated sample data; its test score is shown.' },
  rules: { label: 'Rules', icon: <LuListChecks />, tip: 'Deterministic rules or an algorithm; every result lists the rules that fired.' },
  simulated: { label: 'Simulated', icon: <LuFlaskConical />, tip: 'A prepared example standing in for vision, OCR, speech or language-model output.' },
  'llm-optional': { label: 'Rules · LLM optional', icon: <LuSparkles />, tip: 'Runs as rules unless the server is configured with a language-model key.' },
};

export const AiBadge = ({ kind }: { kind: AiImplementation }) => (
  <span className={`ai-badge ai-badge--${kind}`} data-tip={AI_BADGE[kind].tip}>{AI_BADGE[kind].icon}{AI_BADGE[kind].label}</span>
);

export const HumanReview = ({ children }: { children: React.ReactNode }) => (
  <p className="human-review"><LuUserCheck aria-hidden="true" /><span>{children}</span></p>
);

export const Kpi = ({ label, value, note, tone }: { label: string; value: React.ReactNode; note?: string; tone?: string }) => (
  <div className="kpi" style={tone ? { ['--tone' as string]: tone } : undefined}>
    <span className="kpi__label">{label}</span>
    <strong className="kpi__value">{value}</strong>
    {note && <span className="kpi__note">{note}</span>}
  </div>
);

export const Panel = ({ title, actions, children, className }: { title: React.ReactNode; actions?: React.ReactNode; children: React.ReactNode; className?: string }) => (
  <section className={`demo-panel ${className ?? ''}`}>
    <header className="demo-panel__head"><h3>{title}</h3>{actions}</header>
    {children}
  </section>
);

export const AuditLog = ({ entries }: { entries: AuditEntry[] }) => (
  <ol className="audit-log" aria-label="Activity log">
    {entries.slice(0, 12).map((e, i) => (
      <li key={i}>
        <time>{new Date(e.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</time>
        <strong>{e.actor}</strong>
        <span>{e.action}</span>
      </li>
    ))}
  </ol>
);

export interface Role { id: string; label: string; icon: React.ReactNode }

const SYNC_TEXT: Record<SyncStatus, string> = { local: 'Saved in this browser', loading: 'Loading from server…', saving: 'Saving to server…', saved: 'Saved to server', 'read-only': 'Server copy · read-only', error: 'Server unavailable · saved in this browser' };
const SyncBadge = ({ system }: { system: string }) => {
  const st = useSyncStatus(system);
  return <span className={`sync-badge sync-badge--${st}`} role="status" data-sync={st}>{SYNC_TEXT[st]}</span>;
};

export const DemoShell = ({ systemNum, title, roles, role, setRole, onReset, children, presenter, slide }:
  { systemNum: string; title: string; roles: Role[]; role: string; setRole: (r: string) => void; onReset: () => void; children: React.ReactNode; presenter?: boolean; slide?: string }) => {
  const [confirming, setConfirming] = useState(false);
  return (
    <div className={`demo${presenter ? ' demo--presenter' : ''}`}>
      {presenter && (
        <div className="presenter-bar" role="region" aria-label="Presentation demo mode">
          <span className="live-dot" aria-hidden="true" /> <strong>Live demonstration</strong>
          <span className="muted">{systemNum === '00' ? 'Option 1' : `System ${systemNum}`} · {title}</span>
          <a className="btn btn--primary btn--sm" href={href(`/present/${systemNum}?slide=${slide ?? '11'}`)}><LuArrowLeft aria-hidden="true" /> Back to slide {slide ?? '11'}</a>
        </div>
      )}
      <div className="demo__bar">
        <div className="role-tabs" role="tablist" aria-label="View the system as">
          {roles.map((r) => (
            <button key={r.id} role="tab" aria-selected={role === r.id} className={`role-tab${role === r.id ? ' is-active' : ''}`} onClick={() => setRole(r.id)}>
              {r.icon}<span>{r.label}</span>
            </button>
          ))}
        </div>
        <div className="demo__tools">
          <span className="live-pill"><span className="live-dot" aria-hidden="true" /> Live demo · fictional data</span>
          <SyncBadge system={systemNum} />
          {confirming ? (
            <span className="confirm-inline">
              Reset all demo records?
              <button className="btn btn--sm btn--danger" onClick={() => { onReset(); setConfirming(false); }}>Reset</button>
              <button className="btn btn--sm btn--ghost" onClick={() => setConfirming(false)}>Cancel</button>
            </span>
          ) : (
            <button className="btn btn--ghost btn--sm" onClick={() => setConfirming(true)}><LuRotateCcw aria-hidden="true" /> Reset demo</button>
          )}
        </div>
      </div>
      <div role="tabpanel" className="demo__body" key={role}>{children}</div>
    </div>
  );
};

export const AuditIcon = LuHistory;
