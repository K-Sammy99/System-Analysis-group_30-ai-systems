import React, { useMemo, useState } from 'react';
import { LuSprout, LuBuilding2, LuTruck, LuCheck, LuCamera, LuThermometer } from 'react-icons/lu';
import { useDemoState, uid } from '../../core/demoStore';
import { useToast } from '../../core/toast';
import { AiBadge, AuditLog, DemoShell, HumanReview, Kpi, Panel } from '../../components/demo';
import { modelCard } from '../model';
import { CRATES, PRICE_MODEL, SPOIL_MODEL, crateSvg, gradeCrate, matchOrders, priceAdvice, routeOptions, type Grade, type Order } from './ai';
import { seedAgri, type AgriState } from './seed';

type Ctx = { s: AgriState; update: ReturnType<typeof useDemoState<AgriState>>['update']; notify: ReturnType<typeof useToast>['notify'] };
const ghs = (n: number) => `GH₵ ${Math.round(n).toLocaleString()}`;
const pct = (x: number) => `${Math.round(x * 100)}%`;
const svgUrl = (svg: string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
const RIPENESS = { A: 0.9, B: 0.7, C: 0.5 };
const GRADE_TONE = { A: '#3fbf7f', B: '#f2a03d', C: '#ef4f6b' };

export default function AgribusinessDemo({ presenter, slide, initialRole }: { presenter?: boolean; slide?: string; initialRole?: string }) {
  const { state: s, update, reset } = useDemoState<AgriState>('20', seedAgri);
  const { notify } = useToast();
  const [role, setRole] = useState(initialRole ?? 'farmer');
  const ctx: Ctx = { s, update, notify };
  return (
    <DemoShell systemNum="20" title="Agribusiness Supply Chain" presenter={presenter} slide={slide} role={role} setRole={setRole}
      onReset={() => { reset(); notify('info', 'Demo reset', 'Lots, orders and payments restored.'); }}
      roles={[
        { id: 'farmer', label: 'Smallholder farmer', icon: <LuSprout /> },
        { id: 'manager', label: 'Cooperative manager', icon: <LuBuilding2 /> },
        { id: 'buyer', label: 'Buyer / transporter', icon: <LuTruck /> },
      ]}>
      {role === 'farmer' && <FarmerView {...ctx} />}
      {role === 'manager' && <ManagerView {...ctx} />}
      {role === 'buyer' && <BuyerView {...ctx} />}
    </DemoShell>
  );
}

// ------------------------------------------------------------------ Farmer
const FarmerView = ({ s, update, notify }: Ctx) => {
  const [farmer, setFarmer] = useState('Kwame Boateng');
  const [crates, setCrates] = useState('20');
  const [crate, setCrate] = useState(CRATES[0].id);
  const [result, setResult] = useState<Grade | null>(null);
  const [busy, setBusy] = useState(false);
  const advice = priceAdvice(s.market);
  const register = async (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(crates);
    if (!(Number.isInteger(n) && n >= 5 && n <= 500)) { notify('error', 'Crates must be a whole number from 5 to 500'); return; }
    setBusy(true);
    try {
      const g = await gradeCrate(crateSvg(CRATES.find((c) => c.id === crate)!));
      setResult(g);
      update((x) => ({ ...x, lots: [...x.lots, { id: uid('LT'), farmer, crates: n, grade: g.grade, harvested: new Date().toISOString().slice(0, 10), left: n }] }), { actor: farmer, action: `Registered ${n} crates of tomato · graded ${g.grade} (ripe ${pct(g.ripe)}, blemish ${pct(g.blemish)})` });
      notify('success', `Lot registered · grade ${g.grade}`, 'Visible to the cooperative for matching.');
    } catch { notify('error', 'Photo could not be graded'); } finally { setBusy(false); }
  };
  const mine = s.lots.filter((l) => l.farmer === farmer);
  const paid = s.payments.filter((p) => p.farmer === farmer);
  return (
    <div className="demo-grid">
      <Panel title="Register a lot" actions={<AiBadge kind="rules" />}>
        <form className="form-stack" onSubmit={register}>
          <div className="form-row">
            <label className="field"><span>Farmer</span><select value={farmer} onChange={(e) => setFarmer(e.target.value)}>{['Kwame Boateng', 'Akua Sarpong', 'Yaw Adu', 'Abena Ofori'].map((f) => <option key={f}>{f}</option>)}</select></label>
            <label className="field"><span>Crates of tomato</span><input inputMode="numeric" value={crates} onChange={(e) => setCrates(e.target.value)} /></label>
          </div>
          <fieldset className="photo-pick"><legend><LuCamera aria-hidden="true" /> Crate photo</legend>
            {CRATES.map((c) => <label key={c.id} className={crate === c.id ? 'is-active' : ''}><input type="radio" name="crate" checked={crate === c.id} onChange={() => setCrate(c.id)} /><img src={svgUrl(crateSvg(c))} alt={`Crate: ${c.label}`} width={150} height={100} /><span>{c.label}</span></label>)}
          </fieldset>
          <button className="btn btn--primary" type="submit" disabled={busy}>{busy ? 'Grading…' : 'Grade & register lot'}</button>
        </form>
        {result && (
          <div className="result__head" style={{ ['--tone' as string]: GRADE_TONE[result.grade], marginTop: 10 }}>
            <span>Grade from photo</span><strong>{result.grade}</strong>
            <span>ripe {pct(result.ripe)} · turning {pct(result.turning)} · green {pct(result.green)} · blemish {pct(result.blemish)}</span>
          </div>
        )}
      </Panel>
      <Panel title="What is my crate worth?" actions={<AiBadge kind="trained" />}>
        <div className="quote-box">
          {(['A', 'B', 'C'] as const).map((g) => <div key={g}><span>Grade {g} farm-gate price{s.published ? ' (published)' : ' (forecast)'}</span><b>{ghs(s.published ? s.published[g] : advice.farmGate[g])}</b></div>)}
          <div className="quote-box__total"><span>Wholesale forecast next week</span><b>{ghs(advice.wholesale)}</b></div>
        </div>
        <p className="small muted">Farm-gate = wholesale − 8% cooperative fee − GH₵ 140 transport, then grade B 85%, C 55%.</p>
        <h4>My lots</h4>
        {mine.length === 0 ? <p className="muted small">None yet.</p> : <ul className="list-rows">{mine.map((l) => <li key={l.id}><strong>{l.id} · {l.crates} crates</strong><span className="status-tag" style={{ ['--tone' as string]: GRADE_TONE[l.grade] }}>Grade {l.grade}</span><span className="small">{l.left} unsold</span></li>)}</ul>}
        {paid.length > 0 && <p className="alert alert--ok"><LuCheck aria-hidden="true" /> Paid {ghs(paid.reduce((t, p) => t + p.amount, 0))} by mobile money (simulated).</p>}
      </Panel>
    </div>
  );
};

// ------------------------------------------------------------------ Manager
const ManagerView = ({ s, update, notify }: Ctx) => {
  const [m, setM] = useState(s.market);
  const advice = priceAdvice(m);
  const publish = () => {
    const p = { A: Math.round(advice.farmGate.A), B: Math.round(advice.farmGate.B), C: Math.round(advice.farmGate.C) };
    update((x) => ({ ...x, market: m, published: p }), { actor: 'Manager Comfort Asamoah', action: `Published farm-gate prices A ${ghs(p.A)}, B ${ghs(p.B)}, C ${ghs(p.C)} (wholesale forecast ${ghs(advice.wholesale)})` });
    notify('success', 'Prices published', 'Farmers can see them on their phones and by USSD.');
  };
  const proposals = useMemo(() => (s.published ? matchOrders(s.lots, s.orders.filter((o) => !s.allocs.some((a) => a.order === o.id)), s.published) : []), [s.lots, s.orders, s.allocs, s.published]);
  const approve = () => {
    update((x) => ({
      ...x,
      allocs: [...x.allocs, ...proposals.map((p) => ({ id: uid('AL'), ...p, status: 'Approved' as const }))],
      lots: x.lots.map((l) => ({ ...l, left: l.left - proposals.filter((p) => p.lot === l.id).reduce((t, p) => t + p.crates, 0) })),
    }), { actor: 'Manager Comfort Asamoah', action: `Approved ${proposals.length} matches (${proposals.reduce((t, p) => t + p.crates, 0)} crates)` });
    notify('success', `${proposals.length} matches approved`, 'Buyers and farmers notified (simulated).');
  };
  const lotOf = (id: string) => s.lots.find((l) => l.id === id)!;
  return (
    <div className="demo-grid">
      <div className="kpi-row">
        <Kpi label="Lots registered" value={s.lots.length} note={`${s.lots.reduce((t, l) => t + l.crates, 0)} crates`} />
        <Kpi label="Open orders" value={s.orders.filter((o) => !s.allocs.some((a) => a.order === o.id)).length} />
        <Kpi label="Crates matched" value={s.allocs.reduce((t, a) => t + a.crates, 0)} />
        <Kpi label="Paid to farmers" value={ghs(s.payments.reduce((t, p) => t + p.amount, 0))} tone="#3fbf7f" />
      </div>
      <Panel title="Price forecast" actions={<AiBadge kind="trained" />}>
        <div className="form-grid">
          <label className="field"><span>Wholesale last week (GH₵/crate)</span><input inputMode="numeric" value={m.lastWeek} onChange={(e) => setM({ ...m, lastWeek: Number(e.target.value) || 0 })} /></label>
          <label className="field"><span>Rain last month (mm)</span><input inputMode="numeric" value={m.rainMm} onChange={(e) => setM({ ...m, rainMm: Number(e.target.value) || 0 })} /></label>
          <label className="check"><input type="checkbox" checked={m.lean} onChange={(e) => setM({ ...m, lean: e.target.checked })} /> Lean season</label>
          <label className="check"><input type="checkbox" checked={m.imports} onChange={(e) => setM({ ...m, imports: e.target.checked })} /> Imports arriving</label>
          <label className="check"><input type="checkbox" checked={m.festive} onChange={(e) => setM({ ...m, festive: e.target.checked })} /> Festive period</label>
        </div>
        <div className="quote-box" style={{ marginTop: 10 }}>
          <div><span>Wholesale next week</span><b>{ghs(advice.wholesale)} ({ghs(advice.low)}–{ghs(advice.high)})</b></div>
          {(['A', 'B', 'C'] as const).map((g) => <div key={g}><span>Fair farm-gate, grade {g}</span><b>{ghs(advice.farmGate[g])}</b></div>)}
        </div>
        <p className="model-card">{modelCard(PRICE_MODEL)}</p>
        <button className="btn btn--primary" onClick={publish}>Publish farm-gate prices</button>
        <HumanReview>The manager sets the published price; the forecast is advice.</HumanReview>
      </Panel>
      <Panel title="Proposed matches" actions={<AiBadge kind="rules" />}>
        {!s.published ? <p className="muted">Publish this week’s prices first.</p> : proposals.length === 0 ? <p className="muted">No new matches.</p> : (
          <>
            <ul className="list-rows">{proposals.map((p, i) => { const l = lotOf(p.lot); const o = s.orders.find((x) => x.id === p.order)!; return (
              <li key={i} className="list-rows__block"><strong>{o.buyer} ← {l.farmer}</strong><span className="small">{p.crates} crates grade {l.grade} at {ghs(p.price)} · order needs grade {o.minGrade}+ ≤ {ghs(o.maxPrice)} delivered</span></li>
            ); })}</ul>
            <button className="btn btn--primary" style={{ marginTop: 8 }} onClick={approve}><LuCheck aria-hidden="true" /> Approve {proposals.length} matches</button>
          </>
        )}
        <h4>Lots</h4>
        <ul className="list-rows">{s.lots.map((l) => <li key={l.id}><strong>{l.farmer}</strong><span className="status-tag" style={{ ['--tone' as string]: GRADE_TONE[l.grade] }}>{l.grade}</span><span className="small">{l.left}/{l.crates} crates left</span></li>)}</ul>
      </Panel>
      <Panel title="Activity log" className="span-2"><AuditLog entries={s.audit} /></Panel>
    </div>
  );
};

// ------------------------------------------------------------------ Buyer / transporter
const BuyerView = ({ s, update, notify }: Ctx) => {
  const [o, setO] = useState({ buyer: 'Kumasi Market Queens Assoc. (fictional)', minGrade: 'B' as Order['minGrade'], crates: '30', maxPrice: '1000', destination: 'Kumasi' });
  const post = (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(o.crates), mp = Number(o.maxPrice);
    if (!(n >= 10 && n <= 1000) || !(mp >= 200 && mp <= 5000) || o.buyer.trim().length < 3) { notify('error', 'Check the order', '10–1,000 crates; maximum delivered price GH₵ 200–5,000.'); return; }
    update((x) => ({ ...x, orders: [...x.orders, { id: uid('OR'), buyer: o.buyer.trim(), minGrade: o.minGrade, crates: n, maxPrice: mp, destination: o.destination }] }), { actor: o.buyer.trim(), action: `Posted order: ${n} crates grade ${o.minGrade}+ ≤ ${ghs(mp)} to ${o.destination}` });
    notify('success', 'Order posted', 'The cooperative will match it with graded lots.');
  };
  const byOrder = s.orders.map((ord) => ({ ord, allocs: s.allocs.filter((a) => a.order === ord.id) })).filter((x) => x.allocs.length);
  const [spoiled, setSpoiled] = useState<Record<string, string>>({});
  const dispatch = (orderId: string, routeId: string, name: string) => {
    update((x) => ({ ...x, allocs: x.allocs.map((a) => (a.order === orderId ? { ...a, status: 'Shipped', route: name } : a)) }), { actor: 'Transporter Ofori Haulage', action: `Dispatched ${orderId} by ${name}` });
    notify('success', 'Load dispatched', name);
  };
  const deliver = (orderId: string) => {
    const sp = Number(spoiled[orderId] ?? '0');
    if (!(sp >= 0 && sp <= 100)) { notify('error', 'Spoiled share must be 0–100%'); return; }
    const al = s.allocs.filter((a) => a.order === orderId);
    const pays = al.map((a) => ({ farmer: s.lots.find((l) => l.id === a.lot)!.farmer, amount: a.price * a.crates, at: new Date().toISOString() }));
    update((x) => ({ ...x, allocs: x.allocs.map((a) => (a.order === orderId ? { ...a, status: 'Delivered & paid', spoiledPct: sp } : a)), payments: [...x.payments, ...pays] }),
      { actor: 'Buyer (delivery confirmed)', action: `${orderId} delivered, ${sp}% spoiled; paid ${pays.map((p) => `${p.farmer} ${ghs(p.amount)}`).join(', ')} by MoMo (simulated)` });
    notify('success', 'Delivery confirmed', `Farmers paid ${ghs(pays.reduce((t, p) => t + p.amount, 0))} (simulated mobile money).`);
  };
  return (
    <div className="demo-grid">
      <Panel title="Post an order">
        <form className="form-grid" onSubmit={post}>
          <label className="field" style={{ gridColumn: '1 / -1' }}><span>Buyer</span><input value={o.buyer} onChange={(e) => setO({ ...o, buyer: e.target.value })} /></label>
          <label className="field"><span>Minimum grade</span><select value={o.minGrade} onChange={(e) => setO({ ...o, minGrade: e.target.value as Order['minGrade'] })}><option>A</option><option>B</option><option>C</option></select></label>
          <label className="field"><span>Crates</span><input inputMode="numeric" value={o.crates} onChange={(e) => setO({ ...o, crates: e.target.value })} /></label>
          <label className="field"><span>Max delivered price (GH₵/crate)</span><input inputMode="numeric" value={o.maxPrice} onChange={(e) => setO({ ...o, maxPrice: e.target.value })} /></label>
          <label className="field"><span>Destination</span><select value={o.destination} onChange={(e) => setO({ ...o, destination: e.target.value })}><option>Accra</option><option>Kumasi</option><option>Tamale</option></select></label>
          <button className="btn btn--primary" type="submit">Post order</button>
        </form>
      </Panel>
      <Panel title="Orders" >
        <ul className="list-rows">{s.orders.map((x) => <li key={x.id}><strong>{x.buyer}</strong><span className="small">{x.crates} crates · grade {x.minGrade}+ · ≤ {ghs(x.maxPrice)} · {x.destination}</span><span className="status-tag" style={{ ['--tone' as string]: s.allocs.some((a) => a.order === x.id) ? '#3fbf7f' : '#8a9bb0' }}>{s.allocs.some((a) => a.order === x.id) ? 'Matched' : 'Open'}</span></li>)}</ul>
      </Panel>
      {byOrder.length === 0 ? <Panel title="Matched loads" className="span-2"><p className="muted">No approved matches yet. The cooperative manager approves matches after publishing prices.</p></Panel> : byOrder.map(({ ord, allocs }) => {
        const crates = allocs.reduce((t, a) => t + a.crates, 0);
        const ripeness = allocs.reduce((t, a) => t + RIPENESS[s.lots.find((l) => l.id === a.lot)!.grade] * a.crates, 0) / crates;
        const value = priceAdvice(s.market).wholesale;
        const opts = routeOptions(crates, value, ripeness);
        const status = allocs[0].status;
        return (
          <Panel key={ord.id} title={`${ord.id} · ${ord.buyer} · ${crates} crates to ${ord.destination}`} className="span-2" actions={<AiBadge kind="trained" />}>
            <div className="table-wrap"><table className="data-table data-table--compact">
              <thead><tr><th>Option</th><th>Hours</th><th>Load temp</th><th>Spoilage risk</th><th>Freight</th><th>Expected loss</th><th>Expected total</th><th /></tr></thead>
              <tbody>{opts.map((r, i) => (
                <tr key={r.id} className={i === 0 ? 'is-active' : undefined}><td>{r.name}{i === 0 ? ' ★' : ''}</td><td>{r.hours}</td><td><LuThermometer aria-hidden="true" /> {r.temp} °C</td><td>{pct(r.p)}</td><td>{ghs(r.freight)}</td><td>{ghs(r.expectedLoss)}</td><td><b>{ghs(r.total)}</b></td>
                  <td>{status === 'Approved' && <button className="btn btn--sm btn--ghost" onClick={() => dispatch(ord.id, r.id, r.name)}>Dispatch</button>}</td></tr>
              ))}</tbody>
            </table></div>
            <p className="model-card">{modelCard(SPOIL_MODEL)} · ★ lowest freight + expected loss (30% of value if spoilage occurs).</p>
            {status === 'Shipped' && <form className="form-row" onSubmit={(e) => { e.preventDefault(); deliver(ord.id); }}><label className="field"><span>Delivered by {allocs[0].route}: share spoiled (%)</span><input inputMode="numeric" value={spoiled[ord.id] ?? '2'} onChange={(e) => setSpoiled({ ...spoiled, [ord.id]: e.target.value })} /></label><button className="btn btn--primary" type="submit">Confirm delivery & pay farmers</button></form>}
            {status === 'Delivered & paid' && <p className="alert alert--ok"><LuCheck aria-hidden="true" /> Delivered ({allocs[0].spoiledPct}% spoiled) · farmers paid.</p>}
          </Panel>
        );
      })}
    </div>
  );
};
