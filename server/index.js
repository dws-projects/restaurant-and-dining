import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { RESTAURANT, TABLES, AREAS, SLOTS, STAFF, MENU, DEMO_OTP, DEPOSIT, BANNERS, OFFERS, REWARDS } from './seed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const DIST = path.join(__dirname, '..', 'client', 'dist');
const IMAGES_DIR = process.env.IMAGES_DIR || path.join(__dirname, '..', 'images');
const PORT = Number(process.env.PORT) || 5000;

const SESSION_MS = 30 * 24 * 3600 * 1000;
const LIVE = ['Pending', 'Confirmed', 'Arrived', 'Seated'];
const OPEN_ORDER = ['Placed', 'Accepted', 'Preparing'];
const FREE_TABLE = ['Rejected', 'Cancelled', 'Completed', 'No-show'];

/* ------------------------------------------------------------------ */
/* Storage: everything lives in one JSON file (server/data/db.json).    */
/* It is created automatically on first run.                            */
/* ------------------------------------------------------------------ */
const fresh = () => ({
  soldOut: [],
  reservations: [],
  orders: [],
  reviews: [],
  visits: {},
  wallets: {},
  sessions: {},
  counters: { oid: 1001, bid: 2001 },
});

function load() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DB_FILE)) {
    const d = fresh();
    fs.writeFileSync(DB_FILE, JSON.stringify(d, null, 2));
    return d;
  }
  try {
    return { ...fresh(), ...JSON.parse(fs.readFileSync(DB_FILE, 'utf8')) };
  } catch {
    const bad = `${DB_FILE}.corrupt-${Date.now()}`;
    fs.renameSync(DB_FILE, bad);
    console.error(`db.json could not be read. Moved to ${bad}. Starting with an empty database.`);
    return load();
  }
}

const db = load();

// Write to a temp file first, then rename, so a crash can never leave a half-written db.json.
function save() {
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, DB_FILE);
}

/* ------------------------------------------------------------------ */
/* Helpers                                                              */
/* ------------------------------------------------------------------ */
const bad = (res, msg, code = 400) => res.status(code).json({ error: msg });
const today = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const dateWindow = () => {
  const [y, m, d] = today().split('-').map(Number);
  return [0, 1, 2, 3, 4, 5, 6].map((i) => new Date(Date.UTC(y, m - 1, d + i)).toISOString().slice(0, 10));
};

/* ------------------------------------------------------------------ */
/* Images: photos are plain files in the images/ folder.               */
/* No rebuild needed. Add or replace a file and refresh the page.      */
/* ------------------------------------------------------------------ */
const EXTS = ['jpg', 'jpeg', 'png', 'webp', 'avif'];
fs.mkdirSync(path.join(IMAGES_DIR, 'menu'), { recursive: true });
fs.mkdirSync(path.join(IMAGES_DIR, 'banners'), { recursive: true });

const slug = (n) => n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// Lists a folder (cached for 3 seconds) and matches names case-insensitively, so "Masala-Chai.JPG" works too.
const dirCache = new Map();
function scan(dir) {
  const hit = dirCache.get(dir);
  if (hit && Date.now() - hit.at < 3000) return hit.map;
  const map = new Map();
  try {
    for (const f of fs.readdirSync(path.join(IMAGES_DIR, dir))) {
      const ext = path.extname(f);
      if (!EXTS.includes(ext.slice(1).toLowerCase())) continue;
      const base = path.basename(f, ext).toLowerCase();
      if (!map.has(base)) map.set(base, f);
    }
  } catch {
    /* folder missing: no photos */
  }
  dirCache.set(dir, { map, at: Date.now() });
  return map;
}
function findImage(dir, base) {
  const f = scan(dir).get(base);
  if (!f) return null;
  try {
    const st = fs.statSync(path.join(IMAGES_DIR, dir, f));
    return `/images/${dir}/${encodeURIComponent(f)}?v=${Math.round(st.mtimeMs)}`; // ?v= makes a replaced photo show up straight away
  } catch {
    return null;
  }
}
function dishImage(m) {
  if (m.img) {
    const f = path.basename(String(m.img));
    try {
      const st = fs.statSync(path.join(IMAGES_DIR, 'menu', f));
      if (st.isFile()) return `/images/menu/${encodeURIComponent(f)}?v=${Math.round(st.mtimeMs)}`;
    } catch {
      /* fall through to the automatic name */
    }
  }
  return findImage('menu', slug(m.n));
}
const bannerMap = () => {
  const o = {};
  for (const b of BANNERS) {
    const u = findImage('banners', b);
    if (u) o[b] = u;
  }
  return o;
};
const menuList = () => MENU.map((m) => ({ ...m, a: !db.soldOut.includes(m.id), img: dishImage(m) }));
const menuItem = (id) => MENU.find((m) => m.id === id);
const safeEq = (a, b) => {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

/* ---------- billing: coupons, vouchers and reward points ---------- */
const wallet = (uid) => (db.wallets[uid] = db.wallets[uid] || { points: 0, vouchers: [] });
const liveVouchers = (w) => w.vouchers.filter((v) => !v.used && v.exp > Date.now());
const walletView = (uid) => {
  const w = wallet(uid);
  return { points: w.points, vouchers: liveVouchers(w) };
};
// A coupon is either a public one (OFFERS) or a single-use voucher in the customer's own wallet.
const findOffer = (code, w) => {
  const c = String(code || '').trim().toUpperCase();
  if (!c) return null;
  return OFFERS.find((o) => o.code === c) || liveVouchers(w).find((v) => v.code === c) || null;
};
const discOf = (o, sub) => {
  if (!o || sub < o.min) return 0;
  const raw = o.type === 'pct' ? Math.round((sub * o.value) / 100) : o.value;
  return Math.min(raw, o.max || Infinity, sub);
};
// Bill: coupon, 5% service charge (dine-in), 5% GST, then reward points (1 point = Rs 1, capped at maxRedeemPct of the bill).
function totals(sub, offer, pointsAvail, usePts) {
  const disc = discOf(offer, sub);
  const svc = Math.round(sub * 0.05);
  const tax = Math.round((sub - disc + svc) * 0.05);
  const gross = sub - disc + svc + tax;
  const cap = Math.floor((gross * REWARDS.maxRedeemPct) / 100 / REWARDS.pointValue);
  const pts = usePts ? Math.max(0, Math.min(pointsAvail, cap)) : 0;
  return { sub, disc, cpn: disc && offer ? offer.code : '', svc, tax, del: 0, pts, total: gross - pts * REWARDS.pointValue };
}

// Very small brute-force guard for logins (in memory).
const fails = new Map();
const locked = (key) => {
  const f = fails.get(key);
  return !!f && f.n >= 8 && Date.now() < f.until;
};
const markFail = (key) => {
  const f = fails.get(key) || { n: 0 };
  f.n += 1;
  f.until = Date.now() + 15 * 60 * 1000;
  fails.set(key, f);
};

function newSession(user) {
  const token = crypto.randomBytes(24).toString('hex');
  const now = Date.now();
  for (const [t, s] of Object.entries(db.sessions)) if (s.exp < now) delete db.sessions[t];
  db.sessions[token] = { ...user, exp: now + SESSION_MS };
  save();
  return token;
}

function auth(req, res, next) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : '';
  const s = token && db.sessions[token];
  if (!s || s.exp < Date.now()) return bad(res, 'Please sign in again.', 401);
  req.user = s;
  req.token = token;
  next();
}
const need = (...roles) => (req, res, next) => (roles.includes(req.user.role) ? next() : bad(res, 'Not allowed.', 403));
const publicUser = (u) => ({ id: u.id, role: u.role, name: u.name, mobile: u.mobile || '' });

/* ------------------------------------------------------------------ */
/* App                                                                  */
/* ------------------------------------------------------------------ */
const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '50kb' }));

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.get('/api/config', (req, res) => {
  res.json({ restaurant: RESTAURANT, tables: TABLES, areas: AREAS, offers: OFFERS, rewards: REWARDS, slots: SLOTS, deposit: DEPOSIT, today: today(), menu: menuList(), banners: bannerMap() });
});

/* ---------- auth ---------- */
app.post('/api/auth/otp', (req, res) => {
  const mobile = String(req.body.mobile || '').trim();
  if (!/^\d{10}$/.test(mobile)) return bad(res, 'Enter a valid 10-digit mobile number.');
  // Plug an SMS provider in here (MSG91 etc.). For now the OTP is the fixed demo OTP.
  res.json({ ok: true, demo: true });
});

app.post('/api/auth/verify', (req, res) => {
  const mobile = String(req.body.mobile || '').trim();
  const name = String(req.body.name || '').trim().slice(0, 40) || 'Guest';
  if (!/^\d{10}$/.test(mobile)) return bad(res, 'Enter a valid 10-digit mobile number.');
  if (locked(mobile)) return bad(res, 'Too many wrong attempts. Try again in 15 minutes.', 429);
  if (!safeEq(req.body.otp, DEMO_OTP)) {
    markFail(mobile);
    return bad(res, `Wrong OTP. The demo OTP is ${DEMO_OTP}.`, 401);
  }
  fails.delete(mobile);
  const user = { id: 'c' + mobile, role: 'c', name, mobile };
  res.json({ token: newSession(user), user: publicUser(user) });
});

app.post('/api/auth/staff', (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const key = 'staff:' + req.ip;
  if (locked(key)) return bad(res, 'Too many wrong attempts. Try again in 15 minutes.', 429);
  const acc = STAFF.find((s) => s.email === email);
  if (!acc || !safeEq(acc.password, req.body.password || '')) {
    markFail(key);
    return bad(res, 'Wrong email or password.', 401);
  }
  fails.delete(key);
  const user = { id: acc.email, role: acc.role, name: acc.name };
  res.json({ token: newSession(user), user: publicUser(user) });
});

app.get('/api/me', auth, (req, res) => res.json({ user: publicUser(req.user) }));

app.post('/api/auth/logout', auth, (req, res) => {
  delete db.sessions[req.token];
  save();
  res.json({ ok: true });
});

/* ---------- one call that returns everything the signed-in role may see ---------- */
app.get('/api/state', auth, (req, res) => {
  const u = req.user;
  const staff = u.role !== 'c';
  res.json({
    menu: menuList(),
    reservations: staff ? db.reservations : db.reservations.filter((b) => b.u === u.id),
    orders: staff ? db.orders : db.orders.filter((o) => o.u === u.id),
    reviews: u.role === 'a' ? db.reviews : [],
    visits: db.visits[u.id] || 0,
    wallet: u.role === 'c' ? walletView(u.id) : null,
  });
});

/* ---------- tables ---------- */
const tableTaken = (tbl, d, t) =>
  db.reservations.some((b) => b.tbl === tbl && b.d === d && b.t === t && !FREE_TABLE.includes(b.st));

app.get('/api/availability', auth, (req, res) => {
  const { date, time } = req.query;
  res.json({ booked: TABLES.map((t) => t[0]).filter((id) => tableTaken(id, date, time)) });
});

/* ---------- reservations ---------- */
app.post('/api/reservations', auth, need('c'), (req, res) => {
  const { date, time, guests, table } = req.body;
  const g = Number(guests);
  const tbl = TABLES.find((t) => t[0] === table);
  if (!dateWindow().includes(date)) return bad(res, 'Pick a date within the next 7 days.');
  if (!SLOTS.includes(time)) return bad(res, 'Pick a valid time slot.');
  if (!Number.isInteger(g) || g < 1 || g > 8) return bad(res, 'Guests must be between 1 and 8.');
  if (!tbl) return bad(res, 'Select a table.');
  if (tbl[1] < g) return bad(res, `Table ${tbl[0]} is too small for ${g} guests.`);
  if (tableTaken(tbl[0], date, time)) return bad(res, `Table ${tbl[0]} was just booked. Please pick another.`, 409);

  const b = {
    id: 'BK' + db.counters.bid++,
    u: req.user.id,
    name: req.user.name,
    r: RESTAURANT.id,
    d: date,
    t: time,
    g,
    tbl: tbl[0],
    st: 'Pending',
    dep: DEPOSIT,
    ts: Date.now(),
  };
  db.reservations.unshift(b);
  save();
  res.status(201).json(b);
});

// Front desk flow: Pending > Confirmed / Rejected, Confirmed > Arrived / No-show, Arrived > Seated, Seated > Completed
const DESK_NEXT = { Pending: ['Confirmed', 'Rejected'], Confirmed: ['Arrived', 'No-show'], Arrived: ['Seated'], Seated: ['Completed'] };

app.patch('/api/reservations/:id', auth, (req, res) => {
  const b = db.reservations.find((x) => x.id === req.params.id);
  if (!b) return bad(res, 'Booking not found.', 404);
  const st = req.body.status;
  const role = req.user.role;
  if (role === 'c') {
    if (b.u !== req.user.id) return bad(res, 'Booking not found.', 404);
    const okChange = (st === 'Arrived' || st === 'Cancelled') && ['Pending', 'Confirmed'].includes(b.st);
    if (!okChange) return bad(res, 'That change is not allowed right now.', 409);
  } else if (role === 'f' || role === 'a') {
    if (!(DESK_NEXT[b.st] || []).includes(st)) return bad(res, 'That change is not allowed right now.', 409);
  } else {
    return bad(res, 'Not allowed.', 403);
  }
  b.st = st;
  save();
  res.json(b);
});

/* ---------- orders ---------- */
app.post('/api/orders', auth, need('c'), (req, res) => {
  const { items, coupon, pay } = req.body;
  const usePts = !!req.body.usePoints;
  const note = String(req.body.note || '').trim().slice(0, 200);
  const b = db.reservations.find(
    (x) => x.u === req.user.id && ['Arrived', 'Seated'].includes(x.st) && (!req.body.bk || x.id === req.body.bk),
  );
  if (!b) return bad(res, 'Reach the restaurant first to place an order.', 403);
  if (!['upi', 'card', 'cash'].includes(pay)) return bad(res, 'Choose a payment method.');
  if (!Array.isArray(items) || !items.length || items.length > 50) return bad(res, 'Your cart is empty.');

  const lines = [];
  let sub = 0;
  let prep = 0;
  for (const it of items) {
    const id = Number(it.id);
    const q = Number(it.q);
    const m = menuItem(id);
    if (!m || !Number.isInteger(q) || q < 1 || q > 20) return bad(res, 'One of the items in your cart is invalid.');
    if (db.soldOut.includes(id)) return bad(res, `${m.n} is sold out. Please remove it from your cart.`, 409);
    lines.push({ id, q });
    sub += m.p * q;
    prep = Math.max(prep, m.t);
  }

  const w = wallet(req.user.id);
  const offer = findOffer(coupon, w);
  if (String(coupon || '').trim() && !offer) return bad(res, 'This coupon is not valid or was already used.');
  if (offer && sub < offer.min) return bad(res, `${offer.code} needs a bill of ₹${offer.min} or more.`);
  if (usePts && w.points < 1) return bad(res, 'You have no reward points to use.');
  const T = totals(sub, offer, w.points, usePts);
  const firstOrder = !db.orders.some((o) => o.bk === b.id);
  T.dep = firstOrder ? Math.min(b.dep, T.total) : 0; // deposit is adjusted once per booking

  const queue = db.orders.filter((o) => OPEN_ORDER.includes(o.st)).length;
  const lo = prep + queue * 3;
  const order = {
    id: 'ORD' + db.counters.oid++,
    u: req.user.id,
    r: RESTAURANT.id,
    bk: b.id,
    items: lines,
    type: 'dine',
    tbl: b.tbl,
    note,
    T,
    pay,
    paid: pay !== 'cash',
    st: 'Placed',
    eta: [lo, lo + 10],
    delayed: 0,
    earn: Math.floor(T.total / REWARDS.earnPer), // points are credited after feedback
    rev: null,
    ref: '',
    day: today(),
    ts: Date.now(),
  };
  // spend what was used now; a voucher works only once
  if (T.pts) w.points -= T.pts;
  if (offer && offer.from) offer.used = 1;
  db.orders.unshift(order);
  b.st = 'Seated';
  save();
  res.status(201).json({ order, reservation: b, wallet: walletView(req.user.id) });
});

const ORDER_NEXT = { Placed: 'Accepted', Accepted: 'Preparing', Preparing: 'Ready', Ready: 'Completed' };

app.patch('/api/orders/:id', auth, need('k', 'f', 'a'), (req, res) => {
  const o = db.orders.find((x) => x.id === req.params.id);
  if (!o) return bad(res, 'Order not found.', 404);
  const st = req.body.status;
  const role = req.user.role;
  if (ORDER_NEXT[o.st] !== st) return bad(res, 'That change is not allowed right now.', 409);
  if (role === 'k' && !['Accepted', 'Preparing', 'Ready'].includes(st)) return bad(res, 'Not allowed.', 403);
  if (role === 'f' && st !== 'Completed') return bad(res, 'Not allowed.', 403);
  o.st = st;
  save();
  res.json(o);
});

app.post('/api/orders/:id/delay', auth, need('k', 'a'), (req, res) => {
  const o = db.orders.find((x) => x.id === req.params.id);
  if (!o) return bad(res, 'Order not found.', 404);
  if (!OPEN_ORDER.includes(o.st)) return bad(res, 'This order is already done.', 409);
  o.eta = [o.eta[0] + 10, o.eta[1] + 10];
  o.delayed = 1;
  save();
  res.json(o);
});

app.post('/api/orders/:id/review', auth, need('c'), (req, res) => {
  const o = db.orders.find((x) => x.id === req.params.id && x.u === req.user.id);
  if (!o) return bad(res, 'Order not found.', 404);
  if (o.rev) return bad(res, 'You already reviewed this order.', 409);
  const f = Number(req.body.f);
  const r = Number(req.body.r);
  const ok = (n) => Number.isInteger(n) && n >= 1 && n <= 5;
  if (!ok(f) || !ok(r)) return bad(res, 'Ratings must be between 1 and 5 stars.');
  const t = String(req.body.t || '').trim().slice(0, 500);

  o.rev = { f, r, t };
  db.reviews.push({ id: 'RV' + o.id, oid: o.id, r: o.r, f, rr: r, t, ok: 1, ts: Date.now() });
  const b = db.reservations.find((x) => x.id === o.bk);
  if (b) b.st = 'Completed';
  db.visits[req.user.id] = (db.visits[req.user.id] || 0) + 1;

  // feedback reward: the order's points + bonus points + a voucher for the next visit
  const w = wallet(req.user.id);
  const fv = REWARDS.feedbackVoucher;
  const voucher = {
    code: 'FB' + crypto.randomBytes(3).toString('hex').toUpperCase(),
    title: `₹${fv.value} off your next order`,
    desc: `On orders of ₹${fv.min} or more`,
    type: fv.type, value: fv.value, min: fv.min,
    exp: Date.now() + fv.days * 24 * 3600 * 1000,
    used: 0, from: 'feedback',
  };
  const points = (o.earn || 0) + REWARDS.feedbackPoints;
  w.points += points;
  w.vouchers.push(voucher);
  o.reward = { points, voucher: voucher.code };
  save();
  res.json({ ok: true, reward: { points, voucher } });
});

/* ---------- admin ---------- */
app.patch('/api/menu/:id', auth, need('a'), (req, res) => {
  const id = Number(req.params.id);
  if (!menuItem(id)) return bad(res, 'Dish not found.', 404);
  const out = db.soldOut.filter((x) => x !== id);
  if (!req.body.a) out.push(id);
  db.soldOut = out;
  save();
  res.json({ ok: true });
});

app.delete('/api/reviews/:id', auth, need('a'), (req, res) => {
  const v = db.reviews.find((x) => x.id === req.params.id);
  if (!v) return bad(res, 'Review not found.', 404);
  v.ok = 0;
  save();
  res.json({ ok: true });
});

/* ---------- photos and the built React app ---------- */
app.use('/api', (req, res) => bad(res, 'Not found.', 404));
app.use('/images', express.static(IMAGES_DIR, { maxAge: '7d' }));
app.use('/images', (req, res) => res.status(404).end());

if (fs.existsSync(DIST)) {
  app.use(express.static(DIST));
  app.use((req, res, next) => (req.method === 'GET' ? res.sendFile(path.join(DIST, 'index.html')) : next()));
}

app.use((err, req, res, next) => {
  if (err.status && err.status < 500) return bad(res, 'Invalid request.', err.status);
  console.error(err);
  bad(res, 'Something went wrong on the server.', 500);
});

app.listen(PORT, () => {
  console.log(`Dineora running on http://localhost:${PORT}`);
  console.log(`Data file: ${DB_FILE}`);
  console.log(`Photos folder: ${IMAGES_DIR}`);
  if (!fs.existsSync(DIST)) console.log('Frontend not built yet. Run "npm run build", or use "npm run dev" for development.');
});
