import React, { createContext, useContext, useEffect, useState } from 'react';
import { ApiError, api, apiAvailable, setCsrf } from './api';

// Demo sign-in. In local mode (no API configured) the session lives in this browser only and
// lets a visitor open each system's demo as one of its user roles. With the API running
// (Phase 10) the same form posts to /api/auth/login, which checks a scrypt password hash
// and returns an HttpOnly session cookie; no secret is ever stored in the frontend.

export interface DemoAccount { email: string; name: string; role: string; system: string; demoRole?: string; description: string; serverRole?: string }

export const DEMO_PASSWORD = 'Demo@2026'; // shared password for fictional demo accounts only

export const DEMO_ACCOUNTS: DemoAccount[] = [
  { email: 'admin@group30.demo', name: 'Platform Administrator', role: 'Administrator', system: 'all', description: 'Manages all 21 systems and views audit logs' },
  { email: 'lecturer@group30.demo', name: 'Course Lecturer', role: 'Reviewer', system: 'all', description: 'Read-only access to every system and presentation' },
  { email: 'ama.serwaa@patient.demo', name: 'Ama Serwaa', role: 'Patient', system: '01', demoRole: 'patient', description: 'System 01 · books appointments and reads lab results' },
  { email: 'esi.owusu@ridgeview.demo', name: 'Dr. Esi Owusu', role: 'Doctor', system: '01', demoRole: 'doctor', description: 'System 01 · confirms triage, consults, prescribes' },
  { email: 'kojo.asare@ridgeview.demo', name: 'Pharm. Kojo Asare', role: 'Pharmacist', system: '01', demoRole: 'pharmacy', description: 'System 01 · dispenses and orders stock' },
  { email: 'hospital.admin@ridgeview.demo', name: 'Yaw Boakye', role: 'Hospital Administrator', system: '01', demoRole: 'admin', description: 'System 01 · dashboards and reports' },
];

export type AuthMode = 'checking' | 'local' | 'server';
export interface Registration { name: string; email: string; password: string; system: string }
interface AuthApi {
  user: DemoAccount | null; mode: AuthMode;
  signIn: (email: string, password: string) => Promise<string | null>;
  register: (r: Registration) => Promise<string | null>;
  signOut: () => Promise<void>;
}
const Ctx = createContext<AuthApi>({ user: null, mode: 'checking', signIn: async () => 'Not ready', register: async () => 'Not ready', signOut: async () => undefined });

/** Same rules as the server (backend/app/main.py), so the form explains problems before sending. */
export const registrationProblem = (r: Registration): string | null => {
  const name = r.name.trim().replace(/\s+/g, ' ');
  if (!/^[A-Za-zÀ-ÿ' .-]{3,80}$/.test(name)) return 'Enter your name (letters, spaces, apostrophes and hyphens).';
  if (!/^[^@\s]{1,64}@[^@\s]{1,120}\.[A-Za-z]{2,}$/.test(r.email.trim())) return 'Enter a valid email address.';
  if (r.password.length < 10 || r.password.length > 200) return 'Use a password of at least 10 characters.';
  if (!/[A-Za-z]/.test(r.password) || !/\d/.test(r.password)) return 'Use both letters and numbers in the password.';
  const local = r.email.trim().split('@')[0].toLowerCase();
  if ([local, ...local.split(/[._+-]/).filter((p) => p.length >= 4)].some((p) => r.password.toLowerCase().includes(p))) return 'That password is too easy to guess.';
  return null;
};

// Local mode: accounts registered on a site without the API are kept in this browser only, with the
// password stored as a salted PBKDF2-SHA-256 hash (Web Crypto), never in plain text.
interface LocalAccount { email: string; name: string; system: string; salt: string; hash: string }
const LOCAL_ACCOUNTS = 'g30-local-accounts';
const b64 = (buf: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(buf instanceof Uint8Array ? buf : new Uint8Array(buf))));
const pbkdf2 = async (password: string, salt: Uint8Array) => {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 150000 }, key, 256));
};
const readLocal = (): LocalAccount[] => { try { return JSON.parse(window.localStorage.getItem(LOCAL_ACCOUNTS) ?? '[]'); } catch { return []; } };
const localUser = (a: LocalAccount): DemoAccount => ({ email: a.email, name: a.name, role: 'Registered member', system: a.system, description: `Registered in this browser · ${a.system === '00' ? 'Option 1' : `System ${a.system}`}`, serverRole: 'Member' });

const KEY = 'g30-session';
const loadUser = (): DemoAccount | null => {
  try {
    const email = window.localStorage.getItem(KEY);
    const local = readLocal().find((a) => a.email === email);
    return DEMO_ACCOUNTS.find((a) => a.email === email) ?? (local ? localUser(local) : null);
  } catch { return null; }
};

interface ServerUser { email: string; name: string; role: string; system: string; demoRole: string | null; title: string | null }
const fromServer = (u: ServerUser): DemoAccount => ({
  email: u.email, name: u.name, role: u.title ?? u.role, system: u.system, demoRole: u.demoRole ?? undefined,
  description: DEMO_ACCOUNTS.find((a) => a.email === u.email)?.description ?? `${u.role} account`, serverRole: u.role,
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [mode, setMode] = useState<AuthMode>('checking');
  const [user, setUser] = useState<DemoAccount | null>(loadUser);
  useEffect(() => {
    let on = true;
    apiAvailable().then(async (ok) => {
      if (!on) return;
      if (!ok) { setMode('local'); return; }
      try {
        const me = await api<{ user: ServerUser | null; csrfToken?: string }>('auth/me');
        if (!on) return;
        setCsrf(me.csrfToken ?? null);
        setUser(me.user ? fromServer(me.user) : null);
      } catch { setUser(null); }
      setMode('server');
    });
    return () => { on = false; };
  }, []);
  const signIn = async (email: string, password: string) => {
    if (mode === 'server') {
      try {
        const r = await api<{ user: ServerUser; csrfToken: string }>('auth/login', { method: 'POST', body: { email: email.trim(), password } });
        setCsrf(r.csrfToken); setUser(fromServer(r.user));
        return null;
      } catch (e) { return e instanceof ApiError ? e.message : 'The server could not be reached.'; }
    }
    const local = readLocal().find((a) => a.email === email.trim().toLowerCase());
    if (local) {
      const salt = Uint8Array.from(atob(local.salt), (c) => c.charCodeAt(0));
      if ((await pbkdf2(password, salt)) !== local.hash) return 'Email or password is incorrect.';
      setUser(localUser(local));
      try { window.localStorage.setItem(KEY, local.email); } catch { /* tab only */ }
      return null;
    }
    const acct = DEMO_ACCOUNTS.find((a) => a.email.toLowerCase() === email.trim().toLowerCase());
    if (!acct || password !== DEMO_PASSWORD) return 'Email or password is incorrect.';
    setUser(acct);
    try { window.localStorage.setItem(KEY, acct.email); } catch { /* session for this tab only */ }
    return null;
  };
  const register = async (r: Registration) => {
    const problem = registrationProblem(r);
    if (problem) return problem;
    const email = r.email.trim().toLowerCase(), name = r.name.trim().replace(/\s+/g, ' ');
    if (mode === 'server') {
      try {
        const res = await api<{ user: ServerUser; csrfToken: string }>('auth/register', { method: 'POST', body: { name, email, password: r.password, system: r.system } });
        setCsrf(res.csrfToken); setUser(fromServer(res.user));
        return null;
      } catch (e) { return e instanceof ApiError ? e.message : 'The server could not be reached.'; }
    }
    const all = readLocal();
    if (all.some((a) => a.email === email) || DEMO_ACCOUNTS.some((a) => a.email === email)) return 'An account with this email already exists. Sign in instead.';
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const acct: LocalAccount = { email, name, system: r.system, salt: b64(salt), hash: await pbkdf2(r.password, salt) };
    try { window.localStorage.setItem(LOCAL_ACCOUNTS, JSON.stringify([...all, acct])); window.localStorage.setItem(KEY, email); }
    catch { return 'This browser is not allowing local storage, so an account cannot be kept here.'; }
    setUser(localUser(acct));
    return null;
  };
  const signOut = async () => {
    if (mode === 'server') { try { await api('auth/logout', { method: 'POST' }); } catch { /* already signed out */ } setCsrf(null); }
    setUser(null);
    try { window.localStorage.removeItem(KEY); } catch { /* ignore */ }
  };
  return <Ctx.Provider value={{ user, mode, signIn, register, signOut }}>{children}</Ctx.Provider>;
};

export const useAuth = () => useContext(Ctx);
