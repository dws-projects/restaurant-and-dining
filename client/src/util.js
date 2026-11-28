export const fmt = (n) => '₹' + n;

export const tl = (t) => {
  const h = +t.slice(0, 2);
  return (h % 12 || 12) + ':00 ' + (h < 12 ? 'AM' : 'PM');
};

export const ORD = ['Snacks', 'Mains', 'Drinks', 'Bakery', 'Desserts'];
export const LIVE = ['Pending', 'Confirmed', 'Arrived', 'Seated'];
export const OPEN = ['Placed', 'Accepted', 'Preparing'];
export const TL = ['Placed', 'Accepted', 'Preparing', 'Ready', 'Completed'];
export const TD = {
  Placed: 'Order placed',
  Accepted: 'Accepted by the kitchen',
  Preparing: 'Being prepared',
  Ready: 'Ready to serve',
  Completed: 'Served',
};




export const rating = (m) => (4.2 + ((m.id * 7) % 6) / 10).toFixed(1);
export const isLive = (b) => !!b && LIVE.includes(b.st);

// Preview of the bill. The server calculates the real one when the order is placed (same rules).
export const discOf = (o, sub) => {
  if (!o || sub < o.min) return 0;
  const raw = o.type === 'pct' ? Math.round((sub * o.value) / 100) : o.value;
  return Math.min(raw, o.max || Infinity, sub);
};

// Public coupons plus the customer's own unused vouchers
export const findOffer = (code, offers, wallet) => {
  const c = String(code || '').trim().toUpperCase();
  if (!c) return null;
  return offers.find((o) => o.code === c) || ((wallet && wallet.vouchers) || []).find((v) => v.code === c) || null;
};

export function calcTotals(sub, offer, points, usePts, rewards) {
  const disc = discOf(offer, sub);
  const svc = Math.round(sub * 0.05);
  const tax = Math.round((sub - disc + svc) * 0.05);
  const gross = sub - disc + svc + tax;
  const cap = Math.floor((gross * rewards.maxRedeemPct) / 100 / rewards.pointValue);
  const pts = usePts ? Math.max(0, Math.min(points, cap)) : 0;
  return { sub, disc, cpn: disc && offer ? offer.code : '', svc, tax, del: 0, pts, cap, total: gross - pts * rewards.pointValue, dep: 0 };
}

export const offerText = (o) => (o.type === 'pct' ? o.value + '% off' : '₹' + o.value + ' off');
export const dayLeft = (ts) => Math.max(1, Math.ceil((ts - Date.now()) / 86400000));

// Next 7 days starting from the server's "today"
export function buildDates(today) {
  const [y, m, d] = today.split('-').map(Number);
  return [0, 1, 2, 3, 4, 5, 6].map((i) => {
    const dt = new Date(Date.UTC(y, m - 1, d + i));
    const o = { timeZone: 'UTC' };
    return {
      v: dt.toISOString().slice(0, 10),
      w: i ? dt.toLocaleDateString('en-IN', { ...o, weekday: 'short' }) : 'Today',
      n: dt.getUTCDate(),
      m: dt.toLocaleDateString('en-IN', { ...o, month: 'short' }),
    };
  });
}
