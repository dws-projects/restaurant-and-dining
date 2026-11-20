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

// Preview of the bill. The server calculates the real one when the order is placed.
export function calcTotals(sub, coupon) {
  const disc = String(coupon || '').trim().toUpperCase() === 'WELCOME10' ? Math.round(sub * 0.1) : 0;
  const svc = Math.round(sub * 0.05);
  const tax = Math.round((sub - disc + svc) * 0.05);
  return { sub, disc, svc, tax, del: 0, total: sub - disc + svc + tax, dep: 0 };
}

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
