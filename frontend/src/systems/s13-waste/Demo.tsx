import React, { useEffect, useMemo, useState } from 'react';
import { LuUser, LuTruck, LuFactory, LuMessageCircle, LuMapPin, LuCheck, LuRoute, LuScanLine, LuTriangleAlert } from 'react-icons/lu';
import { useDemoState, uid } from '../../core/demoStore';
import { useToast } from '../../core/toast';
import { AiBadge, AuditLog, DemoShell, HumanReview, Kpi, Panel } from '../../components/demo';
import { BarChart } from '../../components/charts';
import { modelCard } from '../model';
import { FILL_MODEL, MATERIALS, askGuide, classify, clusterReports, features, fitCentroids, itemSvg, needsCollection, pathLength, planRoute, type Centroids, type Item, type Material, type Report } from './ai';
import { AREAS, seedWaste, type WasteState } from './seed';

type Ctx = { s: WasteState; update: ReturnType<typeof useDemoState<WasteState>>['update']; notify: ReturnType<typeof useToast>['notify'] };
const svgUrl = (svg: string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
const fillTone = (f: number) => (f >= 90 ? '#ef4f6b' : f >= 70 ? '#f2a03d' : '#3fbf7f');
const MAT_TONE: Record<Material, string> = { 'PET plastic': '#4d8df7', Aluminium: '#9ea7ad', Cardboard: '#b9895a', Glass: '#2e9e66', Organic: '#d9b23a' };

export default function WasteDemo({ presenter, slide, initialRole }: { presenter?: boolean; slide?: string; initialRole?: string }) {
  const { state: s, update, reset } = useDemoState<WasteState>('13', seedWaste);
  const { notify } = useToast();
  const [role, setRole] = useState(initialRole ?? 'citizen');
  const ctx: Ctx = { s, update, notify };
  return (
    <DemoShell systemNum="13" title="Smart Waste" presenter={presenter} slide={slide} role={role} setRole={setRole}
      onReset={() => { reset(); notify('info', 'Demo reset', 'Bins, routes, sorting and reports restored.'); }}
      roles={[
        { id: 'citizen', label: 'Citizen', icon: <LuUser /> },
        { id: 'driver', label: 'Truck driver', icon: <LuTruck /> },
        { id: 'admin', label: 'Plant operator / admin', icon: <LuFactory /> },
      ]}>
      {role === 'citizen' && <CitizenView {...ctx} />}
      {role === 'driver' && <DriverView {...ctx} />}
      {role === 'admin' && <AdminView {...ctx} />}
    </DemoShell>
  );
}

// ------------------------------------------------------------------ Map
const ZoneMap = ({ s, path, hotspots }: { s: WasteState; path?: { id: string; x: number; y: number }[]; hotspots?: ReturnType<typeof clusterReports> }) => (
  <svg viewBox="0 0 100 70" className="zone-map" role="img" aria-label="Collection zone map">
    <rect width="100" height="70" rx="3" className="zone-map__bg" />
    {path && <polyline points={path.map((p) => `${p.x * 10},${70 - p.y * 10}`).join(' ')} className="zone-map__route" />}
    {s.bins.map((b) => (
      <g key={b.id}><circle cx={b.x * 10} cy={70 - b.y * 10} r="2.2" fill={fillTone(b.fill)} /><text x={b.x * 10 + 2.8} y={70 - b.y * 10 + 1} className="zone-map__label">{b.id}</text></g>
    ))}
    {hotspots?.map((h) => <circle key={h.no} cx={h.x * 10} cy={70 - h.y * 10} r={3 + h.reports.length * 1.5} className="zone-map__hot" />)}
    <rect x={s.depot.x * 10 - 2} y={70 - s.depot.y * 10 - 2} width="4" height="4" className="zone-map__depot" /><text x={s.depot.x * 10 + 3} y={70 - s.depot.y * 10 + 1} className="zone-map__label">Depot</text>
    <rect x={s.station.x * 10 - 2} y={70 - s.station.y * 10 - 2} width="4" height="4" className="zone-map__depot" /><text x={s.station.x * 10 - 3} y={70 - s.station.y * 10 - 3.5} textAnchor="end" className="zone-map__label">Transfer</text>
  </svg>
);

// ------------------------------------------------------------------ Citizen
const QUESTIONS = ['Where do pure water sachets go?', 'Can I recycle a Milo tin?', 'What do I do with an old phone battery?', 'Greasy pizza box?'];
const CitizenView = ({ s, update, notify }: Ctx) => {
  const [q, setQ] = useState(QUESTIONS[0]);
  const [asked, setAsked] = useState<string | null>(null);
  const ans = asked ? askGuide(asked) : null;
  const ask = (e?: React.FormEvent, text = q) => {
    e?.preventDefault();
    if (text.trim().length < 3) { notify('error', 'Type an item or question'); return; }
    setQ(text); setAsked(text);
    if (!askGuide(text)) update((x) => ({ ...x, questions: [...x.questions, { q: text, answered: false }] }), { actor: 'Citizen', action: `Unanswered guide question logged: “${text}”` });
  };
  const [area, setArea] = useState(AREAS[1].name);
  const [size, setSize] = useState<Report['size']>('Large');
  const [drain, setDrain] = useState(true);
  const [desc, setDesc] = useState('Sacks of household rubbish dumped into the drain beside the road');
  const [photo, setPhoto] = useState<string | null>(null);
  const report = (e: React.FormEvent) => {
    e.preventDefault();
    if (desc.trim().length < 10) { notify('error', 'Describe what you saw', 'At least 10 characters.'); return; }
    const a = AREAS.find((x) => x.name === area)!;
    const n = s.reports.length;
    const r: Report = { id: uid('DR'), x: +(a.x + ((n % 3) - 1) * 0.06).toFixed(2), y: +(a.y + ((n % 2) - 0.5) * 0.08).toFixed(2), size, nearDrain: drain, area, status: 'Open', at: new Date().toISOString() };
    update((x) => ({ ...x, reports: [...x.reports, r] }), { actor: 'Citizen (anonymous to public)', action: `Reported ${size.toLowerCase()} dumping at ${area}${drain ? ' near a drain' : ''}${photo ? ' with photo' : ''}` });
    notify('success', 'Report sent', 'You can follow its status below.');
    setPhoto(null);
  };
  const mine = s.reports.filter((r) => r.id !== 'DR-0').slice().reverse();
  return (
    <div className="demo-grid">
      <Panel title="Recycling guide" actions={<AiBadge kind="rules" />}>
        <form className="chat__form" onSubmit={ask}><input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Ask the recycling guide" /><button className="btn btn--primary btn--sm" type="submit"><LuMessageCircle aria-hidden="true" /> Ask</button></form>
        <div className="chip-row" style={{ marginTop: 10 }}>{QUESTIONS.map((x) => <button key={x} className="chip" onClick={() => ask(undefined, x)}>{x}</button>)}</div>
        {asked && (ans ? (
          <div className="guide-answer"><strong>{ans.item}</strong><span className="status-tag" style={{ ['--tone' as string]: /Never/.test(ans.bin) ? '#ef4f6b' : '#3fbf7f' }}>{ans.bin}</span><p>{ans.tip}</p><p className="small muted">Drop-off: {ans.dropoff}</p></div>
        ) : <p className="alert alert--warn"><LuTriangleAlert aria-hidden="true" /> Not in the guide yet. Your question has been sent to staff to add.</p>)}
      </Panel>
      <Panel title="Report illegal dumping">
        <form className="form-stack" onSubmit={report}>
          <div className="form-row">
            <label className="field"><span>Location</span><select value={area} onChange={(e) => setArea(e.target.value)}>{AREAS.map((a) => <option key={a.name}>{a.name}</option>)}</select></label>
            <label className="field"><span>Size</span><select value={size} onChange={(e) => setSize(e.target.value as Report['size'])}><option>Small</option><option>Medium</option><option>Large</option></select></label>
          </div>
          <label className="check"><input type="checkbox" checked={drain} onChange={(e) => setDrain(e.target.checked)} /> In or next to a drain</label>
          <label className="field"><span>What did you see?</span><input value={desc} onChange={(e) => setDesc(e.target.value)} /></label>
          <label className="btn btn--ghost btn--sm"><LuMapPin aria-hidden="true" /> {photo ? `Photo: ${photo}` : 'Add photo (optional)'}<input type="file" accept="image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f && !f.type.startsWith('image/')) { notify('error', 'Choose an image file'); return; } setPhoto(f?.name ?? null); }} /></label>
          <button className="btn btn--primary" type="submit">Send report</button>
        </form>
        <ul className="list-rows" style={{ marginTop: 10 }}>{mine.map((r) => <li key={r.id}><strong>{r.area}</strong><span>{r.size}</span><span className="status-tag" style={{ ['--tone' as string]: r.status === 'Cleared' ? '#3fbf7f' : '#f2a03d' }}>{r.status}</span></li>)}</ul>
      </Panel>
    </div>
  );
};

// ------------------------------------------------------------------ Driver
const DriverView = ({ s, update, notify }: Ctx) => {
  const need = s.bins.map((b) => ({ b, n: needsCollection(b, s.day) })).filter((x) => x.n.need);
  const plan = useMemo(() => planRoute(need.map((x) => x.b), s.depot, s.station), [s.bins, s.day]); // eslint-disable-line react-hooks/exhaustive-deps
  const fixedKm = pathLength([s.depot, ...s.bins, s.station]);
  const route = s.route;
  const start = () => {
    const stops = plan.path.slice(1, -1).map((p) => p.id);
    update((x) => ({ ...x, route: { stops, done: [], approved: true } }), { actor: 'Driver Kwesi (GR 2214-24)', action: `Started optimised route: ${stops.length} bins, ${plan.km.toFixed(1)} km (fixed route ${fixedKm.toFixed(1)} km)` });
    notify('success', 'Route started', `${stops.length} stops · ${plan.km.toFixed(1)} km`);
  };
  const collect = (id: string) => {
    update((x) => ({ ...x, bins: x.bins.map((b) => (b.id === id ? { ...b, fill: 0 } : b)), route: x.route ? { ...x.route, done: [...x.route.done, id] } : x.route }), { actor: 'Driver Kwesi', action: `Collected ${id}` });
    if (route && route.done.length + 1 === route.stops.length) notify('success', 'Route complete', 'Head to the transfer station.');
  };
  const pathPts = route ? [s.depot, ...route.stops.map((id) => s.bins.find((b) => b.id === id)!), s.station] : plan.path;
  return (
    <div className="demo-grid">
      <div className="kpi-row">
        <Kpi label="Bins to collect" value={`${need.length} of ${s.bins.length}`} />
        <Kpi label="Optimised route" value={`${plan.km.toFixed(1)} km`} tone="#3fbf7f" />
        <Kpi label="Fixed route" value={`${fixedKm.toFixed(1)} km`} note="all bins in number order" />
        <Kpi label="Diesel saved (est.)" value={`${((fixedKm - plan.km) * 0.35).toFixed(1)} L`} note="0.35 L/km" />
      </div>
      <Panel title="Today’s route" className="span-2" actions={<AiBadge kind="trained" />}>
        <div className="two-col">
          <ZoneMap s={s} path={pathPts} />
          <div>
            {!route ? (
              <>
                <ol className="seq seq--single">{plan.path.slice(1, -1).map((p) => { const x = need.find((n) => n.b.id === p.id)!; return <li key={p.id}><b>{p.id}</b> {x.b.area} · {x.n.reason}</li>; })}</ol>
                <button className="btn btn--primary" style={{ marginTop: 10 }} onClick={start}><LuRoute aria-hidden="true" /> Start route</button>
              </>
            ) : (
              <ol className="seq seq--single">{route.stops.map((id) => { const b = s.bins.find((x) => x.id === id)!; const done = route.done.includes(id); return (
                <li key={id} className={done ? 'is-done' : undefined}><b>{id}</b> {b.area} · {done ? 'collected' : `${Math.round(b.fill)}%`}
                  {!done && <button className="btn btn--sm btn--ghost" onClick={() => collect(id)} aria-label={`Confirm ${id} collected`}><LuCheck aria-hidden="true" /> Collected</button>}</li>
              ); })}</ol>
            )}
            <p className="model-card">{modelCard(FILL_MODEL)} · today: {s.day.market ? 'market day' : 'normal day'}{s.day.festive ? ', festive period' : ''}</p>
          </div>
        </div>
      </Panel>
    </div>
  );
};

// ------------------------------------------------------------------ Admin / plant
const KINDS: Material[] = ['PET plastic', 'Aluminium', 'Cardboard', 'Glass', 'Organic'];
const itemFor = (n: number): Item => ({ id: `IT-${200 + n}`, kind: n % 7 === 4 ? 'Glass' : KINDS[(n * 3) % 5], seed: n, variant: n % 7 === 4 ? 'amber' : n % 9 === 5 ? 'dirty' : undefined });

const AdminView = ({ s, update, notify }: Ctx) => {
  const [C, setC] = useState<Centroids | null>(null);
  useEffect(() => { fitCentroids().then(setC).catch(() => notify('error', 'Sorter could not start')); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [pending, setPending] = useState<{ item: Item; r: ReturnType<typeof classify> } | null>(null);
  const [last, setLast] = useState<{ item: Item; r: ReturnType<typeof classify> } | null>(null);
  const next = async () => {
    if (!C) return;
    const item = itemFor(s.nextItem);
    const r = classify(await features(itemSvg(item)), C);
    setLast({ item, r });
    if (r.confidence >= 0.7) {
      update((x) => ({ ...x, nextItem: x.nextItem + 1, sorts: [...x.sorts, { id: item.id, ai: r.material, confidence: r.confidence, final: r.material, manual: false }] }));
    } else { setPending({ item, r }); update((x) => ({ ...x, nextItem: x.nextItem + 1 })); }
  };
  const manual = (m: Material) => {
    if (!pending) return;
    update((x) => ({ ...x, sorts: [...x.sorts, { id: pending.item.id, ai: pending.r.material, confidence: pending.r.confidence, final: m, manual: true }] }), { actor: 'Picker Yaa', action: `Manual sort ${pending.item.id}: ${m} (AI said ${pending.r.material} ${Math.round(pending.r.confidence * 100)}%)` });
    notify('success', 'Manual sort saved', `${pending.item.id} → ${m}`);
    setPending(null);
  };
  const tally = MATERIALS.map((m) => ({ label: m.split(' ')[0], value: s.sorts.filter((x) => x.final === m).length, color: MAT_TONE[m] }));
  const hot = clusterReports(s.reports);
  const clear = (no: number) => {
    const h = hot.find((x) => x.no === no)!;
    update((x) => ({ ...x, reports: x.reports.map((r) => (h.reports.some((y) => y.id === r.id) ? { ...r, status: 'Cleared' } : r)) }), { actor: 'Admin Akosua', action: `Clean-up dispatched to ${h.area} (${h.reports.length} reports): ${h.action}` });
    notify('success', 'Clean-up dispatched', h.area);
  };
  const bins = s.bins.map((b) => ({ b, n: needsCollection(b, s.day) })).sort((a, b) => b.n.tomorrow - a.n.tomorrow);
  return (
    <div className="demo-grid">
      <Panel title="Sorting line" className="span-2" actions={<AiBadge kind="rules" />}>
        <div className="sorter">
          <div className="sorter__frame">{last ? <img src={svgUrl(itemSvg(last.item))} alt={`Conveyor item ${last.item.id}`} width={120} height={120} /> : <span className="muted small">Camera idle</span>}</div>
          <div>
            <button className="btn btn--primary" onClick={next} disabled={!C || !!pending}><LuScanLine aria-hidden="true" /> {C ? 'Sort next item' : 'Calibrating…'}</button>
            {last && (
              <div style={{ marginTop: 8 }}>
                <p><b>{last.item.id}</b>: {last.r.material} · {Math.round(last.r.confidence * 100)}% {last.r.confidence >= 0.7 ? '→ air jet' : '→ diverted to picker'}</p>
                <ul className="corr">{last.r.ranking.slice(0, 3).map((x) => <li key={x.m}><span>{x.m}</span><span className="corr__bar"><i style={{ width: `${x.p * 100}%`, background: MAT_TONE[x.m] }} /></span><b>{Math.round(x.p * 100)}%</b></li>)}</ul>
              </div>
            )}
            {pending && (
              <div className="alert alert--warn" style={{ marginTop: 8, flexDirection: 'column' }}>
                <span>Uncertain ({Math.round(pending.r.confidence * 100)}%). Picker decides:</span>
                <div className="btn-row">{MATERIALS.map((m) => <button key={m} className="btn btn--sm btn--ghost" onClick={() => manual(m)}>{m}</button>)}</div>
              </div>
            )}
          </div>
          <BarChart label="Items sorted by material" height={160} data={tally} />
        </div>
        <HumanReview>Items under 70% confidence never go to a bale automatically; a picker decides and the label is kept for retraining.</HumanReview>
      </Panel>
      <Panel title="Bin forecast (next round)" actions={<AiBadge kind="trained" />}>
        <div className="table-wrap"><table className="data-table data-table--compact">
          <thead><tr><th>Bin</th><th>Now</th><th>+ per day</th><th>Tomorrow</th></tr></thead>
          <tbody>{bins.slice(0, 8).map(({ b, n }) => <tr key={b.id}><td>{b.id} <small>{b.area}</small></td><td>{Math.round(b.fill)}%</td><td>{n.gain.toFixed(0)}%</td><td><span className="status-tag" style={{ ['--tone' as string]: fillTone(n.tomorrow) }}>{Math.min(150, Math.round(n.tomorrow))}%</span></td></tr>)}</tbody>
        </table></div>
      </Panel>
      <Panel title={`Dumping hotspots (${hot.length})`} actions={<AiBadge kind="rules" />}>
        {hot.length === 0 ? <p className="muted">No open reports.</p> : (
          <ul className="list-rows">{hot.map((h) => (
            <li key={h.no} className="list-rows__block"><strong>{h.area} · {h.reports.length} report(s){h.drain ? ' · near drain' : ''}{h.repeat ? ` · repeat site (${h.repeat} earlier)` : ''}</strong>
              <span className="small">{h.action}</span><button className="btn btn--sm btn--primary" onClick={() => clear(h.no)}>Dispatch clean-up</button></li>
          ))}</ul>
        )}
        <ZoneMap s={s} hotspots={hot} />
      </Panel>
      <Panel title="Activity log" className="span-2"><AuditLog entries={s.audit} /></Panel>
    </div>
  );
};
