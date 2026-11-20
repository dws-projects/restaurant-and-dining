import { useEffect, useState } from 'react';
import { useApp } from '../store.jsx';
import { api } from '../api.js';
import { fmt, tl, ORD, TL, TD, isLive } from '../util.js';
import { Art, Tag, Stars, Bill, MobileHeader, DesktopNav, BottomNav, CartBar, TopBar, MenuCard, CartPanel, Slot, LogoImg, bannerBg } from '../components/Parts.jsx';
import Icon from '../components/Icon.jsx';

const lines = (o, mi) => o.items.map((i) => mi(i.id).n + ' × ' + i.q).join(', ');

/* ============================== HOME ============================== */
export function Home() {
  const { cfg, R, S, set, go, mi, bk, order, toast, reach } = useApp();
  const o = S.oi ? order : null;
  const cats = [['Featured', 'All', 11], ['Snacks', 'Snacks', 4], ['Mains', 'Mains', 10], ['Drinks', 'Drinks', 2], ['Bakery', 'Bakery', 8], ['Desserts', 'Desserts', 13]];
  const heroBg = bannerBg(cfg, 'hero-bg', 'rgba(8,40,30,.62)');
  const offerBg = [1, 2, 3].map((n) => bannerBg(cfg, 'offer-' + n, 'rgba(0,0,0,.45)'));
  const openCat = (c) => {
    set('cat', c);
    go('menu');
  };
  return (
    <>
      <MobileHeader search />
      <div className="wrap pg">
        <section className="hero" style={heroBg}>
          <div>
            <span className="eyb">{R.a} · Open {R.h}</span>
            <h1 className="serif" style={{ marginTop: 8 }}>Every table,<br />a better experience.</h1>
            <p>Reserve your table, order from your seat and pay in a tap.</p>
            <div className="hb">
              <button className="b gold lg" onClick={() => go('book')}>Reserve a table</button>
              <button className="b ghost lg" onClick={() => go('menu')}>View menu</button>
            </div>
          </div>
          <div className="hart">
            {[11, 5, 13].map((i, k) => (
              <div className={'ha h' + k} key={i}><Slot name={'hero-' + (k + 1)} m={mi(i)} /></div>
            ))}
          </div>
        </section>

        {isLive(bk) && (
          <div className="bc">
            <div>
              <small>Your table</small>
              <b>{bk.tbl} · {tl(bk.t)} · {bk.g} guests</b>
              <small>{bk.st}</small>
            </div>
            {['Pending', 'Confirmed'].includes(bk.st) ? (
              <button className="b gold lg" onClick={reach}>I’ve reached</button>
            ) : o ? (
              <button className="b gold lg" onClick={() => go('paid')}>Track order</button>
            ) : (
              <button className="b gold lg" onClick={() => go('menu')}>Open menu</button>
            )}
          </div>
        )}

        <h2 className="sec">What’s on your mind?</h2>
        <div className="cr">
          {cats.map((c) => (
            <button className="ci2" key={c[0]} onClick={() => openCat(c[1])}>
              <div className="cc"><Slot name={'cat-' + c[1].toLowerCase()} m={mi(c[2])} /></div>
              <span>{c[0]}</span>
            </button>
          ))}
        </div>

        <h2 className="sec">Offers for you</h2>
        <div className="of">
          <div className="oc o1" style={offerBg[0]}><b>10% off your bill</b><span>Use code WELCOME10 at checkout.</span><button className="b" onClick={() => go('menu')}>Order now</button></div>
          <div className="oc o2" style={offerBg[1]}><b>₹100 deposit, fully adjusted</b><span>Reserve a table and pay only the rest after your meal.</span><button className="b gold" onClick={() => go('book')}>Reserve</button></div>
          <div className="oc o3" style={offerBg[2]}><b>Dineora Rewards</b><span>Earn 1 point on every ₹10 you spend.</span><button className="b gold" onClick={() => toast('You joined Dineora Rewards!')}>Join now</button></div>
        </div>

        <div className="row sech">
          <h2 className="sec">Bestsellers</h2>
          <button className="lnk" onClick={() => openCat('All')}>See all →</button>
        </div>
        <div className="hz">{[10, 11, 5, 13, 2, 8, 9, 4].map((i) => <MenuCard key={i} m={mi(i)} />)}</div>

        <h2 className="sec" style={{ marginTop: 6 }}>How it works</h2>
        <div className="hw">
          <div><span className="n1">1</span><p><b>Reserve</b><span className="mut">Pick date, time, guests and your table.</span></p></div>
          <div><span className="n1">2</span><p><b>Reach</b><span className="mut">Tap “I’ve reached” when you arrive.</span></p></div>
          <div><span className="n1">3</span><p><b>Order and pay</b><span className="mut">Order from your seat and pay in a tap.</span></p></div>
        </div>
        <div className="ft">Dineora · {R.a} · Open {R.h}<br />Every Table, A Better Experience.</div>
      </div>
      <CartBar />
      <BottomNav />
    </>
  );
}

/* ============================== MENU ============================== */
export function Menu() {
  const { R, S, set, go, data, bk, canOrder } = useApp();
  const M = data.menu;
  const q = S.q.toLowerCase();
  const f = M.filter((m) => (!S.veg || m.v) && m.n.toLowerCase().includes(q));
  const cats = ORD.filter((c) => f.some((m) => m.cat === c));
  const show = S.cat === 'All' ? cats : cats.filter((c) => c === S.cat);
  const cl = ['All', ...ORD];
  const live = isLive(bk);
  return (
    <>
      <MobileHeader />
      <div className="wrap pg">
        <div className="rh">
          <div>
            <h1 className="serif">{R.n}</h1>
            <p>Indian · Cafe · Bakery</p>
            <p>{R.a} · Open {R.h}</p>
          </div>
          <div className="rbg"><span className="rb big">★ 4.6</span><small>1.2K ratings</small></div>
        </div>
        <div className="oc2">
          <span>10% off with WELCOME10</span>
          <span>₹100 table deposit is adjusted in your bill</span>
          <span>Pay online or at the counter</span>
        </div>
        {!canOrder && (
          <div className="lock">
            Browse freely. Ordering opens when you reach the restaurant.{' '}
            <button className="lnk" onClick={() => go(live ? 'home' : 'book')}>{live ? 'Go to Home →' : 'Reserve a table →'}</button>
          </div>
        )}
        <div className="ml">
          <aside className="cl">
            {cl.map((c) => (
              <button key={c} className={S.cat === c ? 'on' : ''} onClick={() => set('cat', c)}>
                {c}<span>{c === 'All' ? M.length : M.filter((m) => m.cat === c).length}</span>
              </button>
            ))}
          </aside>
          <div>
            <div className="mtool">
              <div className="sb sm">
                <span><Icon n="search" s={18} /></span>
                <input value={S.q} onChange={(e) => set('q', e.target.value)} placeholder="Search in menu" aria-label="Search in menu" />
              </div>
              <label className="vt"><input type="checkbox" checked={!!S.veg} onChange={(e) => set('veg', e.target.checked ? 1 : 0)} /> Veg only</label>
            </div>
            <div className="chips sc mob">
              {cl.map((c) => (
                <button key={c} className={'chip' + (S.cat === c ? ' on' : '')} onClick={() => set('cat', c)}>{c}</button>
              ))}
            </div>
            {show.length ? (
              show.map((c) => (
                <div key={c}>
                  <h3 className="sc2">{c}<span>{f.filter((m) => m.cat === c).length} items</span></h3>
                  <div className="mg">{f.filter((m) => m.cat === c).map((m) => <MenuCard key={m.id} m={m} />)}</div>
                </div>
              ))
            ) : (
              <div className="emp">
                <p><b>No dishes match</b></p>
                <p className="mut">Clear the search or turn off Veg only.</p>
              </div>
            )}
          </div>
          <CartPanel />
        </div>
      </div>
      <CartBar />
      <BottomNav />
    </>
  );
}

/* ============================== RESERVE ============================== */
export function Book() {
  const { R, S, set, go, dates, mi, data, cfg } = useApp();
  const d = dates.find((x) => x.v === S.rd);
  const mine = data.reservations;
  const pick = () => {
    set('rtb', '');
    go('tables');
  };
  return (
    <>
      <DesktopNav />
      <TopBar title="Reserve a table" back="home" sub={`${R.n} · ${R.a}`} />
      <div className="wrap pg">
        <div className="bk">
          <div className="stack">
            <div className="card">
              <h3>1. Select date</h3>
              <div className="dts">
                {dates.map((x) => (
                  <button key={x.v} className={'dc' + (S.rd === x.v ? ' on' : '')} onClick={() => set('rd', x.v)}>{x.w}<b>{x.n}</b>{x.m}</button>
                ))}
              </div>
            </div>
            <div className="card">
              <h3>2. Select time</h3>
              <div className="chips">
                {cfg.slots.map((t) => (
                  <button key={t} className={'chip' + (S.rt === t ? ' on' : '')} onClick={() => set('rt', t)}>{tl(t)}</button>
                ))}
              </div>
            </div>
            <div className="card">
              <h3>3. How many guests?</h3>
              <div className="gs">
                <button onClick={() => set('rg', Math.max(1, S.rg - 1))} aria-label="Fewer guests">−</button>
                <b>{S.rg}</b>
                <button onClick={() => set('rg', Math.min(8, S.rg + 1))} aria-label="More guests">+</button>
                <span className="mut">guests</span>
              </div>
            </div>
          </div>
          <div className="sum card">
            <div className="bn1"><Slot name="reserve" m={mi(11)} /></div>
            <h3>{R.n}</h3>
            <dl>
              <div><dt>Date</dt><dd>{d.w}, {d.n} {d.m}</dd></div>
              <div><dt>Time</dt><dd>{tl(S.rt)}</dd></div>
              <div><dt>Guests</dt><dd>{S.rg}</dd></div>
            </dl>
            <button className="b wide" style={{ marginTop: 12 }} onClick={pick}>Select table</button>
          </div>
        </div>

        <h2 className="sec">My bookings</h2>
        {mine.length ? (
          <div className="grid cols">
            {mine.map((b) => (
              <div className="card row" key={b.id}>
                <span><b>{b.id}</b><div className="mut">{b.d} · {tl(b.t)} · {b.g} guests · {b.tbl}</div></span>
                <Tag s={b.st} />
              </div>
            ))}
          </div>
        ) : (
          <p className="mut">No bookings yet. Your reservations will show up here.</p>
        )}
      </div>
      <div className="bar mo">
        <div className="wrap">
          <div><b>{d.w}, {d.n} {d.m}</b><div className="mut">{tl(S.rt)} · {S.rg} guests</div></div>
          <button className="b" onClick={pick}>Select table</button>
        </div>
      </div>
    </>
  );
}

/* ============================== TABLES ============================== */
function TableSvg({ cap, id }) {
  const r = cap > 4 ? 30 : cap > 2 ? 24 : 18;
  const q = r + 13;
  const chairs = [];
  for (let i = 0; i < cap; i++) {
    const a = (i / cap) * 6.283 - 1.571;
    chairs.push(<circle key={i} cx={(50 + q * Math.cos(a)).toFixed(1)} cy={(50 + q * Math.sin(a)).toFixed(1)} r="6.5" className="ch" />);
  }
  return (
    <svg viewBox="0 0 100 100" width="92" height="92" aria-hidden="true">
      {chairs}
      <circle cx="50" cy="50" r={r} className="tbl" />
      <text x="50" y="55" textAnchor="middle" className="tx">{id}</text>
    </svg>
  );
}

export function Tables() {
  const { S, set, dates, cfg, book, busy } = useApp();
  const [booked, setBooked] = useState([]);
  const d = dates.find((x) => x.v === S.rd);

  // which tables are already taken for the chosen date and time
  useEffect(() => {
    let live = true;
    const load = () =>
      api
        .get(`/availability?date=${S.rd}&time=${S.rt}`)
        .then((r) => live && setBooked(r.booked))
        .catch(() => {});
    load();
    const id = setInterval(load, 5000);
    return () => {
      live = false;
      clearInterval(id);
    };
  }, [S.rd, S.rt]);

  // if the table the person selected just got taken, clear it
  useEffect(() => {
    if (S.rtb && booked.includes(S.rtb)) set('rtb', '');
  }, [booked]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <DesktopNav />
      <TopBar title="Pick your table" back="book" sub={`${d.w}, ${d.n} ${d.m} · ${tl(S.rt)} · ${S.rg} guests`} />
      <div className="wrap n pg">
        <div className="lgd">
          <span><i style={{ background: 'var(--ok)', opacity: 0.4 }}></i>Available</span>
          <span><i style={{ background: 'var(--ok)' }}></i>Selected</span>
          <span><i style={{ background: 'var(--line)' }}></i>Booked or too small</span>
        </div>
        <div className="floor">
          {cfg.tables.map((t) => {
            const bk = booked.includes(t[0]);
            const sm = t[1] < S.rg;
            const off = bk || sm;
            return (
              <button key={t[0]} className={'tt' + (S.rtb === t[0] ? ' sel' : '') + (off ? ' off' : '')} disabled={off} onClick={() => set('rtb', t[0])} aria-label={`Table ${t[0]}, ${t[1]} seats`}>
                <TableSvg cap={t[1]} id={t[0]} />
                <small>{bk ? 'Booked' : sm ? 'Too small' : t[1] + ' seats'}</small>
              </button>
            );
          })}
        </div>
        <p className="mut">A refundable ₹100 deposit confirms your booking. It is deducted from your final bill.</p>
      </div>
      <div className="bar">
        <div className="wrap n">
          <div><b>{S.rtb ? 'Table ' + S.rtb : 'No table selected'}</b><div className="mut">Deposit ₹100</div></div>
          <button className="b" onClick={book} disabled={!S.rtb || busy}>Pay ₹100 and confirm</button>
        </div>
      </div>
    </>
  );
}

/* ============================== BOOKING CONFIRMED ============================== */
// a small deterministic pattern that looks like a QR code (display only)
function Qr({ id }) {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const rects = [];
  for (let y = 0; y < 11; y++)
    for (let x = 0; x < 11; x++) {
      h = (h * 1103515245 + 12345) >>> 0;
      if ((x < 3 && y < 3) || (x > 7 && y < 3) || (x < 3 && y > 7) || (h >> 16) & 1) rects.push(<rect key={x + '-' + y} x={x * 6} y={y * 6} width="6" height="6" />);
    }
  return (
    <svg viewBox="0 0 66 66" width="84" height="84" fill="currentColor" role="img" aria-label="Booking code">
      {rects}
    </svg>
  );
}

export function Ok() {
  const { R, bk, go, reach, cancelBooking } = useApp();
  useEffect(() => {
    if (!bk) go('home');
  }, [bk, go]);
  if (!bk) return null;
  const f = (l, v) => (
    <div><small>{l}</small><b>{v}</b></div>
  );
  const canAct = ['Pending', 'Confirmed'].includes(bk.st);
  return (
    <>
      <DesktopNav />
      <TopBar title="Booking confirmed" back="home" />
      <div className="wrap n pg">
        <div className="ctr">
          <div className="ok-c">✓</div>
          <p className="mut" style={{ marginBottom: 14 }}>Show this at the restaurant. We will remind you by SMS.</p>
        </div>
        <div className="ticket">
          <div className="tk row"><b>{R.n}</b><span>{bk.id}</span></div>
          <div className="tkb">
            {f('Date', bk.d)}
            {f('Time', tl(bk.t))}
            {f('Guests', bk.g)}
            {f('Table', bk.tbl)}
            {f('Deposit paid', '₹' + bk.dep)}
            {f('Status', bk.st === 'Pending' ? 'Awaiting confirmation' : bk.st)}
          </div>
          <div className="tq"><span className="mut">Scan at the front desk</span><Qr id={bk.id} /></div>
        </div>
        {canAct && (
          <div className="card stack" style={{ marginTop: 14 }}>
            <h3>Reached the restaurant?</h3>
            <p className="mut">Tap Reach when you arrive. The front desk is alerted and ordering opens.</p>
            <button className="b wide" onClick={reach}>I’ve reached the restaurant</button>
            <button className="b r wide" onClick={cancelBooking}>Cancel booking</button>
          </div>
        )}
      </div>
    </>
  );
}

/* ============================== CART ============================== */
export function Cart() {
  const { R, S, set, go, mi, addQ, T, canOrder, bk, payNow, busy } = useApp();
  const ids = Object.keys(S.cart);
  if (!ids.length)
    return (
      <>
        <DesktopNav />
        <TopBar title="Your cart" back="menu" />
        <div className="wrap n pg">
          <div className="card ctr stack">
            <div className="emp">
              <Icon n="cart" s={48} />
              <p><b>Your cart is empty</b></p>
              <p className="mut">Add dishes from the menu to get started.</p>
            </div>
            <button className="b" onClick={() => go('menu')}>Browse the menu</button>
          </div>
        </div>
      </>
    );
  return (
    <>
      <DesktopNav />
      <TopBar title="Your bill" back="menu" sub={canOrder ? `${R.n} · Table ${bk.tbl}` : ''} />
      <div className="wrap pg">
        {!canOrder && <div className="lock">Reach the restaurant first. Ordering opens after you tap “I’ve reached” on Home.</div>}
        <div className="cg">
          <div className="card ga">
            <h3>Items</h3>
            {ids.map((i) => (
              <div className="item" key={i}>
                <span>{mi(i).n}<div className="mut">{fmt(mi(i).p)} each</div></span>
                <div className="qty">
                  <button onClick={() => addQ(i, -1)} aria-label="Remove one">−</button>
                  {S.cart[i]}
                  <button onClick={() => addQ(i, 1)} aria-label="Add one">+</button>
                </div>
              </div>
            ))}
          </div>
          <div className="card stack gb">
            <h3>Bill details</h3>
            <input placeholder="Special instructions (less spicy, no onion)" value={S.note} onChange={(e) => set('note', e.target.value)} aria-label="Special instructions" maxLength={200} />
            <input placeholder="Coupon code (try WELCOME10)" value={S.cp} onChange={(e) => set('cp', e.target.value)} aria-label="Coupon" />
            <Bill T={T} />
          </div>
          <div className="gc">
            <h3 style={{ marginBottom: 8 }}>Payment method</h3>
            <div className="stack">
              {[['upi', 'UPI', 'GPay, PhonePe, Paytm'], ['card', 'Card', 'Credit or debit card'], ['cash', 'Pay at counter', 'Pay after your meal']].map((p) => (
                <button key={p[0]} className={'pm' + (S.pay === p[0] ? ' on' : '')} onClick={() => set('pay', p[0])}>
                  <div><b>{p[1]}</b><div className="mut">{p[2]}</div></div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="bar">
        <div className="wrap">
          <div><b>{fmt(T.total - T.dep)}</b><div className="mut">Amount to pay</div></div>
          <button className="b" onClick={payNow} disabled={busy}>{S.pay === 'cash' ? 'Place order' : 'Pay now'}</button>
        </div>
      </div>
    </>
  );
}

/* ============================== ORDER TRACKING ============================== */
export function Paid() {
  const { order: o, mi, go } = useApp();
  useEffect(() => {
    if (!o) go('home');
  }, [o, go]);
  if (!o) return null;
  const i = TL.indexOf(o.st);
  return (
    <>
      <DesktopNav />
      <TopBar title={o.paid ? 'Payment successful' : 'Order placed'} back="home" sub={`Order ${o.id} · Table ${o.tbl}`} />
      <div className="wrap pg">
        <div className="twoc">
          <div className="card">
            <h3>Order status</h3>
            <p style={{ margin: '4px 0 10px' }}><b>Ready in about {o.eta[0]}–{o.eta[1]} minutes</b></p>
            <div className="tl">
              {TL.map((s, k) => (
                <div key={s} className={k < i ? 'd' : k === i ? 'c' : ''}><i></i><span>{TD[s]}</span></div>
              ))}
            </div>
            <p className="mut" style={{ marginTop: 10 }}>{lines(o, mi)}</p>
            {o.note ? <div className="note" style={{ marginTop: 8 }}>{o.note}</div> : null}
          </div>
          <div className="card">
            <h3>Invoice</h3>
            <Bill T={o.T} />
            <p className="mut" style={{ marginTop: 8 }}>Payment: {{ upi: 'UPI', card: 'Card', cash: 'at the counter after your meal' }[o.pay]}</p>
          </div>
        </div>
      </div>
      <div className="bar">
        <div className="wrap">
          <div className="mut">Enjoy your meal</div>
          <button className="b" onClick={() => go('fb')}>Give feedback</button>
        </div>
      </div>
    </>
  );
}

/* ============================== FEEDBACK ============================== */
export function Feedback() {
  const { S, set, submitFeedback, order, go } = useApp();
  useEffect(() => {
    if (!order) go('home');
  }, [order, go]);
  return (
    <>
      <DesktopNav />
      <TopBar title="Your feedback" back="paid" />
      <div className="wrap n pg">
        <div className="card stack ctr">
          <h2 className="serif" style={{ fontSize: 30 }}>How was your visit?</h2>
          <div><b>Food</b><Stars value={S.fbf} onChange={(n) => set('fbf', n)} /></div>
          <div><b>Service and ambience</b><Stars value={S.fbr} onChange={(n) => set('fbr', n)} /></div>
          <textarea rows={3} placeholder="Tell us more (optional)" value={S.fbt} onChange={(e) => set('fbt', e.target.value)} maxLength={500} />
          <button className="b wide" onClick={submitFeedback}>Submit feedback</button>
        </div>
      </div>
    </>
  );
}

export function Thanks() {
  const { user, again } = useApp();
  const first = (user.name || '').split(' ')[0];
  return (
    <>
      <DesktopNav />
      <div className="wrap n pg" style={{ paddingTop: 40 }}>
        <div className="card ctr stack" style={{ padding: '36px 18px' }}>
          <div className="lgm" style={{ margin: '0 auto' }}><LogoImg /></div>
          <h1 className="serif">Thank you, {first}!</h1>
          <p className="mut">We hope you loved your meal. Your feedback helps us serve you better.</p>
          <div className="hello">Welcome back anytime. Your next table is just a tap away.</div>
          <button className="b wide" onClick={again}>Back to home</button>
        </div>
      </div>
    </>
  );
}

/* ============================== PROFILE ============================== */
export function Profile() {
  const { user, data, mi, logout } = useApp();
  const my = data.orders;
  return (
    <>
      <MobileHeader />
      <div className="wrap n pg">
        <div className="card ctr stack">
          <div style={{ width: 68, height: 68, borderRadius: '50%', background: 'var(--pri)', color: 'var(--onpri)', display: 'grid', placeItems: 'center', font: '700 28px Figtree,sans-serif', margin: '0 auto' }}>
            {(user.name || 'G')[0].toUpperCase()}
          </div>
          <h3>{user.name}</h3>
          <div className="mut">+91 {user.mobile} · {data.visits || 0} visits</div>
        </div>
        <h2 className="sec">My orders</h2>
        {my.length ? (
          my.map((o) => (
            <div className="card row" style={{ marginBottom: 10 }} key={o.id}>
              <span><b>{o.id}</b><div className="mut">{lines(o, mi)}</div></span>
              <span><b>{fmt(o.T.total)}</b><br /><Tag s={o.st} /></span>
            </div>
          ))
        ) : (
          <p className="mut">No orders yet.</p>
        )}
        <button className="b r wide" style={{ marginTop: 14 }} onClick={logout}>Log out</button>
      </div>
      <BottomNav />
    </>
  );
}
