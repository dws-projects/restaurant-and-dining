// Runs the real server on a temporary data folder and walks through the whole flow.
// Usage: npm test
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dineora-test-'));
const imgDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dineora-img-'));
fs.mkdirSync(path.join(imgDir, 'menu'));
fs.mkdirSync(path.join(imgDir, 'banners'));
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==', 'base64');
fs.writeFileSync(path.join(imgDir, 'menu', 'Masala-Chai.PNG'), PNG); // upper-case name and extension still match
fs.writeFileSync(path.join(imgDir, 'banners', 'hero-bg.png'), PNG);
fs.writeFileSync(path.join(imgDir, 'banners', 'not-a-slot.png'), PNG);
const PORT = 5055;
const BASE = `http://localhost:${PORT}/api`;

let child;
async function start() {
  child = spawn('node', [path.join(here, 'index.js')], { env: { ...process.env, PORT, DATA_DIR: dataDir, IMAGES_DIR: imgDir }, stdio: 'ignore' });
  for (let i = 0; i < 50; i++) {
    try {
      if ((await fetch(BASE + '/health')).ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('Server did not start');
}
const stop = () => new Promise((r) => { child.once('exit', r); child.kill(); });

async function call(method, url, token, body) {
  const res = await fetch(BASE + url, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: await res.json().catch(() => ({})) };
}

const steps = [];
const ok = (name) => { steps.push(name); console.log('  ok  ' + name); };

try {
  await start();

  const cfg = (await call('GET', '/config')).body;
  assert.equal(cfg.menu.length, 14);
  ok('config + menu');

  // photos from the images folder
  assert.match(cfg.menu[0].img, /^\/images\/menu\/Masala-Chai\.PNG\?v=\d+$/);
  assert.equal(cfg.menu[1].img, null); // no photo added: the app keeps the illustration
  assert.match(cfg.banners['hero-bg'], /^\/images\/banners\/hero-bg\.png/);
  assert.equal(cfg.banners['not-a-slot'], undefined);
  const pic = await fetch(`http://localhost:${PORT}` + cfg.menu[0].img);
  assert.equal(pic.status, 200);
  assert.match(pic.headers.get('content-type'), /image\/png/);
  assert.equal((await fetch(`http://localhost:${PORT}/images/menu/missing.jpg`)).status, 404);
  ok('photos: matched by dish name, banner slots, 404 for missing files');

  // customer login
  assert.equal((await call('POST', '/auth/verify', null, { name: 'Abhishek', mobile: '9876543210', otp: '0000' })).status, 401);
  const login = await call('POST', '/auth/verify', null, { name: 'Abhishek', mobile: '9876543210', otp: '1234' });
  assert.equal(login.status, 200);
  const cust = login.body.token;
  ok('customer OTP login (wrong OTP rejected)');

  const login2 = (await call('POST', '/auth/verify', null, { name: 'Rahul', mobile: '9123456780', otp: '1234' })).body.token;
  const kitchen = (await call('POST', '/auth/staff', null, { email: 'kitchen@dineora.in', password: 'kitchen123' })).body.token;
  const desk = (await call('POST', '/auth/staff', null, { email: 'desk@dineora.in', password: 'desk123' })).body.token;
  const admin = (await call('POST', '/auth/staff', null, { email: 'admin@dineora.in', password: 'admin123' })).body.token;
  assert.equal((await call('POST', '/auth/staff', null, { email: 'admin@dineora.in', password: 'nope' })).status, 401);
  ok('staff logins (wrong password rejected)');

  // booking rules
  const d = cfg.today;
  assert.equal((await call('POST', '/reservations', cust, { date: d, time: '19:00', guests: 4, table: 'T1' })).status, 400);
  assert.equal((await call('POST', '/reservations', cust, { date: '2020-01-01', time: '19:00', guests: 2, table: 'T1' })).status, 400);
  const bk = await call('POST', '/reservations', cust, { date: d, time: '19:00', guests: 3, table: 'T3' });
  assert.equal(bk.status, 201);
  assert.equal(bk.body.st, 'Pending');
  assert.equal((await call('POST', '/reservations', login2, { date: d, time: '19:00', guests: 2, table: 'T3' })).status, 409);
  assert.deepEqual((await call('GET', `/availability?date=${d}&time=19:00`, login2)).body.booked, ['T3']);
  ok('booking: too-small table, bad date and double booking blocked');

  // cannot order before arriving
  const items = [{ id: 1, q: 2 }, { id: 9, q: 1 }];
  assert.equal((await call('POST', '/orders', cust, { items, pay: 'upi' })).status, 403);
  ok('ordering locked until the customer reaches');

  // role checks
  assert.equal((await call('PATCH', `/reservations/${bk.body.id}`, kitchen, { status: 'Confirmed' })).status, 403);
  assert.equal((await call('PATCH', `/reservations/${bk.body.id}`, login2, { status: 'Cancelled' })).status, 404);
  assert.equal((await call('PATCH', `/reservations/${bk.body.id}`, desk, { status: 'Confirmed' })).status, 200);
  assert.equal((await call('PATCH', `/reservations/${bk.body.id}`, cust, { status: 'Arrived' })).status, 200);
  ok('desk confirms, customer reaches, other roles blocked');

  // order + totals (340 + 5% service 17 + 5% GST 18 = 375, deposit 100 adjusted)
  const ord = await call('POST', '/orders', cust, { items, pay: 'upi', note: 'less spicy', bk: bk.body.id });
  assert.equal(ord.status, 201);
  assert.deepEqual([ord.body.order.T.sub, ord.body.order.T.svc, ord.body.order.T.tax, ord.body.order.T.total, ord.body.order.T.dep], [340, 17, 18, 375, 100]);
  assert.equal(ord.body.reservation.st, 'Seated');
  const second = await call('POST', '/orders', cust, { items: [{ id: 3, q: 1 }], pay: 'cash', coupon: 'welcome10' });
  assert.equal(second.body.order.T.disc, 7);
  assert.equal(second.body.order.T.dep, 0);
  ok('order totals, coupon, deposit adjusted once');

  const oid = ord.body.order.id;
  assert.equal((await call('PATCH', `/orders/${oid}`, cust, { status: 'Accepted' })).status, 403);
  assert.equal((await call('PATCH', `/orders/${oid}`, kitchen, { status: 'Ready' })).status, 409);
  for (const st of ['Accepted', 'Preparing', 'Ready']) assert.equal((await call('PATCH', `/orders/${oid}`, kitchen, { status: st })).status, 200);
  assert.equal((await call('PATCH', `/orders/${oid}`, kitchen, { status: 'Completed' })).status, 403);
  assert.equal((await call('PATCH', `/orders/${oid}`, desk, { status: 'Completed' })).status, 200);
  const delayed = await call('POST', `/orders/${second.body.order.id}/delay`, kitchen);
  assert.equal(delayed.body.delayed, 1);
  ok('kitchen and desk order flow, delay alert');

  // feedback
  assert.equal((await call('POST', `/orders/${oid}/review`, cust, { f: 9, r: 5 })).status, 400);
  assert.equal((await call('POST', `/orders/${oid}/review`, cust, { f: 5, r: 4, t: 'Great' })).status, 200);
  assert.equal((await call('POST', `/orders/${oid}/review`, cust, { f: 5, r: 4 })).status, 409);
  const st = (await call('GET', '/state', cust)).body;
  assert.equal(st.visits, 1);
  assert.equal(st.reservations[0].st, 'Completed');
  assert.equal((await call('GET', '/state', login2)).body.orders.length, 0); // other customers never see these orders
  ok('feedback, visits counter, customers only see their own data');

  // admin
  const adm = (await call('GET', '/state', admin)).body;
  assert.equal(adm.orders.length, 2);
  assert.equal(adm.reviews.length, 1);
  assert.equal((await call('PATCH', '/menu/1', desk, { a: false })).status, 403);
  assert.equal((await call('PATCH', '/menu/1', admin, { a: false })).status, 200);
  assert.equal((await call('POST', '/orders', cust, { items: [{ id: 1, q: 1 }], pay: 'upi' })).status, 403); // booking completed
  assert.equal((await call('GET', '/state', cust)).body.menu.find((m) => m.id === 1).a, false);
  assert.equal((await call('DELETE', `/reviews/RV${oid}`, admin)).status, 200);
  ok('admin: stock toggle, review removal');

  // persistence across a restart
  await stop();
  await start();
  const again = (await call('GET', '/state', admin)).body;
  assert.equal(again.orders.length, 2);
  assert.equal(again.menu.find((m) => m.id === 1).a, false);
  assert.equal(again.reviews[0].ok, 0);
  assert.equal((await call('POST', '/reservations', cust, { date: d, time: '20:00', guests: 2, table: 'T1' })).body.id, 'BK2002');
  ok('data survives a server restart (db.json), counters continue');


  // rewards: points + voucher arrive after feedback, then get used at billing
  const w1 = (await call('GET', '/state', cust)).body.wallet;
  assert.equal(w1.points, 37 + 50); // order of ₹375 earns 37 points, plus 50 feedback bonus
  assert.equal(w1.vouchers.length, 1);
  assert.match(w1.vouchers[0].code, /^FB[0-9A-F]{6}$/);
  assert.equal((await call('GET', '/state', login2)).body.wallet.points, 0);
  const b2 = await call('POST', '/reservations', cust, { date: d, time: '21:00', guests: 2, table: 'G1' });
  assert.equal(b2.status, 201);
  await call('PATCH', `/reservations/${b2.body.id}`, cust, { status: 'Arrived' });
  const big = [{ id: 11, q: 2 }]; // 580
  assert.equal((await call('POST', '/orders', cust, { items: big, pay: 'upi', coupon: 'NOPE' })).status, 400);
  assert.equal((await call('POST', '/orders', cust, { items: [{ id: 3, q: 1 }], pay: 'upi', coupon: 'FLAT50' })).status, 400); // below the minimum
  const o3 = await call('POST', '/orders', cust, { items: big, pay: 'upi', coupon: w1.vouchers[0].code, usePoints: true, bk: b2.body.id });
  assert.equal(o3.status, 201);
  const T3 = o3.body.order.T;
  assert.equal(T3.disc, 50);
  assert.equal(T3.pts, 87); // all 87 points used (the 25% cap of this bill is 146)
  assert.equal(T3.total, 530 + 29 + 28 - 87);
  assert.equal((await call('GET', '/state', cust)).body.wallet.vouchers.length, 0); // voucher used once
  ok('rewards: points and voucher after feedback, redeemed at billing, voucher single use');

  console.log(`\nAll ${steps.length} checks passed.`);
} catch (e) {
  console.error('\nFAILED:', e.message);
  process.exitCode = 1;
} finally {
  if (child && child.exitCode === null) child.kill();
  fs.rmSync(dataDir, { recursive: true, force: true });
  fs.rmSync(imgDir, { recursive: true, force: true });
}
