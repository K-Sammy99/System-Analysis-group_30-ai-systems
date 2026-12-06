import React, { useEffect, useMemo, useState } from 'react';
import { LuSearch, LuHouse, LuShieldCheck, LuUpload, LuCheck, LuX, LuTriangleAlert, LuCalendarPlus, LuImage } from 'react-icons/lu';
import { useDemoState, uid } from '../../core/demoStore';
import { useToast } from '../../core/toast';
import { AiBadge, AuditLog, DemoShell, HumanReview, Kpi, Panel } from '../../components/demo';
import { BarChart } from '../../components/charts';
import { modelCard, humanise } from '../model';
import { AREAS, AVM_MODEL, LEGAL_ADVANCE_MONTHS, affordability, analysePhoto, parseQuery, priceLabel, valuate, verdict, type PhotoCheck, type Query } from './ai';
import { photoSrc, seedRe, type Listing, type ReState } from './seed';

type Ctx = { s: ReState; update: ReturnType<typeof useDemoState<ReState>>['update']; notify: ReturnType<typeof useToast>['notify'] };
const g = (x: number) => `GHS ${Math.round(x).toLocaleString()}`;
const val = (l: Listing) => valuate({ bedrooms: l.bedrooms, sqm: l.sqm, area: l.area, furnished: l.furnished, backup: l.backup, age: l.age });

export default function RealEstateDemo({ presenter, slide, initialRole }: { presenter?: boolean; slide?: string; initialRole?: string }) {
  const { state: s, update, reset } = useDemoState<ReState>('08', seedRe);
  const { notify } = useToast();
  const [role, setRole] = useState(initialRole ?? 'tenant');
  const ctx: Ctx = { s, update, notify };
  return (
    <DemoShell systemNum="08" title="Smart Real Estate" presenter={presenter} slide={slide} role={role} setRole={setRole}
      onReset={() => { reset(); notify('info', 'Demo reset', 'Listings and viewings restored.'); }}
      roles={[
        { id: 'tenant', label: 'Tenant / Buyer', icon: <LuSearch /> },
        { id: 'landlord', label: 'Landlord / Agent', icon: <LuHouse /> },
        { id: 'valuer', label: 'Valuer / Admin', icon: <LuShieldCheck /> },
      ]}>
      {role === 'tenant' && <TenantView {...ctx} />}
      {role === 'landlord' && <LandlordView {...ctx} />}
      {role === 'valuer' && <ValuerView {...ctx} />}
    </DemoShell>
  );
}

// ------------------------------------------------------------------ Tenant
const matches = (l: Listing, q: Query) => (!q.bedrooms || l.bedrooms === q.bedrooms) && (!q.maxRent || l.asking <= q.maxRent) && (!q.area || l.area === q.area)
  && (q.furnished === undefined || l.furnished === q.furnished) && q.features.every((f) => l.features.includes(f));

const TenantView = ({ s, update, notify }: Ctx) => {
  const [text, setText] = useState('2 bedroom furnished in East Legon under 10k with generator');
  const [q, setQ] = useState<Query>(parseQuery(text));
  const results = s.listings.filter((l) => l.status === 'Published' && matches(l, q));
  const [sel, setSel] = useState<string | null>(null);
  const cur = s.listings.find((l) => l.id === sel);
  const [income, setIncome] = useState('12000');
  const [when, setWhen] = useState('');
  const drop = (k: keyof Query, v?: string) => setQ((x) => (k === 'features' ? { ...x, features: x.features.filter((f) => f !== v) } : { ...x, [k]: undefined }));
  const request = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cur) return;
    if (!when || new Date(when) < new Date()) { notify('error', 'Choose a future date and time'); return; }
    update((x) => ({ ...x, viewings: [...x.viewings, { id: uid('VW'), listingId: cur.id, when, status: 'Requested' }] }), { actor: 'Renter Abena', action: `Requested viewing of ${cur.id} for ${new Date(when).toLocaleString()}` });
    notify('success', 'Viewing requested', 'The landlord will confirm. The exact address is shared once accepted.');
  };
  const a = cur ? affordability(Number(income) || 0, cur.asking, cur.advance) : null;
  return (
    <div className="demo-grid">
      <Panel title="Search in plain English" className="span-2" actions={<AiBadge kind="rules" />}>
        <form className="chat__form" onSubmit={(e) => { e.preventDefault(); setQ(parseQuery(text)); setSel(null); }}>
          <input value={text} onChange={(e) => setText(e.target.value)} aria-label="Describe the home you want" />
          <button className="btn btn--primary btn--sm" type="submit"><LuSearch aria-hidden="true" /> Search</button>
        </form>
        <div className="chip-row" style={{ marginTop: 10 }} aria-label="Understood as">
          <span className="muted small">Understood as:</span>
          {q.bedrooms && <button className="chip is-active" onClick={() => drop('bedrooms')}>{q.bedrooms} bed ✕</button>}
          {q.area && <button className="chip is-active" onClick={() => drop('area')}>{q.area} ✕</button>}
          {q.maxRent && <button className="chip is-active" onClick={() => drop('maxRent')}>≤ {g(q.maxRent)} ✕</button>}
          {q.furnished !== undefined && <button className="chip is-active" onClick={() => drop('furnished')}>{q.furnished ? 'furnished' : 'unfurnished'} ✕</button>}
          {q.features.map((f) => <button key={f} className="chip is-active" onClick={() => drop('features', f)}>{f} ✕</button>)}
        </div>
        <div className="chip-row">{['chamber and hall in Madina under 1500', '3 bed in Spintex with parking', 'furnished 1 bedroom Osu under 5k'].map((x) => <button key={x} className="chip" onClick={() => { setText(x); setQ(parseQuery(x)); setSel(null); }}>{x}</button>)}</div>
        {results.length === 0 ? <div className="empty-inline"><LuSearch aria-hidden="true" /><p>No listings match. Remove a filter chip to widen the search.</p></div> : (
          <div className="listing-grid">{results.map((l) => {
            const v = val(l); const lab = priceLabel(l.asking, v);
            return (
              <button key={l.id} className={`listing${sel === l.id ? ' is-active' : ''}`} onClick={() => setSel(l.id)}>
                <img src={photoSrc(l.photos[0])} alt={`Photo of ${l.title}`} />
                <span className="listing__body"><strong>{l.title}</strong><small>{l.area} · {l.bedrooms} bed · {l.sqm} m²</small>
                  <span className="listing__price">{g(l.asking)}/mo <span className="status-tag" style={{ ['--tone' as string]: lab.tone }}>{lab.label}</span></span>
                  <small className="muted">Fair {g(v.fair)} ({g(v.low)}–{g(v.high)})</small></span>
              </button>
            );
          })}</div>
        )}
      </Panel>
      {cur && (() => {
        const v = val(cur); return (
          <>
            <Panel title={`Why ${g(v.fair)} is fair for this home`} actions={<AiBadge kind="trained" />}>
              <ul className="contrib">{v.parts.map((p) => <li key={p.feature}>{humanise(p.feature)} = {p.value} → {p.pct >= 0 ? '+' : ''}{Math.round(p.pct * 100)}% on rent</li>)}</ul>
              <p className="model-card">{modelCard(AVM_MODEL)} (error on the log scale; ≈ ±{Math.round((Math.exp(AVM_MODEL.metrics.mae) - 1) * 100)}%)</p>
            </Panel>
            <Panel title="Affordability check" actions={<AiBadge kind="rules" />}>
              <label className="field"><span>Your monthly income (GHS, stays on this device)</span><input inputMode="numeric" value={income} onChange={(e) => setIncome(e.target.value)} /></label>
              {a && (
                <>
                  <div className="result__head" style={{ ['--tone' as string]: a.band === 'Comfortable' ? '#3fbf7f' : a.band === 'Stretched' ? '#f2a03d' : '#ef4f6b', marginTop: 10 }}><span>Rent is {Math.round(a.ratio * 100)}% of income</span><strong>{a.band}</strong><span>Upfront: {g(a.upfront)} ({cur.advance} months advance + 1 month agent fee) = {a.monthsOfIncome.toFixed(1)} months of income</span></div>
                  {a.illegalAdvance && <p className="alert alert--warn"><LuTriangleAlert aria-hidden="true" /> {cur.advance} months’ advance exceeds the {LEGAL_ADVANCE_MONTHS}-month limit in the Rent Act, 1963 (Act 220). You may ask the landlord to reduce it or contact the Rent Control Department.</p>}
                </>
              )}
              <form className="form-row" style={{ marginTop: 10 }} onSubmit={request}>
                <label className="field"><span>Viewing date & time</span><input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} /></label>
                <button className="btn btn--primary" type="submit"><LuCalendarPlus aria-hidden="true" /> Request viewing</button>
              </form>
            </Panel>
          </>
        );
      })()}
    </div>
  );
};

// ------------------------------------------------------------------ Landlord
const useFingerprints = (listings: Listing[]) => {
  const [fps, setFps] = useState<{ listing: string; hash: string }[]>([]);
  useEffect(() => {
    let live = true;
    Promise.all(listings.filter((l) => l.status !== 'Rejected').flatMap((l) => l.photos.map((p) => analysePhoto(photoSrc(p)).then((r) => ({ listing: l.id, hash: r.hash })))))
      .then((x) => live && setFps(x)).catch(() => undefined);
    return () => { live = false; };
  }, [listings]);
  return fps;
};

const LandlordView = ({ s, update, notify }: Ctx) => {
  const fps = useFingerprints(s.listings);
  const [f, setF] = useState({ title: '3-bed apartment, Airport Hills', area: 'Airport Residential', bedrooms: '3', sqm: '150', furnished: true, backup: true, age: '5', asking: '12000', advance: '12' });
  const [photos, setPhotos] = useState<Listing['photos']>([{ kind: 'gen', seed: 23 }]);
  const [checks, setChecks] = useState<(PhotoCheck & ReturnType<typeof verdict>)[] | null>(null);
  const [busy, setBusy] = useState(false);
  const v = valuate({ bedrooms: Number(f.bedrooms) || 1, sqm: Number(f.sqm) || 50, area: f.area, furnished: f.furnished, backup: f.backup, age: Number(f.age) || 0 });
  const onFiles = (files: FileList | null) => {
    if (!files) return;
    Array.from(files).slice(0, 4).forEach((file) => {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 5 * 1024 * 1024) { notify('error', `${file.name} rejected`, 'Use JPG, PNG or WebP up to 5 MB.'); return; }
      const r = new FileReader();
      r.onload = () => { setPhotos((p) => [...p, { kind: 'upload', data: String(r.result) }]); setChecks(null); };
      r.readAsDataURL(file);
    });
  };
  const runChecks = async () => {
    setBusy(true);
    try { const res = await Promise.all(photos.map(async (p) => { const c = await analysePhoto(photoSrc(p)); return { ...c, ...verdict(c, fps) }; })); setChecks(res); }
    catch { notify('error', 'Photo check failed'); } finally { setBusy(false); }
  };
  const submit = async () => {
    const n = (k: keyof typeof f) => Number(f[k]);
    if (f.title.trim().length < 8 || !(n('bedrooms') >= 1 && n('bedrooms') <= 8) || !(n('sqm') >= 15 && n('sqm') <= 1000) || !(n('asking') >= 200) || !(n('advance') >= 0 && n('advance') <= 24)) { notify('error', 'Check the listing details', 'Title, bedrooms 1–8, area 15–1000 m², rent ≥ 200, advance 0–24 months.'); return; }
    if (!photos.length) { notify('error', 'Add at least one photo'); return; }
    if (!checks) { notify('error', 'Run the photo check first'); return; }
    const flags = [
      ...checks.flatMap((c, i) => [c.duplicateOf ? `Photo ${i + 1} matches a photo in listing ${c.duplicateOf}` : '', c.dark ? `Photo ${i + 1} too dark (${c.brightness})` : '', c.blurry ? `Photo ${i + 1} blurry (sharpness ${c.sharpness})` : '']).filter(Boolean),
      ...(n('asking') > v.fair * 1.35 ? [`Asking ${Math.round((n('asking') / v.fair - 1) * 100)}% above fair rent`] : []),
    ];
    const hardFlag = checks.some((c) => c.duplicateOf) || n('asking') > v.fair * 1.35;
    const l: Listing = { id: uid('L'), title: f.title.trim(), area: f.area, bedrooms: n('bedrooms'), sqm: n('sqm'), furnished: f.furnished, backup: f.backup, features: f.backup ? ['generator', 'water'] : [], age: n('age'), asking: n('asking'), advance: n('advance'), owner: 'You (demo agent)', photos, status: hardFlag ? 'Flagged' : 'Published', flags };
    update((x) => ({ ...x, listings: [...x.listings, l] }), { actor: 'Agent (demo)', action: `Submitted ${l.id}: ${l.status}${flags.length ? ` — ${flags.join('; ')}` : ''}` });
    notify(hardFlag ? 'info' : 'success', hardFlag ? 'Sent to valuer review' : 'Listing published', hardFlag ? flags[0] : 'Renters can now find it.');
    setChecks(null);
  };
  const pending = s.viewings.filter((w) => w.status === 'Requested');
  return (
    <div className="demo-grid">
      <Panel title="Create a listing">
        <div className="form-grid">
          <label className="field" style={{ gridColumn: '1 / -1' }}><span>Title</span><input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></label>
          <label className="field"><span>Area</span><select value={f.area} onChange={(e) => setF({ ...f, area: e.target.value })}>{AREAS.map((a) => <option key={a.name}>{a.name}</option>)}</select></label>
          <label className="field"><span>Bedrooms</span><input inputMode="numeric" value={f.bedrooms} onChange={(e) => setF({ ...f, bedrooms: e.target.value })} /></label>
          <label className="field"><span>Floor area (m²)</span><input inputMode="numeric" value={f.sqm} onChange={(e) => setF({ ...f, sqm: e.target.value })} /></label>
          <label className="field"><span>Building age (years)</span><input inputMode="numeric" value={f.age} onChange={(e) => setF({ ...f, age: e.target.value })} /></label>
          <label className="field"><span>Asking rent (GHS/month)</span><input inputMode="numeric" value={f.asking} onChange={(e) => setF({ ...f, asking: e.target.value })} /></label>
          <label className="field"><span>Advance (months)</span><input inputMode="numeric" value={f.advance} onChange={(e) => setF({ ...f, advance: e.target.value })} /></label>
          <label className="check"><input type="checkbox" checked={f.furnished} onChange={(e) => setF({ ...f, furnished: e.target.checked })} /> Furnished</label>
          <label className="check"><input type="checkbox" checked={f.backup} onChange={(e) => setF({ ...f, backup: e.target.checked })} /> Generator / water storage</label>
        </div>
        <div className="result__head" style={{ ['--tone' as string]: '#c78bf2', marginTop: 12 }}><span>Suggested rent (trained model)</span><strong>{g(v.fair)}</strong><span>80% range {g(v.low)}–{g(v.high)}</span></div>
        {Number(f.advance) > LEGAL_ADVANCE_MONTHS && <p className="alert alert--warn"><LuTriangleAlert aria-hidden="true" /> Advance above {LEGAL_ADVANCE_MONTHS} months exceeds the Rent Act limit; renters will see a warning.</p>}
      </Panel>
      <Panel title="Photos" actions={<AiBadge kind="rules" />}>
        <div className="leaf-grid">
          {photos.map((p, i) => (
            <figure key={i} className="photo">
              <img src={photoSrc(p)} alt={`Listing photo ${i + 1}`} />
              <button className="icon-btn icon-btn--sm" onClick={() => { setPhotos(photos.filter((_, j) => j !== i)); setChecks(null); }} aria-label={`Remove photo ${i + 1}`}><LuX /></button>
              {checks?.[i] && <figcaption className={checks[i].duplicateOf || checks[i].dark || checks[i].blurry ? 'bad' : 'ok'}>{checks[i].duplicateOf ? `Duplicate of ${checks[i].duplicateOf}` : checks[i].dark ? 'Too dark' : checks[i].blurry ? 'Blurry' : 'OK'}</figcaption>}
            </figure>
          ))}
        </div>
        <div className="btn-row">
          <label className="btn btn--ghost btn--sm"><LuUpload aria-hidden="true" /> Upload photos<input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(e) => onFiles(e.target.files)} /></label>
          <span className="muted small">Test samples:</span>
          <button className="btn btn--ghost btn--sm" onClick={() => { setPhotos([...photos, { kind: 'gen', seed: 2 }]); setChecks(null); }}><LuImage aria-hidden="true" /> Re-used photo</button>
          <button className="btn btn--ghost btn--sm" onClick={() => { setPhotos([...photos, { kind: 'gen', seed: 29, dark: true }]); setChecks(null); }}>Dark photo</button>
          <button className="btn btn--ghost btn--sm" onClick={() => { setPhotos([...photos, { kind: 'gen', seed: 31, blur: true }]); setChecks(null); }}>Blurry photo</button>
        </div>
        <button className="btn btn--primary" style={{ marginTop: 10 }} onClick={runChecks} disabled={busy || !fps.length}>{busy ? 'Checking…' : 'Check photos'}</button>
        {checks && <table className="data-table data-table--compact"><thead><tr><th>#</th><th>Fingerprint</th><th>Brightness</th><th>Sharpness</th></tr></thead><tbody>{checks.map((c, i) => <tr key={i}><td>{i + 1}</td><td><code>{c.hash}</code></td><td>{c.brightness}</td><td>{c.sharpness}</td></tr>)}</tbody></table>}
        <p className="model-card">Compared with {fps.length} photo fingerprints already on the platform (≤ 5 differing bits = same photo).</p>
        <button className="btn btn--primary" onClick={submit}><LuCheck aria-hidden="true" /> Submit listing</button>
      </Panel>
      <Panel title="Viewing requests" className="span-2">
        {pending.length === 0 ? <p className="muted">No pending requests.</p> : <ul className="list-rows">{pending.map((w) => (
          <li key={w.id}><strong>{s.listings.find((l) => l.id === w.listingId)?.title}</strong><span>{new Date(w.when).toLocaleString()}</span>
            <button className="btn btn--sm btn--primary" onClick={() => { update((x) => ({ ...x, viewings: x.viewings.map((y) => (y.id === w.id ? { ...y, status: 'Accepted' } : y)) }), { actor: 'Agent (demo)', action: `Accepted viewing ${w.id}` }); notify('success', 'Viewing accepted', 'Renter notified with the address.'); }}>Accept</button></li>
        ))}</ul>}
      </Panel>
    </div>
  );
};

// ------------------------------------------------------------------ Valuer
const ValuerView = ({ s, update, notify }: Ctx) => {
  const flagged = s.listings.filter((l) => l.status === 'Flagged');
  const [reason, setReason] = useState('');
  const decide = (l: Listing, ok: boolean) => {
    if (!ok && reason.trim().length < 10) { notify('error', 'Give a reason for rejection'); return; }
    update((x) => ({ ...x, listings: x.listings.map((y) => (y.id === l.id ? { ...y, status: ok ? 'Published' : 'Rejected', reason: reason.trim() || undefined } : y)) }), { actor: 'Valuer K. Asare', action: `${ok ? 'Approved' : 'Rejected'} ${l.id}${reason ? ` — ${reason.trim()}` : ''}` });
    notify('success', ok ? 'Listing approved' : 'Listing rejected'); setReason('');
  };
  const pub = s.listings.filter((l) => l.status === 'Published');
  const byArea = useMemo(() => AREAS.map((a) => {
    const ls = pub.filter((l) => l.area === a.name);
    return { label: a.name.split(' ')[0], value: ls.length ? Math.round(ls.reduce((t, l) => t + val(l).fair / l.bedrooms, 0) / ls.length) : 0 };
  }).filter((x) => x.value > 0), [pub]);
  return (
    <div className="demo-grid">
      <div className="kpi-row">
        <Kpi label="Published listings" value={pub.length} />
        <Kpi label="Awaiting review" value={flagged.length} tone="#f2a03d" />
        <Kpi label="Above market (> 35%)" value={pub.filter((l) => l.asking > val(l).fair * 1.35).length} tone="#ef4f6b" note="published listings" />
        <Kpi label="Illegal advance asked" value={pub.filter((l) => l.advance > LEGAL_ADVANCE_MONTHS).length} tone="#c78bf2" note={`> ${LEGAL_ADVANCE_MONTHS} months`} />
      </div>
      <Panel title="Flagged listings" className="span-2" actions={<AiBadge kind="rules" />}>
        {flagged.length === 0 ? <div className="empty-inline"><LuCheck aria-hidden="true" /><p>Nothing to review.</p></div> : (
          <ul className="review-list">{flagged.map((l) => {
            const v = val(l);
            return (
              <li key={l.id}>
                <img src={photoSrc(l.photos[0])} alt={`Photo of ${l.title}`} width={110} height={110} />
                <div>
                  <strong>{l.id} · {l.title} · {l.area}</strong>
                  <p className="small muted">Asking {g(l.asking)} · fair {g(v.fair)} ({g(v.low)}–{g(v.high)}) · owner {l.owner}</p>
                  <ul className="concepts concepts--block">{(l.flags ?? []).map((x) => <li key={x} className="bad"><LuTriangleAlert aria-hidden="true" /> {x}</li>)}</ul>
                  <div className="btn-row"><input placeholder="Reason (required to reject)" value={reason} onChange={(e) => setReason(e.target.value)} className="inline-input" /><button className="btn btn--sm btn--primary" onClick={() => decide(l, true)}>Approve</button><button className="btn btn--sm btn--danger" onClick={() => decide(l, false)}>Reject</button></div>
                </div>
              </li>
            );
          })}</ul>
        )}
        <HumanReview>The checks flag; the valuer decides. Rejections carry a reason shown to the lister.</HumanReview>
      </Panel>
      <Panel title="Fair rent per bedroom by area (GHS)" actions={<AiBadge kind="trained" />}><BarChart label="Fair rent per bedroom by area" data={byArea.map((x) => ({ ...x, color: '#c78bf2' }))} /></Panel>
      <Panel title="Activity log"><AuditLog entries={s.audit} /></Panel>
    </div>
  );
};
