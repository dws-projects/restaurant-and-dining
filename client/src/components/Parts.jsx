import { useEffect, useState } from 'react';
import { art } from '../art.js';
import { fmt, rating, isLive } from '../util.js';
import { useApp } from '../store.jsx';
import Icon from './Icon.jsx';

/* Dish picture: the photo from images/menu/ if there is one, otherwise the built-in illustration */
export function Art({ m }) {
  const [bad, setBad] = useState(false);
  useEffect(() => setBad(false), [m.img]);
  if (m.img && !bad) return <img src={m.img} alt={m.n} loading="lazy" onError={() => setBad(true)} />;
  return <div style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: art(m) }} />;
}

/* Banner slot: the photo from images/banners/<name>.* if there is one, otherwise a dish picture */
export function Slot({ name, m }) {
  const { cfg } = useApp();
  const src = cfg.banners && cfg.banners[name];
  const [bad, setBad] = useState(false);
  useEffect(() => setBad(false), [src]);
  if (src && !bad) return <img src={src} alt="" onError={() => setBad(true)} />;
  return <Art m={m} />;
}

/* Background style for a wide banner (hero, offer cards). Empty if no photo was added. */
export function bannerBg(cfg, name, overlay) {
  const src = cfg.banners && cfg.banners[name];
  if (!src) return undefined;
  return { backgroundImage: `linear-gradient(${overlay}, ${overlay}), url("${src}")`, backgroundSize: 'cover', backgroundPosition: 'center' };
}

/* Logo: images/banners/logo-full.* or logo-mark.* if added, otherwise the default logo */
export function LogoImg({ kind = 'mark', alt = 'Dineora' }) {
  const { cfg } = useApp();
  const name = kind === 'full' ? 'logo-full' : 'logo-mark';
  const src = (cfg.banners && cfg.banners[name]) || (kind === 'full' ? '/logo-full.png' : '/logo-mark.png');
  return <img src={src} alt={alt} />;
}

export function Tag({ s }) {
  const c = ['Confirmed', 'Arrived', 'Seated', 'Completed'].includes(s) ? 'ok' : ['Rejected', 'Cancelled', 'No-show'].includes(s) ? 'bad' : 'w';
  return <span className={'tag ' + c}>{s}</span>;
}

export function Stars({ value, onChange }) {
  return (
    <div className="stars">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" className={value >= n ? 'on' : ''} onClick={() => onChange(n)} aria-label={n + ' stars'}>★</button>
      ))}
    </div>
  );
}

export function Bill({ T }) {
  return (
    <div className="tot">
      <div><span>Subtotal</span><span>{fmt(T.sub)}</span></div>
      {!!T.disc && <div><span>Coupon {T.cpn || 'WELCOME10'}</span><span>−{fmt(T.disc)}</span></div>}
      {!!T.svc && <div><span>Service charge 5%</span><span>{fmt(T.svc)}</span></div>}
      <div><span>GST 5%</span><span>{fmt(T.tax)}</span></div>
      {!!T.pts && <div><span>Reward points ({T.pts})</span><span>−{fmt(T.pts)}</span></div>}
      <div className="t"><span>Total</span><span>{fmt(T.total)}</span></div>
      {!!T.dep && (
        <>
          <div><span>Booking deposit paid</span><span>−{fmt(T.dep)}</span></div>
          <div className="t"><span>To pay</span><span>{fmt(T.total - T.dep)}</span></div>
        </>
      )}
    </div>
  );
}

/* Mobile header (with optional search) */
export function MobileHeader({ search }) {
  const { R, go, searchMenu } = useApp();
  const [q, setQ] = useState('');
  return (
    <div className="mh">
      <div className="mhr">
        <div className="lgm"><LogoImg /></div>
        <div className="mhl"><small>Dine at</small><b>{R.n}, {R.a}</b></div>
        <button className="ib" aria-label="Profile" onClick={() => go('profile')}><Icon n="user" /></button>
      </div>
      {search && (
        <div className="sb">
          <span><Icon n="search" s={18} /></span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder='Search "paneer", "chai"' aria-label="Search dishes" onKeyDown={(e) => e.key === 'Enter' && searchMenu(q)} />
        </div>
      )}
    </div>
  );
}

export function DesktopNav() {
  const { R, S, go, cartCount, searchMenu } = useApp();
  const [q, setQ] = useState('');
  return (
    <div className="dn">
      <div className="wrap dnw">
        <div className="lgm"><LogoImg /></div>
        <div className="locb"><small>Dine at</small><b>{R.n}, {R.a}</b></div>
        <div className="sb">
          <span><Icon n="search" s={18} /></span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder='Search "paneer", "chai"' aria-label="Search dishes" onKeyDown={(e) => e.key === 'Enter' && searchMenu(q)} />
        </div>
        <div className="dnl">
          {[['home', 'Home'], ['menu', 'Menu'], ['book', 'Reserve'], ['profile', 'Profile']].map((x) => (
            <button key={x[0]} className={S.cs === x[0] ? 'on' : ''} onClick={() => go(x[0])}>{x[1]}</button>
          ))}
        </div>
        <button className="dcart" onClick={() => go('cart')}>
          <Icon n="cart" s={20} />
          <span>Cart</span>
          {cartCount ? <i key={cartCount}>{cartCount}</i> : null}
        </button>
      </div>
    </div>
  );
}

export function BottomNav() {
  const { S, go, cartCount } = useApp();
  const items = [['home', 'Home', 'home'], ['menu', 'Menu', 'grid'], ['cart', '', 'cart'], ['book', 'Reserve', 'cal'], ['profile', 'Profile', 'user']];
  return (
    <div className="bn">
      {items.map((x) =>
        x[0] === 'cart' ? (
          <button key="cart" className="cb" onClick={() => go('cart')} aria-label="Cart">
            <Icon n="cart" s={27} />
            {cartCount ? <i key={cartCount}>{cartCount}</i> : null}
          </button>
        ) : (
          <button key={x[0]} className={S.cs === x[0] ? 'on' : ''} onClick={() => go(x[0])}>
            <Icon n={x[2]} />
            <span>{x[1]}</span>
          </button>
        ),
      )}
    </div>
  );
}

export function CartBar() {
  const { cartCount, T, go } = useApp();
  if (!cartCount) return null;
  return (
    <div className="cbar mob">
      <div className="wrap">
        <button onClick={() => go('cart')}>
          <span><b>{cartCount} item{cartCount > 1 ? 's' : ''}</b> · {fmt(T.sub)}</span>
          <span>View cart ›</span>
        </button>
      </div>
    </div>
  );
}

/* Top bar with a back button */
export function TopBar({ title, back, sub, wide }) {
  const { go } = useApp();
  return (
    <div className={'wrap' + (wide ? '' : ' n')}>
      <div className="tbr">
        <button className="ib" onClick={() => go(back)} aria-label="Back"><Icon n="back" /></button>
        <div>
          <h1 className="serif">{title}</h1>
          {sub ? <small>{sub}</small> : null}
        </div>
      </div>
    </div>
  );
}

export function MenuCard({ m }) {
  const { S, addQ, add } = useApp();
  const q = S.cart[m.id];
  return (
    <div className="mc">
      <div className="mi">
        <div className="ma">
          <Art m={m} />
          <span className="vm"><span className={'vd' + (m.v ? '' : ' nv')}></span></span>
          {m.id % 3 === 0 && <span className="bs">Bestseller</span>}
          {!m.a && <span className="so">Sold out</span>}
        </div>
        {!m.a ? null : q ? (
          <div className="st">
            <button onClick={() => addQ(m.id, -1)} aria-label="Remove one">−</button>
            <b>{q}</b>
            <button onClick={() => add(m.id, 1)} aria-label="Add one">+</button>
          </div>
        ) : (
          <button className="ad" onClick={() => add(m.id, 1)} aria-label={'Add ' + m.n}>ADD<i>+</i></button>
        )}
      </div>
      <div className="mb">
        <b className="nm">{m.n}</b>
        <div className="mr"><span className="rb">★ {rating(m)}</span><span>{m.t + 8} min</span></div>
        <p>{m.d}</p>
        <b className="pr">{fmt(m.p)}</b>
      </div>
    </div>
  );
}

export function CartPanel() {
  const { S, mi, addQ, add, T, go, canOrder, bk } = useApp();
  const ids = Object.keys(S.cart);
  return (
    <aside className="cp">
      <div className="card">
        <div className="cph">
          <h3>Your order</h3>
          {canOrder && <span className="tag ok">Table {bk.tbl}</span>}
        </div>
        {ids.length ? (
          <>
            {ids.map((i) => (
              <div className="ci" key={i}>
                <span>{mi(i).n}</span>
                <div className="st">
                  <button onClick={() => addQ(i, -1)} aria-label="Remove one">−</button>
                  <b>{S.cart[i]}</b>
                  <button onClick={() => add(i, 1)} aria-label="Add one">+</button>
                </div>
                <b>{fmt(mi(i).p * S.cart[i])}</b>
              </div>
            ))}
            <div className="tot" style={{ margin: '10px 0' }}>
              <div className="t"><span>Subtotal</span><span>{fmt(T.sub)}</span></div>
            </div>
            <button className="b wide" onClick={() => go('cart')}>Checkout</button>
          </>
        ) : (
          <div className="emp">
            <Icon n="cart" s={44} />
            <p><b>Your cart is empty</b></p>
            <p className="mut">Add dishes from the menu to place an order.</p>
          </div>
        )}
      </div>
    </aside>
  );
}

export { isLive };

/* Voucher / coupon ticket. `action` is an optional button node. */
export function Ticket({ o, action, mine }) {
  const big = o.type === 'pct' ? o.value + '%' : '₹' + o.value;
  return (
    <div className={'vt2' + (mine ? ' mine' : '')}>
      <div className="vtl"><b>{big}</b><small>OFF</small></div>
      <div className="vtr">
        <b>{o.title}</b>
        <span className="mut">{o.desc}{mine && o.exp ? ` · valid ${Math.max(1, Math.ceil((o.exp - Date.now()) / 86400000))} days` : ''}</span>
        <code>{o.code}</code>
      </div>
      {action}
    </div>
  );
}
