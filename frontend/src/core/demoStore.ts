import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { api } from './api';
import { useAuth } from './auth';

// Per-system demo state. It is always kept in the browser, so demos work offline, on static hosting
// and after a reload; `reset()` restores the seeded sample records. When the page is served by the
// API and the signed-in account may use this system, the state is also loaded from and saved to the
// server (PUT /api/demo-state/NN), so it follows the user to another browser.

const KEY = (system: string) => `g30-demo-${system}-v1`;

const load = <T,>(system: string, seed: () => T): T => {
  try {
    const raw = window.localStorage.getItem(KEY(system));
    if (raw) return JSON.parse(raw) as T;
  } catch { /* unavailable or corrupt: fall back to seed */ }
  return seed();
};

export interface AuditEntry { at: string; actor: string; action: string }

// ---------------------------------------------------------------- sync status (read by DemoShell)
export type SyncStatus = 'local' | 'loading' | 'saving' | 'saved' | 'read-only' | 'error';
const status: Record<string, SyncStatus> = {};
const listeners = new Set<() => void>();
const setStatus = (system: string, s: SyncStatus) => { if (status[system] !== s) { status[system] = s; listeners.forEach((l) => l()); } };
export const useSyncStatus = (system: string) => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => status[system] ?? 'local');

export const access = (user: ReturnType<typeof useAuth>['user'], mode: string, system: string) => {
  if (mode !== 'server' || !user) return 'none' as const;
  if (user.serverRole === 'Administrator') return 'write' as const;
  if (user.serverRole === 'Reviewer') return 'read' as const;
  return user.system === system ? ('write' as const) : ('none' as const);
};

export const useDemoState = <T extends { audit: AuditEntry[] }>(system: string, seed: () => T) => {
  const [state, setState] = useState<T>(() => load(system, seed));
  const { user, mode } = useAuth();
  const can = access(user, mode, system);
  const hydrated = useRef(false);
  const skipNextSave = useRef(false);

  // keep the browser copy
  useEffect(() => {
    try { window.localStorage.setItem(KEY(system), JSON.stringify(state)); } catch { /* keep in memory */ }
  }, [system, state]);

  // load the server copy when this account may use the system
  useEffect(() => {
    hydrated.current = false;
    if (can === 'none') { setStatus(system, 'local'); return; }
    let on = true;
    setStatus(system, 'loading');
    api<{ state: T | null }>(`demo-state/${system}`).then((r) => {
      if (!on) return;
      if (r.state && Array.isArray((r.state as T).audit)) { skipNextSave.current = true; setState(r.state); }
      hydrated.current = true;
      setStatus(system, can === 'read' ? 'read-only' : 'saved');
    }).catch(() => { if (on) setStatus(system, 'error'); });
    return () => { on = false; };
  }, [system, can]);

  // save changes to the server (debounced)
  useEffect(() => {
    if (can !== 'write' || !hydrated.current) return;
    if (skipNextSave.current) { skipNextSave.current = false; return; }
    setStatus(system, 'saving');
    const t = setTimeout(() => {
      api(`demo-state/${system}`, { method: 'PUT', body: { state } }).then(() => setStatus(system, 'saved')).catch(() => setStatus(system, 'error'));
    }, 700);
    return () => clearTimeout(t);
  }, [system, state, can]);

  const update = useCallback((fn: (s: T) => T, audit?: { actor: string; action: string }) => {
    setState((s) => {
      const next = fn(s);
      return audit ? { ...next, audit: [{ at: new Date().toISOString(), ...audit }, ...next.audit].slice(0, 60) } : next;
    });
  }, []);
  const reset = useCallback(() => {
    if (can === 'write') { skipNextSave.current = true; api(`demo-state/${system}`, { method: 'DELETE' }).then(() => setStatus(system, 'saved')).catch(() => setStatus(system, 'error')); }
    setState(seed());
  }, [seed, can, system]);
  return { state, update, reset };
};

/** Before a demo mounts, copy the server's saved state into the browser so the demo starts from it.
 *  Resolves true when the demo can render. */
export const usePreloadDemo = (system: string) => {
  const { user, mode } = useAuth();
  const can = access(user, mode, system);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (mode === 'checking') return;
    if (can === 'none') { setReady(true); return; }
    let on = true;
    api<{ state: unknown }>(`demo-state/${system}`).then((r) => {
      if (r.state) { try { window.localStorage.setItem(KEY(system), JSON.stringify(r.state)); } catch { /* memory only */ } }
    }).catch(() => undefined).finally(() => { if (on) setReady(true); });
    return () => { on = false; };
  }, [system, mode, can]);
  return ready;
};

export const uid = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
