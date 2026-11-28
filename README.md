# Dineora

Restaurant dine-in app: table reservation, in-seat ordering, kitchen display, front desk and admin dashboard.

- **Frontend:** React (Vite), design same as the original HTML prototype
- **Backend:** Node.js + Express, inside this project (`server/`)
- **Data:** saved in a file, `server/data/db.json`. No database to install or connect. The file is created automatically on first run.

## Run it (production style, one command after setup)

```bash
npm run setup     # installs server + client packages (once)
npm run build     # builds the React app into client/dist
npm start         # open http://localhost:5000
```

The built app is already included in `client/dist`, so you can also skip `build` and just run `npm run setup` and `npm start`.

## Run it for development (auto reload)

```bash
npm run setup
npm run dev       # React on http://localhost:5173, API on http://localhost:5000
```

## Logins

| Role | Login |
| --- | --- |
| Customer | any name + any 10-digit mobile, OTP `1234` |
| Test coupons | `WELCOME10`, `FLAT50` (bill ₹400+), `DINE15` (bill ₹800+) |
| Admin | `admin@dineora.in` / `admin123` |
| Kitchen | `kitchen@dineora.in` / `kitchen123` |
| Front desk | `desk@dineora.in` / `desk123` |

Staff emails, passwords, tables, time slots, deposit and the menu live in `server/seed.js`. Change the passwords before going live.

## How the flow works

1. Customer logs in, picks date, time, guests and a table, and pays the ₹100 deposit. Booking is **Pending**.
2. Front desk confirms it. Customer taps **I've reached**. Ordering opens only after that.
3. Customer orders and pays. The order shows up on the **kitchen display**.
4. Kitchen: Accept → Start preparing → Mark ready. Front desk marks it served.
5. Customer gives feedback. Admin sees sales, best sellers, reviews, and can mark dishes out of stock.

Every screen refreshes itself every few seconds, so the kitchen, front desk and customer phones stay in sync.

## Your own photos (dishes, banners, logo)

Put photos in the **`images/`** folder. No code change and no rebuild: copy the file in and refresh the page.

- **Dish photos:** `images/menu/<dish-name>.jpg`, small letters with dashes, for example `images/menu/masala-chai.jpg`, `images/menu/paneer-butter-masala.png`.
- **Banners and logos:** `images/banners/<slot>.jpg`, for example `hero-bg`, `hero-1`, `offer-1`, `cat-snacks`, `reserve`, `login-1`, `logo-full`, `logo-mark`.
- jpg, jpeg, png, webp and avif all work, upper or lower case.
- A dish or slot with no photo keeps the built-in illustration, and a broken file falls back to it too.

The complete list of file names and best sizes is in **`images/README.txt`**. To use a different file name for a dish, add `img: 'my-file.jpg'` to that dish in `server/seed.js`. To add or rename dishes, edit the same file.

## New in this version

- **Phone / tablet / desktop layout:** the big empty gap at the bottom is gone, bottom nav is a floating pill on tablets, titles line up with the content, new cart button.
- **3D table picker:** Inside hall, Garden patio and Rooftop, drag to rotate, pinch to zoom, tap a table. There is also a realistic **Plan** view, and it is used automatically if 3D cannot run. (three.js is loaded from cdnjs, so the device needs internet for 3D.) Table positions are in `client/src/scene3d.js` (`LAYOUT`), table ids, seats and areas are in `server/seed.js`.
- **Coupons, vouchers and reward points at billing:** coupon list lives in `OFFERS` and the points rules in `REWARDS` in `server/seed.js`.
  - Points: 1 point per ₹10 of the bill, 1 point = ₹1 off, at most 25% of one bill can be paid with points.
  - Points and a single-use ₹50 voucher are **credited after the customer gives feedback**, then used at the next billing. Wallet is in Profile.

## Where your data is

Everything (bookings, orders, reviews, visit counts, sold-out dishes, login sessions) is in **`server/data/db.json`**.

- Back it up by copying that one file.
- To start fresh, stop the server and delete the file.
- To keep it somewhere else, set `DATA_DIR=/path/to/folder` before `npm start`.

## Project layout

```
server/
  index.js        API (Express) + saves to data/db.json
  seed.js         menu, tables, slots, staff accounts, deposit, banner slot names
  smoke-test.mjs  backend test, run with: npm test
images/            your dish photos (menu/) and banners (banners/)
client/
  src/store.jsx   app state + all server calls
  src/screens/    Login, Home, Menu, Reserve, Tables, Cart, Tracking, Feedback, Profile
  src/staff/      Kitchen, Front desk, Admin
  src/styles.css  original design, unchanged
```

## Before going live

- **OTP:** the OTP is a fixed demo `1234`. Plug in a real SMS provider (for example MSG91) at `POST /api/auth/otp` and `/api/auth/verify` in `server/index.js`.
- **Payments:** UPI/card is simulated, same as the prototype. Add a payment gateway (Razorpay etc.) where the order is created.
- **One JSON file** is fine for one restaurant and a modest load. If you grow to many restaurants or heavy traffic, move the `load()` and `save()` functions in `server/index.js` to a real database.
- Put the app behind HTTPS (Nginx, or a host like Render/Railway).
