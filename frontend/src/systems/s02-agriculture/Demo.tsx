import React, { useMemo, useState } from 'react';
import { LuLayoutDashboard, LuSprout, LuMicroscope, LuShoppingCart, LuUpload, LuScanLine, LuCheck, LuMegaphone, LuMessageCircle, LuCloudRain, LuPlus } from 'react-icons/lu';
import { useDemoState, uid } from '../../core/demoStore';
import { useToast } from '../../core/toast';
import { AiBadge, AuditLog, DemoShell, HumanReview, Kpi, Panel } from '../../components/demo';
import { BarChart, Meter } from '../../components/charts';
import { modelCard, humanise } from '../model';
import { ANSWERS, LEAF_SAMPLES, STAGES, YIELD_MODEL, analyseImage, answerQuestion, forecastYield, irrigationPlan, leafSvg, type ColourAnalysis } from './ai';
import { seedAgri, type AgriState, type Plot, type Scan } from './seed';

type Ctx = { s: AgriState; update: ReturnType<typeof useDemoState<AgriState>>['update']; notify: ReturnType<typeof useToast>['notify'] };
const svgUrl = (svg: string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
const plotForecast = (p: Plot) => forecastYield({ season_rain_mm: p.seasonRain, fertiliser_kg_acre: p.fertiliser, crop_health: p.health, improved_seed: p.seed, weedings: p.weedings }, p.acres);
const pct = (x: number) => `${Math.round(x * 100)}%`;
const LABELS = ['Fall armyworm damage', 'Cassava mosaic disease', 'Early blight (Alternaria)', 'Maize streak virus', 'Nutrient deficiency (nitrogen)', 'No disease detected'];

export default function AgricultureDemo({ presenter, slide, initialRole }: { presenter?: boolean; slide?: string; initialRole?: string }) {
  const { state: s, update, reset } = useDemoState<AgriState>('02', seedAgri);
  const { notify } = useToast();
  const [role, setRole] = useState(initialRole ?? (presenter ? 'farmer' : 'dashboard'));
  const ctx: Ctx = { s, update, notify };
  return (
    <DemoShell systemNum="02" title="Precision Agriculture" presenter={presenter} slide={slide} role={role} setRole={setRole}
      onReset={() => { reset(); notify('info', 'Demo reset', 'Sample farms, scans and bookings restored.'); }}
      roles={[
        { id: 'dashboard', label: 'Dashboard', icon: <LuLayoutDashboard /> },
        { id: 'farmer', label: 'Farmer', icon: <LuSprout /> },
        { id: 'agronomist', label: 'Agronomist', icon: <LuMicroscope /> },
        { id: 'buyer', label: 'Produce Buyer', icon: <LuShoppingCart /> },
      ]}>
      {role === 'dashboard' && <Dashboard {...ctx} />}
      {role === 'farmer' && <FarmerView {...ctx} />}
      {role === 'agronomist' && <AgronomistView {...ctx} />}
      {role === 'buyer' && <BuyerView {...ctx} />}
    </DemoShell>
  );
}

const Dashboard = ({ s }: Ctx) => {
  const fc = s.plots.map((p) => ({ p, f: plotForecast(p) }));
  const regions = [...new Set(s.plots.map((p) => p.region))];
  return (
    <div className="demo-grid">
      <div className="kpi-row">
        <Kpi label="Registered plots" value={s.plots.length} note={`${s.plots.reduce((t, p) => t + p.acres, 0)} acres`} />
        <Kpi label="Scans awaiting agronomist" value={s.scans.filter((x) => x.status === 'Awaiting agronomist').length} tone="#f2a03d" note="confidence below 85% or uploaded photo" />
        <Kpi label="Forecast harvest" value={`${fc.reduce((t, x) => t + x.f.tonnes, 0).toFixed(1)} t`} tone="#5bbf5a" note="trained regression model" />
        <Kpi label="Pre-booked" value={`${s.bookings.reduce((t, b) => t + b.tonnes, 0)} t`} tone="#4d8df7" note={`${s.bookings.length} buyer bookings`} />
      </div>
      <Panel title="Forecast harvest by region (tonnes)" actions={<AiBadge kind="trained" />}>
        <BarChart label="Forecast tonnes by region" data={regions.map((r) => ({ label: r, value: +fc.filter((x) => x.p.region === r).reduce((t, x) => t + x.f.tonnes, 0).toFixed(1), color: '#5bbf5a' }))} />
      </Panel>
      <Panel title="Recent scans">
        <ul className="list-rows">{s.scans.slice(-5).reverse().map((sc) => (
          <li key={sc.id}><strong>{sc.finalLabel ?? sc.label}</strong><span>{s.plots.find((p) => p.id === sc.plotId)?.farmer} · affected {pct(sc.affected)}</span><span className="status-tag" style={{ ['--tone' as string]: sc.status === 'Awaiting agronomist' ? '#f2a03d' : '#3fbf7f' }}>{sc.status}</span></li>
        ))}</ul>
      </Panel>
      <Panel title="Pest alerts"><ul className="list-rows">{s.alerts.slice().reverse().map((a) => <li key={a.id} className="list-rows__block"><strong><LuMegaphone aria-hidden="true" /> {a.region}</strong><p>{a.text}</p></li>)}</ul></Panel>
      <Panel title="Activity log (audit trail)"><AuditLog entries={s.audit} /></Panel>
    </div>
  );
};

// ------------------------------------------------------------------ Farmer
const FarmerView = ({ s, update, notify }: Ctx) => {
  const [plotId, setPlotId] = useState(s.plots[0].id);
  const plot = s.plots.find((p) => p.id === plotId) ?? s.plots[0];
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ farmer: '', region: 'Ashanti', crop: 'Maize', acres: '2', soil: 'loam' as Plot['soil'] });
  const [err, setErr] = useState<Record<string, string>>({});

  const addPlot = (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (form.farmer.trim().length < 3) er.farmer = 'Enter the farmer’s name.';
    const a = Number(form.acres); if (!(a >= 0.1 && a <= 200)) er.acres = 'Acres must be between 0.1 and 200.';
    setErr(er); if (Object.keys(er).length) return;
    const p: Plot = { id: uid('PL'), farmer: form.farmer.trim(), region: form.region, crop: form.crop, acres: a, soil: form.soil, stage: 'initial', fertiliser: 40, seed: 0, weedings: 1, health: 0.85, seasonRain: 780 };
    update((st) => ({ ...st, plots: [...st.plots, p] }), { actor: p.farmer, action: `Registered ${p.acres}-acre ${p.crop} plot in ${p.region}` });
    setPlotId(p.id); setAdding(false); notify('success', 'Plot registered', `${p.crop}, ${p.acres} acres.`);
  };

  return (
    <div className="demo-grid">
      <Panel title="My plots" className="span-2" actions={<button className="btn btn--sm btn--ghost" onClick={() => setAdding((v) => !v)}><LuPlus aria-hidden="true" /> Register plot</button>}>
        {adding && (
          <form className="form-grid form-card" onSubmit={addPlot} noValidate>
            <label className="field"><span>Farmer name</span><input value={form.farmer} onChange={(e) => setForm({ ...form, farmer: e.target.value })} aria-invalid={!!err.farmer} />{err.farmer && <em className="field-error">{err.farmer}</em>}</label>
            <label className="field"><span>Region</span><select value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })}><option>Ashanti</option><option>Bono East</option><option>Northern</option><option>Eastern</option></select></label>
            <label className="field"><span>Crop</span><select value={form.crop} onChange={(e) => setForm({ ...form, crop: e.target.value })}><option>Maize</option><option>Cassava</option><option>Tomato</option></select></label>
            <label className="field"><span>Acres</span><input inputMode="decimal" value={form.acres} onChange={(e) => setForm({ ...form, acres: e.target.value })} aria-invalid={!!err.acres} />{err.acres && <em className="field-error">{err.acres}</em>}</label>
            <label className="field"><span>Soil</span><select value={form.soil} onChange={(e) => setForm({ ...form, soil: e.target.value as Plot['soil'] })}><option value="sandy">Sandy</option><option value="loam">Loam</option><option value="clay">Clay</option></select></label>
            <button className="btn btn--primary" type="submit">Save plot</button>
          </form>
        )}
        <div className="chip-row" role="radiogroup" aria-label="Plot">
          {s.plots.map((p) => <button key={p.id} role="radio" aria-checked={p.id === plot.id} className={`chip${p.id === plot.id ? ' is-active' : ''}`} onClick={() => setPlotId(p.id)}>{p.farmer} · {p.crop} · {p.acres} ac</button>)}
        </div>
      </Panel>
      <ScanPanel plot={plot} s={s} update={update} notify={notify} />
      <IrrigationPanel plot={plot} />
      <AssistantPanel notify={notify} />
      <Panel title="My scan history">
        <ul className="list-rows">{s.scans.filter((x) => x.plotId === plot.id).reverse().map((x) => (
          <li key={x.id}><strong>{x.finalLabel ?? x.label}</strong><span>{new Date(x.at).toLocaleDateString()}</span><span className="status-tag" style={{ ['--tone' as string]: x.status === 'Awaiting agronomist' ? '#f2a03d' : '#3fbf7f' }}>{x.status}</span></li>
        ))}{!s.scans.some((x) => x.plotId === plot.id) && <li className="muted">No scans for this plot yet.</li>}</ul>
      </Panel>
    </div>
  );
};

const ScanPanel = ({ plot, update, notify }: Ctx & { plot: Plot }) => {
  const [sample, setSample] = useState<string>(LEAF_SAMPLES[0].id);
  const [upload, setUpload] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<null | { label: string; confidence: number | null; colours: ColourAnalysis; treatment: string; status: Scan['status'] }>(null);

  const onFile = (f?: File) => {
    if (!f) return;
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { notify('error', 'Unsupported file', 'Upload a JPG, PNG or WebP photo.'); return; }
    if (f.size > 5 * 1024 * 1024) { notify('error', 'Photo too large', 'The limit is 5 MB.'); return; }
    const r = new FileReader();
    r.onload = () => { setUpload(String(r.result)); setResult(null); };
    r.readAsDataURL(f);
  };
  const scan = async () => {
    setBusy(true); setResult(null);
    const smp = LEAF_SAMPLES.find((x) => x.id === sample)!;
    const src = upload ?? svgUrl(leafSvg(smp, 320));
    try {
      const colours = await analyseImage(src);
      await new Promise((r) => setTimeout(r, 600));
      const res = upload
        ? { label: colours.affected > 0.12 ? 'Possible disease – needs expert review' : 'No obvious lesions', confidence: null, colours, treatment: 'An agronomist will review this photo and send advice. Isolate badly affected plants meanwhile.', status: 'Awaiting agronomist' as const }
        : { label: smp.label, confidence: smp.confidence, colours, treatment: smp.treatment, status: (smp.confidence >= 0.85 ? 'Auto-confirmed' : 'Awaiting agronomist') as Scan['status'] };
      setResult(res);
      const scanRec: Scan = { id: uid('SC'), plotId: plot.id, sampleId: upload ? undefined : smp.id, uploaded: !!upload, label: res.label, confidence: res.confidence ?? 0, affected: colours.affected, status: res.status, at: new Date().toISOString() };
      update((st) => ({
        ...st, scans: [...st.scans, scanRec],
        plots: st.plots.map((p) => (p.id === plot.id ? { ...p, health: Math.max(0.2, +(1 - colours.affected * 1.1).toFixed(2)) } : p)),
      }), { actor: plot.farmer, action: `Scanned leaf: ${res.label}${res.confidence ? ` (${pct(res.confidence)})` : ''} → ${res.status}` });
      notify(res.status === 'Auto-confirmed' ? 'success' : 'info', 'Scan complete', res.status === 'Auto-confirmed' ? 'Treatment plan ready.' : 'Sent to an agronomist for confirmation.');
    } catch (e) {
      notify('error', 'Scan failed', e instanceof Error ? e.message : 'Unknown error');
    } finally { setBusy(false); }
  };

  return (
    <Panel title="Leaf scan" actions={<AiBadge kind="simulated" />}>
      <p className="muted small">Choose a sample photo or upload your own (JPG/PNG, max 5 MB). Colour analysis is real; disease labels on samples are prepared examples.</p>
      <div className="leaf-grid" role="radiogroup" aria-label="Sample leaf photos">
        {LEAF_SAMPLES.map((l) => (
          <button key={l.id} role="radio" aria-checked={!upload && sample === l.id} className={`leaf${!upload && sample === l.id ? ' is-active' : ''}`} onClick={() => { setSample(l.id); setUpload(null); setResult(null); }} title={l.title}>
            <img src={svgUrl(leafSvg(l, 120))} alt={l.title} width={72} height={72} /><span>{l.crop}</span>
          </button>
        ))}
        <label className={`leaf leaf--upload${upload ? ' is-active' : ''}`}>
          {upload ? <img src={upload} alt="Uploaded leaf" width={72} height={72} /> : <LuUpload size={26} aria-hidden="true" />}
          <span>{upload ? 'Your photo' : 'Upload'}</span>
          <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} aria-label="Upload a leaf photo" />
        </label>
      </div>
      <button className="btn btn--primary" onClick={scan} disabled={busy}>{busy ? <><span className="spinner" aria-hidden="true" /> Analysing…</> : <><LuScanLine aria-hidden="true" /> Scan leaf</>}</button>
      {result && (
        <div className="result">
          <div className="result__head" style={{ ['--tone' as string]: result.status === 'Auto-confirmed' ? (result.label.startsWith('No') ? '#3fbf7f' : '#f2a03d') : '#4d8df7' }}>
            <span>{result.confidence ? `Sample label · confidence ${pct(result.confidence)}` : 'Uploaded photo · colour analysis only'}</span><strong style={{ fontSize: '1.1rem' }}>{result.label}</strong><span>{result.status}</span>
          </div>
          <div className="colour-bars">
            <span>Healthy green {pct(result.colours.green)}</span><Meter value={result.colours.green} label="Green share" tone="#3fbf7f" />
            <span>Yellowing {pct(result.colours.yellow)}</span><Meter value={result.colours.yellow} label="Yellow share" tone="#e0c33a" />
            <span>Brown lesions {pct(result.colours.brown)}</span><Meter value={result.colours.brown} label="Brown share" tone="#a0662e" />
          </div>
          <p><b>Advice:</b> {result.treatment}</p>
          <HumanReview>{result.status === 'Auto-confirmed' ? 'High-confidence result. Agronomists can still review it from their console.' : 'An agronomist confirms or corrects this result before treatment advice is final.'}</HumanReview>
        </div>
      )}
    </Panel>
  );
};

const IrrigationPanel = ({ plot }: { plot: Plot }) => {
  const [stage, setStage] = useState(plot.stage);
  const [rain, setRain] = useState([0, 14, 2, 0, 0, 22, 5]);
  const plan = useMemo(() => irrigationPlan(plot.acres, stage, rain, plot.soil), [plot, stage, rain]);
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return d.toLocaleDateString([], { weekday: 'short' }); });
  return (
    <Panel title={`Irrigation plan · ${plot.acres} ac ${plot.crop}`} actions={<AiBadge kind="rules" />}>
      <div className="form-row">
        <label className="field"><span>Growth stage</span><select value={stage} onChange={(e) => setStage(e.target.value)}>{STAGES.map((st) => <option key={st.id} value={st.id}>{st.label} · Kc {st.kc}</option>)}</select></label>
      </div>
      <fieldset className="rain-inputs"><legend><LuCloudRain aria-hidden="true" /> 7-day rain forecast (mm) — sample forecast, edit to test</legend>
        {rain.map((r, i) => <label key={i}><span>{days[i]}</span><input type="number" min={0} max={120} value={r} onChange={(e) => setRain(rain.map((x, j) => (j === i ? Math.max(0, Number(e.target.value)) : x)))} /></label>)}
      </fieldset>
      <BarChart label="Planned watering per day (litres)" height={170} data={plan.days.map((d, i) => ({ label: days[i], value: d.litres, color: d.decision === 'Skip' ? '#3b9cf0' : '#5bbf5a' }))} />
      <table className="data-table data-table--compact"><thead><tr><th>Day</th><th>ETc mm</th><th>Eff. rain</th><th>Decision</th></tr></thead>
        <tbody>{plan.days.map((d, i) => <tr key={i}><td>{days[i]}</td><td>{d.etc}</td><td>{d.eff}</td><td>{d.decision === 'Skip' ? 'Skip (rain covers need)' : `Water ${d.litres.toLocaleString()} L`}</td></tr>)}</tbody></table>
      <p className="model-card">ETc = ET₀ {4.6} mm × Kc {plan.kc}. Week total {plan.planned.toLocaleString()} L vs {plan.fixed.toLocaleString()} L on a fixed schedule · <b>{pct(plan.saved)} water saved</b>.</p>
    </Panel>
  );
};

const AssistantPanel = ({ notify }: { notify: Ctx['notify'] }) => {
  const [lang, setLang] = useState<'en' | 'tw'>('en');
  const [q, setQ] = useState('');
  const [log, setLog] = useState<{ q: string; a: string }[]>([]);
  const ask = (text = q) => {
    if (text.trim().length < 3) { notify('error', 'Type a question first'); return; }
    const a = answerQuestion(text, lang) ?? (lang === 'tw' ? 'Mennim mmuae a wɔapene so. Yɛde wo asɛmmisa no bɛkɔ ma ɔbenfo.' : 'I do not have an approved answer for that yet. Your question has been sent to an agronomist.');
    setLog([...log, { q: text, a }]); setQ('');
  };
  return (
    <Panel title="Farming assistant" actions={<AiBadge kind="simulated" />}>
      <div className="seg" role="radiogroup" aria-label="Language">
        <button role="radio" aria-checked={lang === 'en'} className={lang === 'en' ? 'is-active' : ''} onClick={() => setLang('en')}>English</button>
        <button role="radio" aria-checked={lang === 'tw'} className={lang === 'tw' ? 'is-active' : ''} onClick={() => setLang('tw')}>Twi</button>
      </div>
      <div className="chat">
        {log.length === 0 && <p className="muted small">Try: “How do I treat armyworm?” or “When should I apply fertiliser?”</p>}
        {log.map((m, i) => <div key={i}><p className="chat__q">{m.q}</p><p className="chat__a"><LuMessageCircle aria-hidden="true" /> {m.a}</p></div>)}
      </div>
      <form className="chat__form" onSubmit={(e) => { e.preventDefault(); ask(); }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask about pests, fertiliser, watering…" aria-label="Your question" />
        <button className="btn btn--primary btn--sm" type="submit">Ask</button>
      </form>
      <div className="chip-row">{['How do I treat armyworm?', 'When should I apply fertiliser?', 'My cassava leaves are yellow'].map((x) => <button key={x} className="chip" onClick={() => ask(x)}>{x}</button>)}</div>
      <p className="model-card">Answers come from {ANSWERS.length} agronomist-approved entries. Voice input and translation are simulated with prepared Twi text.</p>
    </Panel>
  );
};

// ------------------------------------------------------------------ Agronomist
const AgronomistView = ({ s, update, notify }: Ctx) => {
  const queue = s.scans.filter((x) => x.status === 'Awaiting agronomist');
  const [region, setRegion] = useState('Ashanti');
  const [text, setText] = useState('');
  const decide = (sc: Scan, label: string) => {
    const corrected = label !== sc.label;
    update((st) => ({ ...st, scans: st.scans.map((x) => (x.id === sc.id ? { ...x, status: corrected ? 'Corrected' : 'Verified', finalLabel: label } : x)) }),
      { actor: 'Agronomist E. Asiedu', action: `${corrected ? 'Corrected' : 'Verified'} scan ${sc.id}: ${label}` });
    notify('success', corrected ? 'Diagnosis corrected' : 'Diagnosis verified', 'The farmer has been notified.');
  };
  const broadcast = (e: React.FormEvent) => {
    e.preventDefault();
    if (text.trim().length < 15) { notify('error', 'Alert too short', 'Describe the pest and the action farmers should take.'); return; }
    update((st) => ({ ...st, alerts: [...st.alerts, { id: uid('AL'), region, text: text.trim(), at: new Date().toISOString() }] }), { actor: 'Agronomist E. Asiedu', action: `Broadcast pest alert to ${region}` });
    notify('success', 'Alert sent', `${s.plots.filter((p) => p.region === region).length} farmers in ${region} notified by SMS (simulated).`); setText('');
  };
  return (
    <div className="demo-grid">
      <Panel title="Scans awaiting review" className="span-2" actions={<AiBadge kind="simulated" />}>
        {queue.length === 0 ? <div className="empty-inline"><LuCheck aria-hidden="true" /><p>No scans waiting. Scan a leaf below 85% confidence or upload a photo in the Farmer view.</p></div> : (
          <ul className="review-list">{queue.map((sc) => {
            const sm = LEAF_SAMPLES.find((l) => l.id === sc.sampleId);
            const plot = s.plots.find((p) => p.id === sc.plotId);
            return (
              <li key={sc.id}>
                {sm ? <img src={svgUrl(leafSvg(sm, 120))} alt={sm.title} width={84} height={84} /> : <div className="leaf-ph">Uploaded photo</div>}
                <div>
                  <strong>{plot?.farmer} · {plot?.crop}</strong>
                  <p className="muted small">AI: {sc.label}{sc.confidence ? ` (${pct(sc.confidence)})` : ''} · affected leaf {pct(sc.affected)}</p>
                  <div className="btn-row">
                    <button className="btn btn--sm btn--primary" onClick={() => decide(sc, sc.label)} disabled={!sc.confidence}>Confirm</button>
                    <select aria-label="Correct the label" value="" onChange={(e) => e.target.value && decide(sc, e.target.value)}><option value="">Correct to…</option>{LABELS.map((l) => <option key={l}>{l}</option>)}</select>
                  </div>
                </div>
              </li>
            );
          })}</ul>
        )}
        <HumanReview>Agronomist decisions are stored as the final label beside the AI label, so the model can later be retrained on corrected data.</HumanReview>
      </Panel>
      <Panel title="Broadcast a pest alert">
        <form onSubmit={broadcast} className="form-stack">
          <label className="field"><span>Region</span><select value={region} onChange={(e) => setRegion(e.target.value)}>{[...new Set(s.plots.map((p) => p.region))].map((r) => <option key={r}>{r}</option>)}</select></label>
          <label className="field"><span>Message</span><textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Fall armyworm spotted near Techiman. Scout maize whorls every 3 days." /></label>
          <button className="btn btn--primary" type="submit"><LuMegaphone aria-hidden="true" /> Send alert</button>
        </form>
      </Panel>
      <Panel title="Alerts sent"><ul className="list-rows">{s.alerts.slice().reverse().map((a) => <li key={a.id} className="list-rows__block"><strong>{a.region}</strong><p>{a.text}</p></li>)}</ul></Panel>
    </div>
  );
};

// ------------------------------------------------------------------ Buyer
const BuyerView = ({ s, update, notify }: Ctx) => {
  const [sel, setSel] = useState(s.plots[0].id);
  const base = s.plots.find((p) => p.id === sel) ?? s.plots[0];
  const [whatIf, setWhatIf] = useState<{ fertiliser: number; weedings: number } | null>(null);
  const p = whatIf ? { ...base, ...whatIf } : base;
  const f = plotForecast(p);
  const regions = [...new Set(s.plots.map((x) => x.region))];
  const regionTotal = (r: string) => s.plots.filter((x) => x.region === r).reduce((t, x) => t + plotForecast(x).tonnes, 0);
  const booked = (r: string) => s.bookings.filter((b) => b.region === r).reduce((t, b) => t + b.tonnes, 0);
  const [bk, setBk] = useState({ region: regions[0], tonnes: '5', price: '4200' });
  const book = (e: React.FormEvent) => {
    e.preventDefault();
    const t = Number(bk.tonnes), pr = Number(bk.price);
    const free = regionTotal(bk.region) - booked(bk.region);
    if (!(t > 0)) { notify('error', 'Enter tonnes to book'); return; }
    if (t > free) { notify('error', 'Not enough forecast volume', `Only ${free.toFixed(1)} t is unbooked in ${bk.region}.`); return; }
    if (!(pr >= 1000 && pr <= 20000)) { notify('error', 'Check the price', 'Enter a price between GHS 1,000 and 20,000 per tonne.'); return; }
    update((st) => ({ ...st, bookings: [...st.bookings, { id: uid('BK'), buyer: 'Kumasi Grain Traders', region: bk.region, crop: 'Maize', tonnes: t, price: pr }] }), { actor: 'Kumasi Grain Traders', action: `Pre-booked ${t} t maize in ${bk.region} at GHS ${pr}/t` });
    notify('success', 'Harvest pre-booked', `${t} t in ${bk.region}. Farmers will confirm.`);
  };
  return (
    <div className="demo-grid">
      <Panel title="Regional yield board" className="span-2" actions={<AiBadge kind="trained" />}>
        <div className="table-wrap"><table className="data-table">
          <thead><tr><th>Region</th><th>Plots</th><th>Forecast (t)</th><th>Pre-booked (t)</th><th>Available (t)</th></tr></thead>
          <tbody>{regions.map((r) => <tr key={r}><td>{r}</td><td>{s.plots.filter((x) => x.region === r).length}</td><td>{regionTotal(r).toFixed(1)}</td><td>{booked(r)}</td><td><b>{(regionTotal(r) - booked(r)).toFixed(1)}</b></td></tr>)}</tbody>
        </table></div>
      </Panel>
      <Panel title="Plot forecast explorer" actions={<AiBadge kind="trained" />}>
        <label className="field"><span>Plot</span><select value={sel} onChange={(e) => { setSel(e.target.value); setWhatIf(null); }}>{s.plots.map((x) => <option key={x.id} value={x.id}>{x.farmer} · {x.crop} · {x.acres} ac</option>)}</select></label>
        <div className="result__head" style={{ ['--tone' as string]: '#5bbf5a', marginTop: 12 }}><span>Expected harvest</span><strong>{f.tonnes.toFixed(1)} t</strong><span>80% range {f.low.toFixed(1)}–{f.high.toFixed(1)} t · {f.perAcre.toFixed(2)} t/acre</span></div>
        <div className="form-row">
          <label className="field"><span>What if fertiliser = {p.fertiliser} kg/acre</span><input type="range" min={0} max={120} step={10} value={p.fertiliser} onChange={(e) => setWhatIf({ fertiliser: Number(e.target.value), weedings: p.weedings })} /></label>
          <label className="field"><span>What if weedings = {p.weedings}</span><input type="range" min={1} max={3} value={p.weedings} onChange={(e) => setWhatIf({ fertiliser: p.fertiliser, weedings: Number(e.target.value) })} /></label>
        </div>
        <ul className="contrib">{f.parts.slice(0, 3).map((c) => <li key={c.feature}>{humanise(c.feature)} = {c.value} contributes {c.effect >= 0 ? '+' : ''}{c.effect.toFixed(2)} t/acre</li>)}</ul>
        <p className="model-card">{modelCard(YIELD_MODEL)}</p>
      </Panel>
      <Panel title="Pre-book a harvest">
        <form className="form-stack" onSubmit={book}>
          <label className="field"><span>Region</span><select value={bk.region} onChange={(e) => setBk({ ...bk, region: e.target.value })}>{regions.map((r) => <option key={r}>{r}</option>)}</select></label>
          <label className="field"><span>Tonnes</span><input inputMode="decimal" value={bk.tonnes} onChange={(e) => setBk({ ...bk, tonnes: e.target.value })} /></label>
          <label className="field"><span>Price (GHS per tonne)</span><input inputMode="numeric" value={bk.price} onChange={(e) => setBk({ ...bk, price: e.target.value })} /></label>
          <button className="btn btn--primary" type="submit"><LuShoppingCart aria-hidden="true" /> Pre-book</button>
        </form>
        <ul className="list-rows" style={{ marginTop: 12 }}>{s.bookings.map((b) => <li key={b.id}><strong>{b.tonnes} t · {b.region}</strong><span>{b.buyer} · GHS {b.price.toLocaleString()}/t</span></li>)}</ul>
      </Panel>
    </div>
  );
};
