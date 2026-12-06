import React, { useState } from 'react';
import { LuLogIn, LuLogOut, LuUserRound, LuShieldCheck, LuUserPlus } from 'react-icons/lu';
import { ALL_SYSTEMS, systemCode } from '../data/systems';
import { DEMO_ACCOUNTS, DEMO_PASSWORD, registrationProblem, useAuth } from '../core/auth';
import { href, navigate } from '../core/router';
import { useToast } from '../core/toast';
import { Breadcrumbs } from './Pages';

export const LoginPage = ({ next, initialTab }: { next?: string; initialTab?: 'signin' | 'register' }) => {
  const { user, mode, signIn, signOut } = useAuth();
  const [tab, setTab] = useState<'signin' | 'register'>(initialTab ?? 'signin');
  const [busy, setBusy] = useState(false);
  const { notify } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) { setError('Enter an email and password.'); return; }
    setBusy(true);
    const err = await signIn(email, password);
    setBusy(false);
    setError(err);
    if (!err) {
      const acct = DEMO_ACCOUNTS.find((a) => a.email === email.trim().toLowerCase());
      notify('success', `Signed in${acct ? ` as ${acct.name}` : ''}`, mode === 'server' ? 'Checked by the server' : 'Local demo mode');
      navigate(next || (acct && acct.system !== 'all' ? `/systems/${acct.system}/demo?role=${acct.demoRole}` : '/systems'));
    }
  };

  return (
    <div className="page">
      <header className="page-head"><div className="container"><Breadcrumbs items={[{ label: 'Sign in' }]} /></div></header>
      <section className="section section--tight">
        <div className="container login-grid">
          <div className="panel login-panel">
            {user ? (
              <div className="login-signed">
                <LuUserRound size={36} aria-hidden="true" />
                <h1>Signed in</h1>
                <p>{user.name} · {user.role}</p>
                <div className="btn-row">
                  <a className="btn btn--primary" href={href(user.system !== 'all' ? `/systems/${user.system}/demo${user.demoRole ? `?role=${user.demoRole}` : ''}` : '/systems')}>Continue</a>
                  <button className="btn btn--ghost" onClick={async () => { await signOut(); notify('info', 'Signed out'); }}><LuLogOut aria-hidden="true" /> Sign out</button>
                </div>
              </div>
            ) : (<>
              <div className="role-tabs login-tabs" role="tablist" aria-label="Sign in or create an account">
                <button role="tab" aria-selected={tab === 'signin'} className={`role-tab${tab === 'signin' ? ' is-active' : ''}`} onClick={() => setTab('signin')}><LuLogIn aria-hidden="true" /><span>Sign in</span></button>
                <button role="tab" aria-selected={tab === 'register'} className={`role-tab${tab === 'register' ? ' is-active' : ''}`} onClick={() => setTab('register')}><LuUserPlus aria-hidden="true" /><span>Create account</span></button>
              </div>
              {tab === 'register' ? <RegisterForm next={next} /> : (
              <form onSubmit={submit} noValidate>
                <h1>Sign in</h1>
                <p className="muted">Use one of the fictional demo accounts. Each opens its system’s demo in that user’s view.</p>
                <label className="field"><span>Email</span><input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!error} /></label>
                <label className="field"><span>Password</span><input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={!!error} /></label>
                {error && <p className="field-error" role="alert">{error}</p>}
                <button className="btn btn--primary" type="submit" disabled={busy || mode === 'checking'}><LuLogIn aria-hidden="true" /> {busy ? 'Signing in…' : 'Sign in'}</button>
                <p className="auth-mode small" data-mode={mode}>{mode === 'server' ? 'Server sign-in: checked by the API (hashed passwords, HttpOnly session, role checks).' : mode === 'local' ? 'Local demo mode: no server on this site, so the session stays in this browser.' : 'Checking for the server…'}</p>
              </form>
              )}
            </>)}
          </div>
          <div className="panel">
            <h2><LuShieldCheck aria-hidden="true" /> Demo accounts</h2>
            <p className="muted small">All accounts are fictional. Password for every demo account: <code>{DEMO_PASSWORD}</code></p>
            <ul className="account-list">
              {DEMO_ACCOUNTS.map((a) => (
                <li key={a.email}>
                  <button className="account" onClick={() => { setEmail(a.email); setPassword(DEMO_PASSWORD); setError(null); }}>
                    <strong>{a.name}</strong><span>{a.role} · {a.description}</span><code>{a.email}</code>
                  </button>
                </li>
              ))}
            </ul>
            <p className="muted small">Local mode keeps the session in this browser only. With the backend running, sign-in is checked by the API (hashed passwords, HttpOnly session cookie, role checks on every request).</p>
          </div>
        </div>
      </section>
    </div>
  );
};

const RegisterForm = ({ next }: { next?: string }) => {
  const { mode, register } = useAuth();
  const { notify } = useToast();
  const [f, setF] = useState({ name: '', email: '', password: '', confirm: '', system: '00' });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = registrationProblem(f) ?? (f.password !== f.confirm ? 'The two passwords do not match.' : null);
    if (problem) { setError(problem); return; }
    setBusy(true);
    const err = await register(f);
    setBusy(false); setError(err);
    if (!err) {
      notify('success', 'Account created', mode === 'server' ? 'Saved on the server (hashed password); you are signed in.' : 'Kept in this browser (hashed password); you are signed in.');
      navigate(next || `/systems/${f.system}/demo`);
    }
  };
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <form onSubmit={submit} noValidate data-register>
      <h1>Create an account</h1>
      <p className="muted">A member account for one system: your changes to its demo are saved to your account. Please use made-up details for testing.</p>
      <label className="field"><span>Full name</span><input autoComplete="name" value={f.name} onChange={set('name')} /></label>
      <label className="field"><span>Email</span><input type="email" autoComplete="email" value={f.email} onChange={set('email')} /></label>
      <label className="field"><span>Password <small className="muted">(10+ characters, letters and numbers)</small></span><input type="password" autoComplete="new-password" value={f.password} onChange={set('password')} /></label>
      <label className="field"><span>Confirm password</span><input type="password" autoComplete="new-password" value={f.confirm} onChange={set('confirm')} /></label>
      <label className="field"><span>System</span><select value={f.system} onChange={set('system')}>{ALL_SYSTEMS.map((x) => <option key={x.num} value={x.num}>{systemCode(x)} · {x.short}</option>)}</select></label>
      {error && <p className="field-error" role="alert">{error}</p>}
      <button className="btn btn--primary" type="submit" disabled={busy || mode === 'checking'}><LuUserPlus aria-hidden="true" /> {busy ? 'Creating account…' : 'Create account'}</button>
      <p className="auth-mode small" data-mode={mode}>{mode === 'server' ? 'The server stores a scrypt hash of your password and gives your account member access to the chosen system only.' : 'Local demo mode: the account is kept in this browser with a hashed password.'}</p>
    </form>
  );
};
