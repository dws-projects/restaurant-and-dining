import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api, getToken, setToken } from './api.js';
import { buildDates, calcTotals, findOffer, isLive } from './util.js';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

const ORDER_TXT = { Accepted: 'accepted by the kitchen', Preparing: 'is being prepared', Ready: 'is ready', Completed: 'served' };

/* Loads the public config first (restaurant, tables, menu), then mounts the real store. */
export function AppProvider({ children }) {
  const [cfg, setCfg] = useState(null);
  const [err, setErr] = useState('');

  const load = useCallback(() => {
    setErr('');
    api
      .get('/config')
      .then(setCfg)
      .catch((e) => setErr(e.message));
  }, []);
  useEffect(load, [load]);

  if (err)
    return (
      <div className="wrap n pg" style={{ paddingTop: 60, textAlign: 'center' }}>
        <div className="card stack">
          <h3>Can’t reach the server</h3>
          <p className="mut">{err}</p>
          <button className="b" onClick={load}>Try again</button>
        </div>
      </div>
    );
  if (!cfg) return null;
  return <Store cfg={cfg}>{children}</Store>;
}

function initialUi(cfg) {
  return {
    cs: 'home', cat: 'All', q: '', veg: 0, cart: {}, pay: 'upi', cp: '', cpIn: '', pts: 0, rw: null, note: '',
    rd: cfg.today, rt: '19:00', rg: 2, rtb: '', bk: null, oi: null, fbf: 5, fbr: 5, fbt: '',
  };
}

function Store({ cfg, children }) {
  const R = cfg.restaurant;
  const [S, setS] = useState(() => initialUi(cfg));
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(!!getToken());
  const [busy, setBusy] = useState(false);
  const [data, setData] = useState({ menu: cfg.menu, reservations: [], orders: [], reviews: [], visits: 0, wallet: { points: 0, vouchers: [] } });
  const [toastState, setToastState] = useState({ m: '', on: false });
  const timer = useRef();
  const prev = useRef(null);
  const lastJson = useRef('');
  const userRef = useRef(null);
  userRef.current = user;

  const set = useCallback((k, v) => setS((s) => ({ ...s, [k]: v })), []);
  const go = useCallback((cs) => setS((s) => ({ ...s, cs })), []);
  const toast = useCallback((m) => {
    setToastState({ m, on: true });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToastState((t) => ({ ...t, on: false })), 2800);
  }, []);

  const dates = useMemo(() => buildDates(cfg.today), [cfg.today]);
  const menuMap = useMemo(() => new Map(data.menu.map((m) => [m.id, m])), [data.menu]);
  const mi = useCallback((id) => menuMap.get(Number(id)), [menuMap]);

  /* ---------- session ---------- */
  const resetAll = useCallback(() => {
    setToken(null);
    setUser(null);
    setS(initialUi(cfg));
    setData({ menu: cfg.menu, reservations: [], orders: [], reviews: [], visits: 0, wallet: { points: 0, vouchers: [] } });
    prev.current = null;
    lastJson.current = '';
  }, [cfg]);

  // silent = true: just sync, don't toast status changes (used right after the person's own action)
  const refresh = useCallback(
    async (silent) => {
      if (!getToken()) return;
      try {
        const d = await api.get('/state');
        const j = JSON.stringify(d);
        if (j === lastJson.current) return;
        lastJson.current = j;
        const old = prev.current;
        prev.current = d;
        setData(d);
        if (!silent && old && userRef.current && userRef.current.role === 'c') {
          for (const o of d.orders) {
            const p = old.orders.find((x) => x.id === o.id);
            if (p && p.st !== o.st && ORDER_TXT[o.st]) toast(`Order ${o.id} ${ORDER_TXT[o.st]}`);
          }
          for (const b of d.reservations) {
            const p = old.reservations.find((x) => x.id === b.id);
            if (p && p.st !== b.st) toast(`Booking ${b.id} is ${b.st.toLowerCase()}`);
          }
        }
      } catch (e) {
        if (e.status === 401) resetAll();
      }
    },
    [resetAll, toast],
  );

  // restore the session after a page reload
  useEffect(() => {
    if (!getToken()) return;
    api
      .get('/me')
      .then(async (r) => {
        setUser(r.user);
        userRef.current = r.user;
        await refresh(true);
      })
      .catch(() => setToken(null))
      .finally(() => setBooting(false));
  }, [refresh]);

  // keep everything live: kitchen sees new orders, customers see status changes
  useEffect(() => {
    if (!user) return undefined;
    const tick = () => {
      if (!document.hidden) refresh(false);
    };
    const id = setInterval(tick, 4000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [user, refresh]);

  // runs an API call, shows the error as a toast and returns null on failure
  const run = useCallback(
    async (fn) => {
      try {
        return await fn();
      } catch (e) {
        toast(e.message);
        if (e.status === 401) resetAll();
        return null;
      }
    },
    [toast, resetAll],
  );

  const afterLogin = async (res) => {
    setToken(res.token);
    prev.current = null;
    lastJson.current = '';
    setS(initialUi(cfg));
    setUser(res.user);
    userRef.current = res.user;
    await refresh(true);
  };

  /* ---------- auth actions ---------- */
  const sendOtp = async (name, mobile) => {
    if (!/^\d{10}$/.test(mobile)) {
      toast('Enter a valid 10-digit mobile number.');
      return false;
    }
    const r = await run(() => api.post('/auth/otp', { name, mobile }));
    if (r) toast('OTP sent to +91 ' + mobile + ' (demo OTP: 1234)');
    return !!r;
  };
  const verifyOtp = async (name, mobile, otp) => {
    const r = await run(() => api.post('/auth/verify', { name, mobile, otp }));
    if (r) await afterLogin(r);
  };
  const staffLogin = async (email, password) => {
    const r = await run(() => api.post('/auth/staff', { email, password }));
    if (r) await afterLogin(r);
  };
  const logout = () => {
    api.post('/auth/logout').catch(() => {});
    resetAll();
  };

  /* ---------- customer: derived values ---------- */
  const isCustomer = !!user && user.role === 'c';
  let bk = isCustomer ? data.reservations.find((b) => b.id === S.bk) : undefined;
  if (isCustomer && !bk && !S.bk) bk = data.reservations.find(isLive);
  const canOrder = !!bk && ['Arrived', 'Seated'].includes(bk.st);
  const order = isCustomer ? data.orders.find((o) => o.id === S.oi) || (bk ? data.orders.find((o) => o.bk === bk.id) : undefined) : undefined;

  const cartCount = Object.values(S.cart).reduce((a, x) => a + x, 0);
  const cartSub = Object.entries(S.cart).reduce((a, [id, q]) => a + ((mi(id) && mi(id).p) || 0) * q, 0);
  const wallet = data.wallet || { points: 0, vouchers: [] };
  const offer = findOffer(S.cp, cfg.offers, wallet);
  const T = calcTotals(cartSub, offer, wallet.points, !!S.pts, cfg.rewards);
  const firstOrder = !!bk && !data.orders.some((o) => o.bk === bk.id);
  T.dep = isLive(bk) && firstOrder ? Math.min(bk.dep, T.total) : 0;

  /* ---------- customer: actions ---------- */
  const addQ = (id, d) =>
    setS((s) => {
      const q = (s.cart[id] || 0) + d;
      const cart = { ...s.cart };
      if (q <= 0) delete cart[id];
      else cart[id] = q;
      return { ...s, cart };
    });

  const add = (id, d) => {
    if (!canOrder) return toast(isLive(bk) ? 'Tap “I’ve reached” when you arrive to start ordering.' : 'Reserve a table first. Ordering opens when you reach the restaurant.');
    addQ(id, d);
  };

  // coupons and vouchers at billing
  const applyCoupon = (code) => {
    const c = String(code || '').trim().toUpperCase();
    if (!c) return toast('Enter a coupon code.');
    const o = findOffer(c, cfg.offers, wallet);
    if (!o) return toast('This coupon is not valid or was already used.');
    setS((s) => ({ ...s, cp: o.code, cpIn: '' }));
    toast(cartSub >= o.min ? o.code + ' applied' : `${o.code} added. Add ₹${o.min - cartSub} more to use it.`);
  };
  const removeCoupon = () => setS((s) => ({ ...s, cp: '', cpIn: '' }));

  const searchMenu = (value) => setS((s) => ({ ...s, q: value.trim(), cat: 'All', cs: 'menu' }));

  const book = async () => {
    if (!S.rtb) return toast('Select a table first.');
    if (busy) return;
    setBusy(true);
    const b = await run(() => api.post('/reservations', { date: S.rd, time: S.rt, guests: S.rg, table: S.rtb }));
    setBusy(false);
    if (!b) return;
    await refresh(true);
    setS((s) => ({ ...s, bk: b.id, cs: 'ok' }));
    toast('Booking ' + b.id + ' placed. The front desk will confirm it shortly.');
  };

  const reach = async () => {
    if (!bk) return;
    const r = await run(() => api.patch('/reservations/' + bk.id, { status: 'Arrived' }));
    if (!r) return;
    await refresh(true);
    setS((s) => ({ ...s, bk: bk.id, cs: 'menu' }));
    toast('Front desk alerted. Table ' + bk.tbl + ' is ready for you.');
  };

  const cancelBooking = async () => {
    if (!bk) return;
    const r = await run(() => api.patch('/reservations/' + bk.id, { status: 'Cancelled' }));
    if (!r) return;
    await refresh(true);
    setS((s) => ({ ...s, bk: null, cs: 'home' }));
    toast('Booking cancelled. Your deposit will be refunded.');
  };

  const payNow = async () => {
    if (!canOrder) return toast('Reach the restaurant first to place an order.');
    if (busy) return;
    setBusy(true);
    const items = Object.entries(S.cart).map(([id, q]) => ({ id: +id, q }));
    const r = await run(() => api.post('/orders', { items, note: S.note, coupon: T.disc ? S.cp : '', usePoints: T.pts > 0, pay: S.pay, bk: bk.id }));
    setBusy(false);
    if (!r) return;
    await refresh(true);
    setS((s) => ({ ...s, cart: {}, note: '', cp: '', cpIn: '', pts: 0, oi: r.order.id, cs: 'paid' }));
    toast(S.pay === 'cash' ? 'Order sent to the kitchen.' : 'Payment received. Order sent to the kitchen.');
  };

  const submitFeedback = async () => {
    if (!order) return;
    const r = await run(() => api.post(`/orders/${order.id}/review`, { f: S.fbf, r: S.fbr, t: S.fbt }));
    if (!r) return;
    await refresh(true);
    setS((s) => ({ ...s, rw: r.reward || null, cs: 'thanks' }));
  };

  const again = () => setS((s) => ({ ...s, bk: null, oi: null, rtb: '', cat: 'All', q: '', fbf: 5, fbr: 5, fbt: '', rw: null, cs: 'home' }));

  /* ---------- staff actions ---------- */
  const advOrder = async (id, st) => {
    const r = await run(() => api.patch('/orders/' + id, { status: st }));
    if (r) toast('Customer notified: ' + id + ' is ' + st.toLowerCase());
    await refresh(true);
  };
  const delayOrder = async (id) => {
    const r = await run(() => api.post(`/orders/${id}/delay`));
    if (r) toast('Delay alert sent for ' + id);
    await refresh(true);
  };
  const resStatus = async (id, st) => {
    const r = await run(() => api.patch('/reservations/' + id, { status: st }));
    if (r) toast('Customer notified: ' + id + ' ' + st.toLowerCase());
    await refresh(true);
  };
  const toggleMenu = async (id, a) => {
    await run(() => api.patch('/menu/' + id, { a }));
    await refresh(true);
  };
  const removeReview = async (id) => {
    await run(() => api.del('/reviews/' + id));
    await refresh(true);
  };

  const value = {
    cfg, R, user, booting, busy, S, set, go, data, dates, mi, toast, toastState,
    bk, canOrder, order, cartCount, T, wallet, offer,
    applyCoupon, removeCoupon,
    sendOtp, verifyOtp, staffLogin, logout,
    addQ, add, searchMenu, book, reach, cancelBooking, payNow, submitFeedback, again,
    advOrder, delayOrder, resStatus, toggleMenu, removeReview,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
