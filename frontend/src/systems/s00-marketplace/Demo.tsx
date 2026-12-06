import React, { useMemo, useState } from 'react';
import {
  LuShoppingCart, LuStore, LuShieldCheck, LuSearch, LuPlus, LuMinus, LuTrash2, LuMessageCircle, LuSend,
  LuStar, LuCheck, LuX, LuFileDown,
} from 'react-icons/lu';
import { useDemoState, uid } from '../../core/demoStore';
import { useToast } from '../../core/toast';
import { AiBadge, AuditLog, DemoShell, HumanReview, Kpi, Panel } from '../../components/demo';
import { BarChart } from '../../components/charts';
import { SystemIcon } from '../../components/icons';
import { analyseReview, assistant, fitCf, holt, recommend, reorder, smartSearch, type Product } from './ai';
import { ME, MONTHS, seedMarket, type MarketState, type Order } from './seed';

type Ctx = { s: MarketState; update: ReturnType<typeof useDemoState<MarketState>>['update']; notify: ReturnType<typeof useToast>['notify'] };
const ghs = (n: number) => `GHS ${n.toLocaleString('en-GH', { maximumFractionDigits: 2 })}`;
const STATUS_TONE: Record<Order['status'], string> = { Placed: '#8a9bb0', Paid: '#4d8df7', Packed: '#f2a03d', 'Out for delivery': '#d47bea', Delivered: '#3fbf7f' };
const NEXT: Partial<Record<Order['status'], Order['status']>> = { Paid: 'Packed', Packed: 'Out for delivery', 'Out for delivery': 'Delivered' };
const SENT_TONE = { positive: '#3fbf7f', neutral: '#f2a03d', negative: '#ef4f6b' };
const CAT_ICON: Record<string, string> = { Shoes: 'shoe', Phones: 'phone', Fashion: 'bag', Books: 'book' };

export default function MarketplaceDemo({ presenter, slide, initialRole }: { presenter?: boolean; slide?: string; initialRole?: string }) {
  const { state: s, update, reset } = useDemoState<MarketState>('00', seedMarket);
  const { notify } = useToast();
  const [role, setRole] = useState(initialRole ?? 'customer');
  const ctx: Ctx = { s, update, notify };
  return (
    <DemoShell systemNum="00" title="AI-Powered Online Marketplace" presenter={presenter} slide={slide} role={role} setRole={setRole}
      onReset={() => { reset(); notify('info', 'Demo reset', 'Products, orders and reviews restored.'); }}
      roles={[
        { id: 'customer', label: 'Customer', icon: <LuShoppingCart /> },
        { id: 'seller', label: 'Seller', icon: <LuStore /> },
        { id: 'admin', label: 'Administrator', icon: <LuShieldCheck /> },
      ]}>
      {role === 'customer' && <CustomerView {...ctx} />}
      {role === 'seller' && <SellerView {...ctx} />}
      {role === 'admin' && <AdminView {...ctx} />}
    </DemoShell>
  );
}

const ProductThumb = ({ p }: { p: Product }) => (
  <span className="mk-thumb" data-cat={p.category} aria-hidden="true"><SystemIcon name={CAT_ICON[p.category] ?? 'cart'} size={26} /></span>
);

// ------------------------------------------------------------------ Customer
const SEARCHES = ['cheap black shoes for school', 'sneakrs', 'phone accessories under 100', 'gift under GHS 200', 'leather bag'];
const CHATS = ['Where is my order #1042?', 'Suggest a gift under GHS 200', 'How long does delivery take?', 'Can I pay with mobile money?', 'Can you fix my laptop?'];

const CustomerView = ({ s, update, notify }: Ctx) => {
  const [q, setQ] = useState(SEARCHES[0]);
  const [search, setSearch] = useState(() => smartSearch(SEARCHES[0], s.products));
  const [msg, setMsg] = useState(CHATS[0]);
  const [pay, setPay] = useState('Mobile Money');
  const [reviewFor, setReviewFor] = useState<string | null>(null);
  const [rText, setRText] = useState('Excellent quality, very comfortable and arrived fast.');
  const [rStars, setRStars] = useState(5);
  const byId = useMemo(() => new Map(s.products.map((p) => [p.id, p])), [s.products]);
  const model = useMemo(() => fitCf(s.history, s.products.map((p) => p.id)), [s.history, s.products]);
  const owned = s.history.filter((o) => o.customer === ME).flatMap((o) => o.items);
  const seeds = [...new Set([...owned, ...s.viewed, ...s.cart.map((c) => c.id)])];
  const recs = recommend(model, seeds, owned, s.products, 4);
  const mine = s.orders.filter((o) => o.customer === ME);
  const cartTotal = s.cart.reduce((t, c) => t + (byId.get(c.id)?.price ?? 0) * c.qty, 0);
  const interests = [...new Set(owned.map((i) => byId.get(i)?.category).filter(Boolean) as string[])];

  const run = (e?: React.FormEvent, text = q) => { e?.preventDefault(); setQ(text); setSearch(smartSearch(text, s.products)); };
  const view = (id: string) => update((x) => ({ ...x, viewed: [...new Set([id, ...x.viewed])].slice(0, 5) }));
  const add = (p: Product) => {
    const inCart = s.cart.find((c) => c.id === p.id)?.qty ?? 0;
    if (inCart >= p.stock) { notify('error', 'Not enough stock', `Only ${p.stock} left.`); return; }
    update((x) => ({ ...x, cart: x.cart.some((c) => c.id === p.id) ? x.cart.map((c) => (c.id === p.id ? { ...c, qty: c.qty + 1 } : c)) : [...x.cart, { id: p.id, qty: 1 }], viewed: [...new Set([p.id, ...x.viewed])].slice(0, 5) }));
    notify('success', 'Added to cart', p.name);
  };
  const setQty = (id: string, d: number) => update((x) => ({ ...x, cart: x.cart.map((c) => (c.id === id ? { ...c, qty: Math.min(byId.get(id)!.stock, c.qty + d) } : c)).filter((c) => c.qty > 0) }));
  const checkout = () => {
    if (!s.cart.length) return;
    const id = String(s.nextOrder);
    const order: Order = { id, customer: ME, items: s.cart, total: cartTotal, status: 'Paid', method: pay, date: new Date().toISOString().slice(0, 10), eta: 'in 1–2 working days' };
    update((x) => ({
      ...x, orders: [order, ...x.orders], cart: [], nextOrder: x.nextOrder + 1,
      products: x.products.map((p) => { const line = x.cart.find((c) => c.id === p.id); return line ? { ...p, stock: p.stock - line.qty } : p; }),
      history: [...x.history, { customer: ME, items: x.cart.map((c) => c.id) }],
    }), { actor: ME, action: `Placed order #${id} (${ghs(cartTotal)}, ${pay}); simulated gateway confirmed payment` });
    notify('success', `Order #${id} confirmed`, 'Payment simulated; the seller has been notified. Recommendations now include this purchase.');
  };
  const ask = (e?: React.FormEvent, text = msg) => {
    e?.preventDefault();
    if (!text.trim()) return;
    const r = assistant(text, mine.map((o) => ({ id: o.id, status: o.status, eta: o.eta, items: o.items.map((i) => byId.get(i.id)?.name ?? i.id) })), s.products, interests);
    update((x) => ({ ...x, chat: [...x.chat, { from: 'me' as const, text }, { from: 'bot' as const, text: r.text + (r.handover ? ' (handed to support)' : ''), products: r.products?.map((p) => p.id) }].slice(-12) }),
      r.handover ? { actor: 'AI Assistant', action: `Handed a customer question to support: “${text.slice(0, 60)}”` } : undefined);
    setMsg('');
  };
  const review = analyseReview(rText, rStars);
  const submitReview = () => {
    if (!reviewFor) return;
    update((x) => ({ ...x, reviews: [{ id: uid('R'), product: reviewFor, customer: ME, rating: rStars, text: rText, moderation: 'visible' }, ...x.reviews] }),
      { actor: ME, action: `Reviewed ${byId.get(reviewFor)?.name} (${rStars}★, AI: ${review.label}${review.flag ? ', flagged' : ''})` });
    notify(review.flag ? 'info' : 'success', 'Review posted', review.flag ? `Flagged for the administrator: ${review.flag}.` : `Sentiment: ${review.label}.`);
    setReviewFor(null);
  };

  return (
    <div className="demo-grid">
      <Panel title="Smart search" actions={<AiBadge kind="trained" />} className="span-2">
        <form className="chat__form" onSubmit={run} role="search">
          <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search products" data-search />
          <button className="btn btn--primary btn--sm" type="submit"><LuSearch aria-hidden="true" /> Search</button>
        </form>
        <div className="chip-row" style={{ marginTop: 8 }}>{SEARCHES.map((x) => <button key={x} className="chip" onClick={() => run(undefined, x)}>{x}</button>)}</div>
        <p className="small muted" style={{ margin: '8px 0' }} data-understood>
          Understood: {search.parsed.words.length ? `words “${search.parsed.words.join(' ')}”` : 'no keywords'}
          {search.parsed.colour && ` · colour ${search.parsed.colour}`}{search.parsed.maxPrice !== undefined && ` · up to GHS ${search.parsed.maxPrice}`}{search.parsed.cheap && ' · cheapest first'}
          {' '}· {search.results.length} result{search.results.length === 1 ? '' : 's'}
        </p>
        <div className="mk-grid" data-results>
          {search.results.slice(0, 6).map(({ product: p, why }) => (
            <article key={p.id} className="mk-card">
              <ProductThumb p={p} />
              <h4>{p.name}</h4>
              <p className="mk-price">{ghs(p.price)}</p>
              <p className="small muted">{p.seller} · {p.stock > 0 ? `${p.stock} in stock` : 'out of stock'}</p>
              {why.length > 0 && <p className="small mk-why">{why.join(' · ')}</p>}
              <div className="btn-row"><button className="btn btn--sm btn--primary" onClick={() => add(p)} disabled={p.stock <= 0}><LuPlus aria-hidden="true" /> Add</button>
                <button className="btn btn--sm btn--ghost" onClick={() => view(p.id)}>View</button></div>
            </article>
          ))}
          {!search.results.length && <p className="empty-inline">No products match. Try fewer words or a higher price limit.</p>}
        </div>
      </Panel>


      <Panel title="Recommended for you" actions={<AiBadge kind="trained" />} className="span-2">
        <div className="mk-grid" data-recs>
          {recs.map((r) => (
            <article key={r.product.id} className="mk-card">
              <ProductThumb p={r.product} />
              <h4>{r.product.name}</h4>
              <p className="mk-price">{ghs(r.product.price)}</p>
              <p className="small mk-why">{r.because ? `Because you bought or viewed ${r.because}: ${r.together} customers bought both` : `Best seller (${r.together} customers)`}</p>
              <button className="btn btn--sm btn--primary" onClick={() => add(r.product)}><LuPlus aria-hidden="true" /> Add</button>
            </article>
          ))}
        </div>
        <p className="small muted">Item-to-item collaborative filtering fitted on {s.history.length} past orders from {new Set(s.history.map((h) => h.customer)).size} customers; it is refitted after every order you place.</p>
      </Panel>

      <Panel title={`Cart (${s.cart.reduce((t, c) => t + c.qty, 0)})`}>
        {s.cart.length === 0 ? <p className="empty-inline">Your cart is empty.</p> : (
          <ul className="list-rows" data-cart>
            {s.cart.map((c) => { const p = byId.get(c.id)!; return (
              <li key={c.id}><span>{p.name}<br /><span className="small muted">{ghs(p.price)} × {c.qty}</span></span>
                <span className="btn-row"><button className="icon-btn icon-btn--sm" aria-label={`One less ${p.name}`} onClick={() => setQty(c.id, -1)}>{c.qty === 1 ? <LuTrash2 /> : <LuMinus />}</button>
                  <button className="icon-btn icon-btn--sm" aria-label={`One more ${p.name}`} onClick={() => setQty(c.id, 1)}><LuPlus /></button></span></li>); })}
          </ul>
        )}
        <p><strong>Total: {ghs(cartTotal)}</strong></p>
        <label className="field">Payment (simulated)
          <select value={pay} onChange={(e) => setPay(e.target.value)}><option>Mobile Money</option><option>Card</option></select></label>
        <button className="btn btn--primary" style={{ marginTop: 8 }} onClick={checkout} disabled={!s.cart.length} data-checkout>Place order &amp; pay</button>
      </Panel>
      <Panel title="AI chat assistant" actions={<AiBadge kind="llm-optional" />}>
        <div className="mk-chat" aria-live="polite" data-chat>
          {s.chat.map((c, i) => c.from === 'me'
            ? <p key={i} className="chat__q">{c.text}</p>
            : <div key={i} className="chat__a"><LuMessageCircle aria-hidden="true" /><div>{c.text}
              {c.products && <ul className="small mk-chat__list">{c.products.map((id) => { const p = byId.get(id); return p ? <li key={id}>{p.name} · {ghs(p.price)} <button className="link-btn" onClick={() => add(p)}>add</button></li> : null; })}</ul>}</div></div>)}
        </div>
        <form className="chat__form" onSubmit={ask} style={{ marginTop: 8 }}><input value={msg} onChange={(e) => setMsg(e.target.value)} aria-label="Message the assistant" placeholder="Type your message…" />
          <button className="btn btn--primary btn--sm" type="submit" aria-label="Send"><LuSend aria-hidden="true" /></button></form>
        <div className="chip-row" style={{ marginTop: 8 }}>{CHATS.map((x) => <button key={x} className="chip" onClick={() => ask(undefined, x)}>{x}</button>)}</div>
      </Panel>

      <Panel title="My orders" className="span-2">
        <div className="table-wrap"><table className="data-table">
          <thead><tr><th>Order</th><th>Items</th><th>Total</th><th>Status</th><th /></tr></thead>
          <tbody>{mine.map((o) => (
            <tr key={o.id}><td>#{o.id}<br /><span className="small muted">{o.date}</span></td>
              <td>{o.items.map((i) => `${byId.get(i.id)?.name} ×${i.qty}`).join(', ')}</td><td>{ghs(o.total)}</td>
              <td><span className="status-tag" style={{ ['--tone' as string]: STATUS_TONE[o.status] }}>{o.status}</span><br /><span className="small muted">{o.eta}</span></td>
              <td>{o.status === 'Delivered' && o.items.map((i) => <button key={i.id} className="btn btn--sm btn--ghost" onClick={() => setReviewFor(i.id)}><LuStar aria-hidden="true" /> Review {byId.get(i.id)?.name.split(' ').slice(0, 2).join(' ')}</button>)}</td></tr>
          ))}</tbody></table></div>
        {reviewFor && (
          <div className="mk-review" data-review-form>
            <h4>Review: {byId.get(reviewFor)?.name}</h4>
            <div className="btn-row" role="radiogroup" aria-label="Stars">{[1, 2, 3, 4, 5].map((n) => <button key={n} role="radio" aria-checked={rStars === n} className={`chip${rStars === n ? ' is-active' : ''}`} onClick={() => setRStars(n)}>{n}★</button>)}</div>
            <label className="field">Your review<textarea rows={2} value={rText} onChange={(e) => setRText(e.target.value)} /></label>
            <p className="small">Live sentiment <AiBadge kind="rules" />: <span className="status-tag" style={{ ['--tone' as string]: SENT_TONE[review.label] }} data-sentiment>{review.label} ({review.score > 0 ? '+' : ''}{review.score})</span>
              {review.words.length > 0 && <span className="muted"> · {review.words.map((w) => `${w.word} ${w.value > 0 ? '+' : ''}${w.value}`).join(', ')}</span>}
              {review.flag && <span className="field-error"> · Will be flagged: {review.flag}</span>}</p>
            <div className="btn-row"><button className="btn btn--sm btn--primary" onClick={submitReview}>Post review</button><button className="btn btn--sm btn--ghost" onClick={() => setReviewFor(null)}>Cancel</button></div>
          </div>
        )}
      </Panel>
      <Panel title="Activity" className="span-2"><AuditLog entries={s.audit} /></Panel>
    </div>
  );
};

// ------------------------------------------------------------------ Seller
const SalesForecastChart = ({ p }: { p: Product }) => {
  const f = holt(p.monthly);
  const vals = [...p.monthly, f.value];
  const max = Math.max(...vals, f.high) * 1.15 || 1;
  const W = 420, H = 190, bw = 40, gap = (W - 40 - bw * 7) / 6;
  const y = (v: number) => H - 28 - (v / max) * (H - 48);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart mk-chart" role="img" aria-label={`${p.name}: monthly units sold and AI forecast for July of ${f.value}`}>
      {vals.map((v, i) => {
        const x = 20 + i * (bw + gap); const fc = i === 6;
        return (
          <g key={i}>
            <rect x={x} y={y(v)} width={bw} height={H - 28 - y(v)} rx={4} className={fc ? 'mk-bar mk-bar--fc' : 'mk-bar'} />
            <text x={x + bw / 2} y={(fc ? Math.min(y(v), y(f.high)) : y(v)) - 6} textAnchor="middle" className="chart__value">{v}</text>
            <text x={x + bw / 2} y={H - 10} textAnchor="middle" className="chart__tick">{fc ? 'Jul*' : MONTHS[i]}</text>
            {fc && <line x1={x + bw / 2} x2={x + bw / 2} y1={y(f.high)} y2={y(f.low)} className="chart__whisker" />}
          </g>
        );
      })}
    </svg>
  );
};

const SellerView = ({ s, update, notify }: Ctx) => {
  const [shop, setShop] = useState('Kente Kicks');
  const mine = s.products.filter((p) => p.seller === shop);
  const [pid, setPid] = useState(mine[0]?.id ?? 'P01');
  const p = s.products.find((x) => x.id === pid && x.seller === shop) ?? mine[0];
  const f = holt(p.monthly);
  const byId = new Map(s.products.map((x) => [x.id, x]));
  const orders = s.orders.filter((o) => o.items.some((i) => byId.get(i.id)?.seller === shop));
  const sales = mine.reduce((t, x) => t + x.monthly.reduce((a, b) => a + b, 0) * x.price, 0);
  const units = mine.reduce((t, x) => t + x.monthly.reduce((a, b) => a + b, 0), 0);
  const reviews = s.reviews.filter((r) => byId.get(r.product)?.seller === shop && r.moderation !== 'removed').map((r) => ({ r, a: analyseReview(r.text, r.rating) }));
  const share = (l: string) => (reviews.length ? Math.round((reviews.filter((x) => x.a.label === l).length / reviews.length) * 100) : 0);
  const rating = reviews.length ? reviews.reduce((t, x) => t + x.r.rating, 0) / reviews.length : 0;
  const alerts = mine.map((x) => ({ x, fc: holt(x.monthly) })).filter(({ x, fc }) => fc.value > x.stock);
  const [newName, setNewName] = useState('Kids Canvas Shoes');
  const [newPrice, setNewPrice] = useState(70);

  const advance = (o: Order) => {
    const nx = NEXT[o.status]; if (!nx) return;
    update((x) => ({ ...x, orders: x.orders.map((y) => (y.id === o.id ? { ...y, status: nx, eta: nx === 'Delivered' ? `delivered ${new Date().toISOString().slice(5, 10)}` : nx === 'Out for delivery' ? 'today before 5 PM' : y.eta } : y)) }),
      { actor: shop, action: `Order #${o.id} marked ${nx}` });
    notify('success', `Order #${o.id}: ${nx}`, 'The customer can see the new status and ask the assistant about it.');
  };
  const restock = (id: string, n: number) => {
    update((x) => ({ ...x, products: x.products.map((y) => (y.id === id ? { ...y, stock: y.stock + n } : y)) }), { actor: shop, action: `Restocked ${byId.get(id)?.name} by ${n}` });
    notify('success', 'Stock updated');
  };
  const addProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !(newPrice > 0)) { notify('error', 'Enter a name and a price above zero'); return; }
    const id = uid('P');
    update((x) => ({ ...x, products: [...x.products, { id, name: newName.trim(), category: 'Shoes', price: newPrice, stock: 20, seller: shop, colour: 'multi', tags: newName.toLowerCase().split(/\s+/), monthly: [0, 0, 0, 0, 0, 0], status: 'pending' }] }),
      { actor: shop, action: `Submitted product “${newName.trim()}” for approval` });
    notify('info', 'Product submitted', 'An administrator must approve it before customers can see it.');
  };

  return (
    <div className="demo-grid">
      <div className="kpi-row">
        <Kpi label="Sales (Jan–Jun)" value={ghs(sales)} />
        <Kpi label="Units sold" value={units} />
        <Kpi label="Open orders" value={orders.filter((o) => o.status !== 'Delivered').length} />
        <Kpi label="Rating" value={rating ? rating.toFixed(1) : '–'} note={`${reviews.length} reviews`} />
      </div>
      <Panel title="Shop">
        <div className="chip-row">{['Kente Kicks', 'Volta Mobile', 'Adinkra Threads', 'Osu Book Hub'].map((x) => <button key={x} className={`chip${shop === x ? ' is-active' : ''}`} onClick={() => { setShop(x); setPid(s.products.find((y) => y.seller === x)!.id); }}>{x}</button>)}</div>
      </Panel>
      <Panel title="Add a product">
        <form className="form-stack" onSubmit={addProduct}>
          <label className="field">Name<input value={newName} onChange={(e) => setNewName(e.target.value)} /></label>
          <label className="field">Price (GHS)<input type="number" min={1} value={newPrice} onChange={(e) => setNewPrice(Number(e.target.value))} /></label>
          <button className="btn btn--primary btn--sm" type="submit"><LuPlus aria-hidden="true" /> Submit for approval</button>
        </form>
      </Panel>
      <Panel title="Monthly sales and AI forecast" actions={<AiBadge kind="trained" />} className="span-2">
        <label className="field field--inline">Product <select value={p.id} onChange={(e) => setPid(e.target.value)} data-forecast-product>{mine.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
        <SalesForecastChart p={p} />
        <p className="small" data-forecast>July forecast <strong>{f.value} units</strong> (80% range {f.low}–{f.high}) · stock {p.stock}
          {f.high > p.stock ? <span className="field-error"> · reorder about {reorder(p, f)}</span> : <span className="muted"> · stock is enough</span>}</p>
        <p className="small muted">Holt’s method, weights α={f.alpha} β={f.beta} chosen for the lowest one-step error ({f.rmse} units). *Pale bar = forecast.</p>
      </Panel>
      <Panel title="Customer sentiment" actions={<AiBadge kind="rules" />}>
        <div className="mk-sent" aria-label="Sentiment shares">
          {(['positive', 'neutral', 'negative'] as const).map((l) => <span key={l} style={{ width: `${share(l)}%`, background: SENT_TONE[l] }} />)}
        </div>
        <p className="small">Positive {share('positive')}% · Neutral {share('neutral')}% · Negative {share('negative')}%</p>
        <ul className="list-rows">{reviews.slice(0, 4).map(({ r, a }) => <li key={r.id}><span className="small">“{r.text}”</span><span className="status-tag" style={{ ['--tone' as string]: SENT_TONE[a.label] }}>{a.label}</span></li>)}</ul>
      </Panel>
      <Panel title="Low-stock alerts" actions={<AiBadge kind="trained" />}>
        {alerts.length === 0 ? <p className="empty-inline">No product is forecast to run out next month.</p> : (
          <ul className="list-rows" data-alerts>{alerts.map(({ x, fc }) => (
            <li key={x.id}><span><strong>{x.name}</strong> ({x.stock} left)<br /><span className="small muted">forecast {fc.value}, up to {fc.high}</span></span>
              <button className="btn btn--sm btn--primary" onClick={() => restock(x.id, reorder(x, fc))}>Restock +{reorder(x, fc)}</button></li>))}</ul>
        )}
      </Panel>
      <Panel title="Incoming orders" className="span-2">
        <div className="table-wrap"><table className="data-table data-table--compact">
          <thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Status</th><th /></tr></thead>
          <tbody>{orders.map((o) => (
            <tr key={o.id}><td>#{o.id}</td><td>{o.customer}</td><td>{o.items.filter((i) => byId.get(i.id)?.seller === shop).map((i) => `${byId.get(i.id)?.name} ×${i.qty}`).join(', ')}</td>
              <td><span className="status-tag" style={{ ['--tone' as string]: STATUS_TONE[o.status] }}>{o.status}</span></td>
              <td>{NEXT[o.status] && <button className="btn btn--sm btn--ghost" onClick={() => advance(o)} data-advance={o.id}>Mark {NEXT[o.status]}</button>}</td></tr>))}
          </tbody></table></div>
      </Panel>
    </div>
  );
};

// ------------------------------------------------------------------ Administrator
const AdminView = ({ s, update, notify }: Ctx) => {
  const byId = new Map(s.products.map((p) => [p.id, p]));
  const analysed = s.reviews.map((r) => ({ r, a: analyseReview(r.text, r.rating) }));
  const flagged = analysed.filter((x) => (x.a.flag || x.a.label === 'negative') && x.r.moderation === 'visible');
  const pendingSellers = s.accounts.filter((a) => a.status === 'pending');
  const pendingProducts = s.products.filter((p) => p.status === 'pending');
  const revenueByCat = ['Shoes', 'Phones', 'Fashion', 'Books'].map((c) => ({ label: c, value: Math.round(s.products.filter((p) => p.category === c).reduce((t, p) => t + p.monthly.reduce((a, b) => a + b, 0) * p.price, 0) / 1000) }));

  const moderate = (id: string, decision: 'removed' | 'kept') => {
    update((x) => ({ ...x, reviews: x.reviews.map((r) => (r.id === id ? { ...r, moderation: decision } : r)) }), { actor: 'Nana Ama Serwaa (Admin)', action: `Review ${id} ${decision === 'removed' ? 'removed' : 'kept after review'}` });
    notify('success', decision === 'removed' ? 'Review removed' : 'Review kept');
  };
  const approveSeller = (id: string) => {
    const a = s.accounts.find((x) => x.id === id)!;
    update((x) => ({ ...x, accounts: x.accounts.map((y) => (y.id === id ? { ...y, status: 'active' } : y)) }), { actor: 'Nana Ama Serwaa (Admin)', action: `Approved seller ${a.shop}` });
    notify('success', 'Seller approved', a.shop);
  };
  const approveProduct = (id: string) => {
    const p = byId.get(id)!;
    const sellerOk = s.accounts.find((a) => a.shop === p.seller)?.status !== 'pending';
    if (!sellerOk) { notify('error', 'Approve the seller first', `${p.seller} is still pending.`); return; }
    update((x) => ({ ...x, products: x.products.map((y) => (y.id === id ? { ...y, status: 'approved' } : y)) }), { actor: 'Nana Ama Serwaa (Admin)', action: `Approved product ${p.name}` });
    notify('success', 'Product approved', `${p.name} is now visible to customers.`);
  };
  const report = () => {
    const rows = [['product', 'seller', 'category', 'price_ghs', 'stock', 'units_jan_jun', 'revenue_ghs'], ...s.products.map((p) => { const u = p.monthly.reduce((a, b) => a + b, 0); return [p.name, p.seller, p.category, p.price, p.stock, u, u * p.price]; })];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'marketplace-sales-report.csv'; a.click();
    update((x) => x, { actor: 'Nana Ama Serwaa (Admin)', action: 'Generated sales report (CSV)' });
    notify('success', 'Report downloaded', 'marketplace-sales-report.csv');
  };

  return (
    <div className="demo-grid">
      <div className="kpi-row">
        <Kpi label="Users" value={s.accounts.length} note={`${s.accounts.filter((a) => a.role === 'Seller').length} sellers`} />
        <Kpi label="Orders" value={s.orders.length} />
        <Kpi label="Flagged reviews" value={flagged.length} tone={flagged.length ? '#ef4f6b' : undefined} />
        <Kpi label="Awaiting approval" value={pendingSellers.length + pendingProducts.length} />
      </div>
      <Panel title="Review moderation" actions={<AiBadge kind="rules" />} className="span-2">
        {flagged.length === 0 ? <p className="empty-inline">No reviews need attention.</p> : (
          <ul className="list-rows" data-flagged>{flagged.map(({ r, a }) => (
            <li key={r.id} className="list-rows__block"><div>
              <strong>{byId.get(r.product)?.name}</strong> · {r.customer} · {r.rating}★ <span className="status-tag" style={{ ['--tone' as string]: SENT_TONE[a.label] }}>{a.label} {a.score}</span>
              <p className="small" style={{ margin: '4px 0' }}>“{r.text}”</p>
              <p className="small muted" style={{ margin: 0 }}>{a.flag ? <span className="field-error">Flag: {a.flag}</span> : 'Negative review: check it is genuine before keeping it'}</p></div>
              <div className="btn-row"><button className="btn btn--sm btn--danger" onClick={() => moderate(r.id, 'removed')} data-remove={r.id}><LuX aria-hidden="true" /> Remove</button>
                <button className="btn btn--sm btn--ghost" onClick={() => moderate(r.id, 'kept')}><LuCheck aria-hidden="true" /> Keep</button></div></li>))}</ul>
        )}
        <HumanReview>The AI only flags reviews. An administrator decides whether a review is removed; honest negative reviews should be kept.</HumanReview>
      </Panel>
      <Panel title="Approvals">
        <ul className="list-rows">
          {pendingSellers.map((a) => <li key={a.id}><span>Seller: <strong>{a.shop}</strong><br /><span className="small muted">{a.name}</span></span><button className="btn btn--sm btn--primary" onClick={() => approveSeller(a.id)} data-approve-seller>Approve</button></li>)}
          {pendingProducts.map((p) => <li key={p.id}><span>Product: <strong>{p.name}</strong><br /><span className="small muted">{p.seller} · {ghs(p.price)}</span></span><button className="btn btn--sm btn--primary" onClick={() => approveProduct(p.id)} data-approve-product={p.id}>Approve</button></li>)}
          {!pendingSellers.length && !pendingProducts.length && <li className="empty-inline">Nothing waiting.</li>}
        </ul>
      </Panel>
      <Panel title="Users">
        <ul className="list-rows">{s.accounts.map((a) => <li key={a.id}><span>{a.name}<br /><span className="small muted">{a.role}{a.shop ? ` · ${a.shop}` : ''}</span></span><span className="status-tag" style={{ ['--tone' as string]: a.status === 'active' ? '#3fbf7f' : '#f2a03d' }}>{a.status}</span></li>)}</ul>
      </Panel>
      <Panel title="Revenue by category (GHS thousands, Jan–Jun)" actions={<button className="btn btn--sm btn--ghost" onClick={report}><LuFileDown aria-hidden="true" /> Sales report (CSV)</button>} className="span-2">
        <BarChart data={revenueByCat} label="Revenue by category" unit="k" />
      </Panel>
      <Panel title="Audit log" className="span-2"><AuditLog entries={s.audit} /></Panel>
    </div>
  );
};
