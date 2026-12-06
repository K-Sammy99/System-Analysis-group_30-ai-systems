import React, { useEffect, useMemo, useState } from 'react';
import { LuUtensils, LuChefHat, LuClipboardList, LuPlus, LuMinus, LuFlame, LuCheck, LuTrash2, LuSmartphone } from 'react-icons/lu';
import { useDemoState, uid } from '../../core/demoStore';
import { useToast } from '../../core/toast';
import { AiBadge, AuditLog, DemoShell, HumanReview, Kpi, Panel } from '../../components/demo';
import { BarChart } from '../../components/charts';
import { modelCard, humanise } from '../model';
import { ACTIONS, COVERS_MODEL, forecastCovers, prepPlan, recommend, sequence, wasteAnalysis, type Waste } from './ai';
import { RECIPES, makeHistory, seedRestaurant, type RestState } from './seed';

type Ctx = { s: RestState; update: ReturnType<typeof useDemoState<RestState>>['update']; notify: ReturnType<typeof useToast>['notify'] };
const HISTORY = makeHistory();
const g = (x: number) => `GHS ${Math.round(x).toLocaleString()}`;
const hm = (t: number) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export default function RestaurantDemo({ presenter, slide, initialRole }: { presenter?: boolean; slide?: string; initialRole?: string }) {
  const { state: s, update, reset } = useDemoState<RestState>('06', seedRestaurant);
  const { notify } = useToast();
  const [role, setRole] = useState(initialRole ?? 'diner');
  const ctx: Ctx = { s, update, notify };
  return (
    <DemoShell systemNum="06" title="Smart Restaurant" presenter={presenter} slide={slide} role={role} setRole={setRole}
      onReset={() => { reset(); notify('info', 'Demo reset', 'Menu, tickets, stock and waste logs restored.'); }}
      roles={[
        { id: 'diner', label: 'Diner (QR menu)', icon: <LuUtensils /> },
        { id: 'kitchen', label: 'Kitchen display', icon: <LuChefHat /> },
        { id: 'manager', label: 'Manager', icon: <LuClipboardList /> },
      ]}>
      {role === 'diner' && <DinerView {...ctx} />}
      {role === 'kitchen' && <KitchenView {...ctx} />}
      {role === 'manager' && <ManagerView {...ctx} />}
    </DemoShell>
  );
}

// ------------------------------------------------------------------ Diner
const DinerView = ({ s, update, notify }: Ctx) => {
  const [table, setTable] = useState('T4');
  const [basket, setBasket] = useState<Record<string, number>>({});
  const [paying, setPaying] = useState<string | null>(null);
  const [momo, setMomo] = useState('');
  const items = Object.keys(basket).filter((k) => basket[k] > 0);
  const total = items.reduce((t, k) => t + basket[k] * s.menu.find((m) => m.id === k)!.price, 0);
  const recs = recommend(items, HISTORY, s.menu);
  const add = (id: string, d: number) => setBasket((b) => ({ ...b, [id]: Math.max(0, (b[id] ?? 0) + d) }));
  const place = () => {
    if (!items.length) { notify('error', 'Your basket is empty'); return; }
    const now = Date.now();
    const order = { id: uid('OR'), table, items: items.flatMap((k) => Array(basket[k]).fill(k)), total, status: 'Open' as const, at: now };
    const tickets = order.items.filter((k) => s.menu.find((m) => m.id === k)!.category !== 'Drinks').map((k) => ({ id: uid('K'), table, item: k, cook: s.menu.find((m) => m.id === k)!.cook, orderedAt: now, status: 'Queued' as const }));
    update((x) => ({ ...x, orders: [...x.orders, order], tickets: [...x.tickets, ...tickets] }), { actor: `Table ${table}`, action: `Ordered ${order.items.length} items (${g(total)}); ${tickets.length} sent to kitchen` });
    notify('success', 'Order sent to the kitchen', `${tickets.length} dishes, timed to arrive together.`);
    setBasket({}); setPaying(order.id);
  };
  const pay = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^0(2[034]|5[0345]|59|27|57|26|56)\d{7}$/.test(momo.replace(/\s/g, ''))) { notify('error', 'Enter a valid Ghana mobile-money number', 'e.g. 024 123 4567'); return; }
    update((x) => ({ ...x, orders: x.orders.map((o) => (o.id === paying ? { ...o, status: 'Paid' } : o)) }), { actor: `Table ${table}`, action: `Paid ${paying} by mobile money (simulated gateway)` });
    notify('success', 'Payment approved', 'Receipt sent by SMS (simulated).'); setPaying(null); setMomo('');
  };
  const cats = [...new Set(s.menu.filter((m) => m.active).map((m) => m.category))];
  return (
    <div className="demo-grid">
      <Panel title="Menu" actions={<label className="field field--inline"><span>Table</span><select value={table} onChange={(e) => setTable(e.target.value)}>{['T1', 'T2', 'T3', 'T4', 'T5', 'T6'].map((t) => <option key={t}>{t}</option>)}</select></label>}>
        {cats.map((c) => (
          <div key={c}>
            <h4>{c}</h4>
            <ul className="menu-list">{s.menu.filter((m) => m.active && m.category === c).map((m) => (
              <li key={m.id}>
                <div><strong>{m.name}</strong><span className="muted small">{g(m.price)}{m.category !== 'Drinks' && ` · ${m.cook} min`}{m.allergens && ` · contains ${m.allergens}`}</span></div>
                <div className="qty">
                  <button className="icon-btn icon-btn--sm" onClick={() => add(m.id, -1)} aria-label={`Remove ${m.name}`} disabled={!basket[m.id]}><LuMinus /></button>
                  <span aria-live="polite">{basket[m.id] ?? 0}</span>
                  <button className="icon-btn icon-btn--sm" onClick={() => add(m.id, 1)} aria-label={`Add ${m.name}`}><LuPlus /></button>
                </div>
              </li>
            ))}</ul>
          </div>
        ))}
      </Panel>
      <Panel title={`Basket · table ${table}`} actions={<AiBadge kind="rules" />}>
        {items.length === 0 ? <p className="muted">Add a dish to see suggestions.</p> : (
          <ul className="list-rows">{items.map((k) => <li key={k}><strong>{basket[k]} × {s.menu.find((m) => m.id === k)!.name}</strong><span>{g(basket[k] * s.menu.find((m) => m.id === k)!.price)}</span></li>)}</ul>
        )}
        {recs.length > 0 && (
          <div className="recs">
            <h4>Often ordered together</h4>
            {recs.map((r) => (
              <button key={r.item.id} className="rec" onClick={() => add(r.item.id, 1)}>
                <LuPlus aria-hidden="true" /> <span><b>{r.item.name}</b> · {g(r.item.price)}<small>{Math.round(r.conf * 100)}% of orders with {s.menu.find((m) => m.id === r.from)?.name.split(' ')[0]} include it · lift {r.lift.toFixed(1)}</small></span>
              </button>
            ))}
            <p className="model-card">Association rules mined from {HISTORY.length} past orders.</p>
          </div>
        )}
        <div className="risk__row" style={{ marginTop: 12 }}><span>Total</span><strong>{g(total)}</strong></div>
        <button className="btn btn--primary" onClick={place}>Send order to kitchen</button>
        {paying && (
          <form className="form-row" style={{ marginTop: 14 }} onSubmit={pay}>
            <label className="field"><span><LuSmartphone aria-hidden="true" /> Pay {paying} by MoMo</span><input value={momo} onChange={(e) => setMomo(e.target.value)} placeholder="024 123 4567" inputMode="tel" /></label>
            <button className="btn btn--ghost" type="submit">Pay now</button>
          </form>
        )}
      </Panel>
    </div>
  );
};

// ------------------------------------------------------------------ Kitchen
const KitchenView = ({ s, update, notify }: Ctx) => {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 5000); return () => clearInterval(t); }, []);
  const queue = sequence(s.tickets.filter((t) => t.status !== 'Ready'));
  const name = (id: string) => s.menu.find((m) => m.id === id)?.name ?? id;
  const setStatus = (id: string, status: 'Cooking' | 'Ready') => {
    const t = s.tickets.find((x) => x.id === id)!;
    update((x) => ({ ...x, tickets: x.tickets.map((k) => (k.id === id ? { ...k, status } : k)) }), { actor: 'Chef Kojo', action: `${status === 'Cooking' ? 'Started' : 'Finished'} ${name(t.item)} for ${t.table}` });
    const rest = s.tickets.filter((k) => k.table === t.table && k.orderedAt === t.orderedAt && k.id !== id && k.status !== 'Ready');
    if (status === 'Ready' && rest.length === 0) notify('success', `Table ${t.table} complete`, 'Waiter alerted to collect.');
  };
  const [w, setW] = useState({ ingredient: 'rice', qty: '1', reason: 'Over-prepped' as Waste['reason'] });
  const logWaste = (e: React.FormEvent) => {
    e.preventDefault();
    const q = Number(w.qty);
    if (!(q > 0 && q <= 50)) { notify('error', 'Quantity must be between 0 and 50 kg'); return; }
    update((x) => ({ ...x, waste: [...x.waste, { id: uid('W'), ingredient: w.ingredient, qty: q, reason: w.reason, at: new Date().toISOString() }], ingredients: x.ingredients.map((gr) => (gr.id === w.ingredient ? { ...gr, stock: Math.max(0, +(gr.stock - q).toFixed(1)) } : gr)) }),
      { actor: 'Chef Kojo', action: `Logged waste: ${q} kg ${w.ingredient} (${w.reason})` });
    notify('success', 'Waste logged');
  };
  return (
    <div className="demo-grid">
      <Panel title="Kitchen queue (sorted by fire time)" className="span-2" actions={<AiBadge kind="rules" />}>
        {queue.length === 0 ? <div className="empty-inline"><LuCheck aria-hidden="true" /><p>No open tickets. Place an order from the Diner view.</p></div> : (
          <ul className="kds">{queue.map((t) => {
            const due = t.fireAt - now;
            const fireNow = due <= 60000 && t.status === 'Queued';
            return (
              <li key={t.id} className={`kds__ticket${fireNow ? ' is-fire' : ''}${t.status === 'Cooking' ? ' is-cooking' : ''}`}>
                <span className="kds__table">{t.table}</span>
                <div><strong>{name(t.item)}</strong><small>{t.cook} min · table finishes {hm(t.targetAt)}</small></div>
                <span className="kds__when">{t.status === 'Cooking' ? 'Cooking' : fireNow ? <><LuFlame aria-hidden="true" /> FIRE NOW</> : `fire ${hm(t.fireAt)}`}</span>
                {t.status === 'Queued' ? <button className="btn btn--sm btn--primary" onClick={() => setStatus(t.id, 'Cooking')}>Start</button> : <button className="btn btn--sm btn--ghost" onClick={() => setStatus(t.id, 'Ready')}><LuCheck aria-hidden="true" /> Ready</button>}
              </li>
            );
          })}</ul>
        )}
        <p className="model-card">Fire time = table target (slowest dish + 2 min) − cook time. Longer dishes start first so the table is served together.</p>
      </Panel>
      <Panel title="Log waste">
        <form className="form-stack" onSubmit={logWaste}>
          <label className="field"><span>Ingredient</span><select value={w.ingredient} onChange={(e) => setW({ ...w, ingredient: e.target.value })}>{s.ingredients.map((gr) => <option key={gr.id} value={gr.id}>{gr.name}</option>)}</select></label>
          <div className="form-row"><label className="field"><span>Quantity (kg)</span><input inputMode="decimal" value={w.qty} onChange={(e) => setW({ ...w, qty: e.target.value })} /></label>
            <label className="field"><span>Reason</span><select value={w.reason} onChange={(e) => setW({ ...w, reason: e.target.value as Waste['reason'] })}>{Object.keys(ACTIONS).map((r) => <option key={r}>{r}</option>)}</select></label></div>
          <button className="btn btn--ghost" type="submit"><LuTrash2 aria-hidden="true" /> Log waste</button>
        </form>
      </Panel>
      <Panel title="Recently completed"><ul className="list-rows">{s.tickets.filter((t) => t.status === 'Ready').slice(-5).reverse().map((t) => <li key={t.id}><strong>{t.table}</strong><span>{name(t.item)}</span></li>)}</ul></Panel>
    </div>
  );
};

// ------------------------------------------------------------------ Manager
const ManagerView = ({ s, update, notify }: Ctx) => {
  const [inp, setInp] = useState({ same_day_last_week: 142, weekend: 1, payday: 1, public_holiday: 0, rain: 0, promotion: 0 });
  const fc = forecastCovers(inp);
  const plan = useMemo(() => prepPlan(fc.covers, HISTORY, s.menu, RECIPES, s.ingredients), [fc.covers, s.menu, s.ingredients]);
  const waste = useMemo(() => wasteAnalysis(s.waste, s.ingredients), [s.waste, s.ingredients]);
  const toOrder = plan.lines.filter((l) => l.order > 0);
  const [confirm, setConfirm] = useState(false);
  const approve = () => {
    update((x) => ({
      ...x, pos: [...x.pos, ...toOrder.map((l) => ({ id: uid('PO'), ingredient: l.ingredient.id, qty: l.order, suggested: l.order, status: 'Approved' as const }))],
      ingredients: x.ingredients.map((gr) => { const l = toOrder.find((y) => y.ingredient.id === gr.id); return l ? { ...gr, stock: +(gr.stock + l.order).toFixed(1) } : gr; }),
    }), { actor: 'Manager Efua', action: `Approved ${toOrder.length} purchase orders (${g(toOrder.reduce((t, l) => t + l.cost, 0))}) for ${fc.covers} forecast covers` });
    notify('success', 'Purchase orders approved', 'Sent to suppliers; stock received in this demo.'); setConfirm(false);
  };
  const [newItem, setNewItem] = useState({ name: '', price: '', cook: '' });
  const addItem = (e: React.FormEvent) => {
    e.preventDefault();
    const p = Number(newItem.price), c = Number(newItem.cook);
    if (newItem.name.trim().length < 3 || !(p > 0) || !(c >= 1 && c <= 90)) { notify('error', 'Enter a name, price and cook time (1–90 min)'); return; }
    update((x) => ({ ...x, menu: [...x.menu, { id: uid('m'), name: newItem.name.trim(), category: 'Mains', price: p, cook: c, active: true }] }), { actor: 'Manager Efua', action: `Added menu item ${newItem.name.trim()}` });
    notify('success', 'Menu item added'); setNewItem({ name: '', price: '', cook: '' });
  };
  const sales = s.orders.reduce((t, o) => t + o.total, 0);
  return (
    <div className="demo-grid">
      <div className="kpi-row">
        <Kpi label="Sales today" value={g(sales)} note={`${s.orders.length} orders · ${s.orders.filter((o) => o.status === 'Paid').length} paid`} />
        <Kpi label="Open kitchen tickets" value={s.tickets.filter((t) => t.status !== 'Ready').length} tone="#f2a03d" />
        <Kpi label="Waste cost (7 days)" value={g(waste.total)} tone="#ef4f6b" note="from waste logs" />
        <Kpi label="Tomorrow’s covers" value={fc.covers} tone="#ff7a45" note={`${fc.low}–${fc.high} (trained model)`} />
      </div>
      <Panel title="Tomorrow’s prep forecast" className="span-2" actions={<AiBadge kind="trained" />}>
        <div className="form-row">
          <label className="field"><span>Covers same day last week</span><input type="number" min={20} max={300} value={inp.same_day_last_week} onChange={(e) => setInp({ ...inp, same_day_last_week: Number(e.target.value) })} /></label>
          {(['weekend', 'payday', 'public_holiday', 'rain', 'promotion'] as const).map((k) => (
            <label key={k} className="check"><input type="checkbox" checked={!!inp[k]} onChange={(e) => setInp({ ...inp, [k]: e.target.checked ? 1 : 0 })} /> {humanise(k)}</label>
          ))}
        </div>
        <div className="result__head" style={{ ['--tone' as string]: '#ff7a45' }}><span>Forecast dinner covers</span><strong>{fc.covers}</strong><span>80% range {fc.low}–{fc.high}</span></div>
        <div className="table-wrap"><table className="data-table data-table--compact">
          <thead><tr><th>Ingredient</th><th>Need</th><th>+10% buffer</th><th>In stock</th><th>Order</th></tr></thead>
          <tbody>{plan.lines.filter((l) => l.need > 0).map((l) => <tr key={l.ingredient.id}><td>{l.ingredient.name}</td><td>{l.need} {l.ingredient.unit}</td><td>{l.buffer}</td><td>{l.ingredient.stock}</td><td>{l.order ? <b>{l.order} {l.ingredient.unit} · {g(l.cost)}</b> : '—'}</td></tr>)}</tbody>
        </table></div>
        <p className="model-card">{modelCard(COVERS_MODEL)}. Dish mix from {HISTORY.length} past orders; quantities from recipes.</p>
        {toOrder.length > 0 && (confirm ? (
          <span className="confirm-inline">Approve {toOrder.length} orders totalling {g(toOrder.reduce((t, l) => t + l.cost, 0))}? <button className="btn btn--sm btn--primary" onClick={approve}>Approve</button><button className="btn btn--sm btn--ghost" onClick={() => setConfirm(false)}>Cancel</button></span>
        ) : <button className="btn btn--primary" onClick={() => setConfirm(true)}>Review purchase orders ({toOrder.length})</button>)}
        <HumanReview>The forecast proposes quantities; the manager approves every purchase.</HumanReview>
      </Panel>
      <Panel title="Waste root causes (Pareto by cost)" actions={<AiBadge kind="rules" />}>
        <BarChart label="Waste cost by cause" height={170} data={waste.rows.slice(0, 5).map((r) => ({ label: `${r.ingredient}`, value: Math.round(r.cost), color: r.vital ? '#ef4f6b' : '#8a9bb0' }))} />
        <ul className="list-rows">{waste.rows.filter((r) => r.vital).map((r) => <li key={r.ingredient + r.reason} className="list-rows__block"><strong>{s.ingredients.find((x) => x.id === r.ingredient)?.name} · {r.reason} · {g(r.cost)} ({Math.round(r.share * 100)}%)</strong><span className="small">{ACTIONS[r.reason]}</span></li>)}</ul>
      </Panel>
      <Panel title="Menu management">
        <ul className="list-rows">{s.menu.map((m) => (
          <li key={m.id}><strong>{m.name}</strong><span>{g(m.price)}</span>
            <label className="check"><input type="checkbox" checked={m.active} onChange={() => update((x) => ({ ...x, menu: x.menu.map((y) => (y.id === m.id ? { ...y, active: !y.active } : y)) }), { actor: 'Manager Efua', action: `${m.active ? 'Hid' : 'Showed'} ${m.name}` })} /> on menu</label></li>
        ))}</ul>
        <form className="form-row" style={{ marginTop: 10 }} onSubmit={addItem}>
          <label className="field"><span>New dish</span><input value={newItem.name} onChange={(e) => setNewItem({ ...newItem, name: e.target.value })} /></label>
          <label className="field"><span>Price</span><input inputMode="decimal" value={newItem.price} onChange={(e) => setNewItem({ ...newItem, price: e.target.value })} /></label>
          <label className="field"><span>Cook min</span><input inputMode="numeric" value={newItem.cook} onChange={(e) => setNewItem({ ...newItem, cook: e.target.value })} /></label>
          <button className="btn btn--ghost" type="submit">Add</button>
        </form>
      </Panel>
      <Panel title="Activity log" className="span-2"><AuditLog entries={s.audit} /></Panel>
    </div>
  );
};
