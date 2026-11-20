import { useApp } from '../store.jsx';
import { fmt, OPEN } from '../util.js';
import { LogoImg } from '../components/Parts.jsx';

export function StaffShell({ children }) {
  const { user, logout } = useApp();
  return (
    <>
      <header className="stf">
        <div className="wrap">
          <div className="lgm"><LogoImg /></div>
          <span className="rl">{user.name}</span>
          <span className="sp"></span>
          <button className="b" onClick={logout}>Log out</button>
        </div>
      </header>
      <div className="wrap pg">{children}</div>
    </>
  );
}

/* ============================== KITCHEN ============================== */
export function Kitchen() {
  const { data, mi, advOrder, delayOrder } = useApp();
  const os = data.orders.filter((o) => OPEN.includes(o.st)).slice().reverse(); // oldest first
  const nx = { Placed: ['Accept', 'Accepted'], Accepted: ['Start preparing', 'Preparing'], Preparing: ['Mark ready', 'Ready'] };
  return (
    <>
      <h2>Kitchen display</h2>
      <p className="mut">New orders arrive here automatically. {os.length} in progress.</p>
      <div className="grid cols">
        {os.length ? (
          os.map((o) => (
            <div className="card stack" key={o.id}>
              <div className="row"><h3>{o.id}</h3><span className="tag w">{o.st}</span></div>
              <div className="mut">Table {o.tbl} · ETA {o.eta[0]}–{o.eta[1]} min</div>
              {o.items.map((i) => (
                <div key={i.id}><b>{i.q} ×</b> {mi(i.id).n}</div>
              ))}
              {o.note ? <div className="note">{o.note}</div> : null}
              <div className="row">
                <button className="b" onClick={() => advOrder(o.id, nx[o.st][1])}>{nx[o.st][0]}</button>
                <button className="b g" onClick={() => delayOrder(o.id)}>Delay +10 min</button>
              </div>
            </div>
          ))
        ) : (
          <div className="card"><p className="mut">No active orders. New orders appear here when customers place them.</p></div>
        )}
      </div>
    </>
  );
}

/* ============================== FRONT DESK ============================== */
export function Desk() {
  const { data, cfg, advOrder, resStatus } = useApp();
  const bs = data.reservations;
  const ready = data.orders.filter((o) => o.st === 'Ready');
  const nx = {
    Pending: [['Confirm', 'Confirmed', 'ok'], ['Reject', 'Rejected', 'r']],
    Confirmed: [['Arrived', 'Arrived', 'b'], ['No-show', 'No-show', 'r']],
    Arrived: [['Seat guests', 'Seated', 'b']],
    Seated: [['Free table', 'Completed', 'g']],
  };
  const tstat = (n) => {
    const b = bs.find((x) => x.tbl === n && x.d === cfg.today && ['Pending', 'Confirmed', 'Arrived', 'Seated'].includes(x.st));
    return b ? (b.st === 'Seated' ? 'Occupied' : 'Reserved') : 'Available';
  };
  return (
    <>
      <h2>Front desk and service</h2>
      <div className="card">
        <h3>Tables today</h3>
        <div className="tb">
          {cfg.tables.map((t) => (
            <div key={t[0]} className={tstat(t[0])}>
              <b>{t[0]}</b>
              <div className="mut" style={{ color: 'inherit' }}>{t[1]} seats</div>
              {tstat(t[0])}
            </div>
          ))}
        </div>
      </div>
      <div className="grid two" style={{ marginTop: 16 }}>
        <div className="card">
          <h3>Reservations</h3>
          {bs.length ? (
            bs.map((b) => (
              <div className="item" key={b.id}>
                <span>
                  <b>{b.id}</b> · {b.d} {b.t} · {b.g} guests · {b.tbl} <span className="tag">{b.st}</span>
                </span>
                <span>
                  {(nx[b.st] || []).map((a) => (
                    <button key={a[1]} className={'b ' + (a[2] === 'b' ? '' : a[2])} onClick={() => resStatus(b.id, a[1])}>{a[0]}</button>
                  ))}
                </span>
              </div>
            ))
          ) : (
            <p className="mut">No reservations yet.</p>
          )}
        </div>
        <div className="card">
          <h3>Ready to serve</h3>
          {ready.length ? (
            ready.map((o) => (
              <div className="item" key={o.id}>
                <span><b>{o.id}</b> · Table {o.tbl}</span>
                <button className="b ok" onClick={() => advOrder(o.id, 'Completed')}>Mark served</button>
              </div>
            ))
          ) : (
            <p className="mut">Nothing waiting. Ready orders show up here.</p>
          )}
        </div>
      </div>
    </>
  );
}

/* ============================== ADMIN ============================== */
export function Admin() {
  const { data, R, mi, toggleMenu, removeReview } = useApp();
  const os = data.orders;
  const live = os.filter((o) => o.st !== 'Cancelled');
  const rev = live.reduce((a, o) => a + o.T.total, 0);
  const cnt = {};
  live.forEach((o) => o.items.forEach((i) => (cnt[i.id] = (cnt[i.id] || 0) + i.q)));
  const best = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const reviews = data.reviews.filter((v) => v.ok);
  const stat = (l, v) => (
    <div className="card" key={l}><div className="stat">{v}</div><div className="mut">{l}</div></div>
  );
  return (
    <>
      <h2>Super admin dashboard</h2>
      <div className="grid cols" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))' }}>
        {stat('Orders', os.length)}
        {stat('Sales today', fmt(rev))}
        {stat('Pending orders', os.filter((o) => OPEN.includes(o.st)).length)}
        {stat('Completed', os.filter((o) => o.st === 'Completed').length)}
        {stat('Cancelled', os.filter((o) => o.st === 'Cancelled').length)}
        {stat('Pending reservations', data.reservations.filter((b) => b.st === 'Pending').length)}
      </div>
      <div className="grid two" style={{ marginTop: 16 }}>
        <div className="stack">
          <div className="card">
            <h3>Restaurant</h3>
            <div className="item">
              <span>
                <b>{R.n}</b> <span className={'tag ' + (R.s === 'Active' ? 'ok' : 'bad')}>{R.s}</span>
                <div className="mut">{os.length} orders · {fmt(rev)}</div>
              </span>
            </div>
          </div>
          <div className="card">
            <h3>All orders</h3>
            <div className="scroll">
              {os.length ? (
                <table>
                  <thead>
                    <tr><th>ID</th><th>Restaurant</th><th>Total</th><th>Payment</th><th>Status</th></tr>
                  </thead>
                  <tbody>
                    {os.map((o) => (
                      <tr key={o.id}>
                        <td>{o.id}</td><td>{R.n}</td><td>{fmt(o.T.total)}</td><td>{o.paid ? 'Paid' : 'Cash'}</td><td>{o.st}{o.ref ? ' · ' + o.ref : ''}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="mut">No orders yet. Place one from the Customer view.</p>
              )}
            </div>
          </div>
        </div>
        <div className="stack">
          <div className="card">
            <h3>Best sellers</h3>
            {best.length ? best.map((b) => (
              <div className="row" key={b[0]}><span>{mi(b[0]).n}</span><b>{b[1]}</b></div>
            )) : <p className="mut">Sales data shows up after the first order.</p>}
          </div>
          <div className="card">
            <h3>Menu availability</h3>
            {data.menu.map((m) => (
              <div className="row" key={m.id}>
                <span className="mut">{m.n}</span>
                <button className="b g" onClick={() => toggleMenu(m.id, !m.a)}>{m.a ? 'In stock' : 'Out of stock'}</button>
              </div>
            ))}
          </div>
          <div className="card">
            <h3>Reviews</h3>
            {reviews.length ? reviews.map((v) => (
              <div className="item" key={v.id}>
                <span>{v.f}★ food · {v.rr}★ {R.n}<div className="mut">{v.t || 'No comment'}</div></span>
                <button className="b r" onClick={() => removeReview(v.id)}>Remove</button>
              </div>
            )) : <p className="mut">No reviews yet.</p>}
          </div>
        </div>
      </div>
    </>
  );
}
