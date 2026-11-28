// Static restaurant data. Menu items live here; only "sold out" flags are saved in data/db.json.
export const RESTAURANT = { id: 1, n: 'Dineora', a: 'Vijay Nagar, Indore', h: '8 AM–11 PM', s: 'Active' };

// [table id, seats, area]   area: in = Inside hall, out = Garden patio, roof = Rooftop
export const TABLES = [
  ['T1', 2, 'in'], ['T2', 2, 'in'], ['T3', 4, 'in'], ['T4', 4, 'in'], ['T5', 6, 'in'], ['T6', 8, 'in'],
  ['G1', 2, 'out'], ['G2', 4, 'out'], ['G3', 4, 'out'], ['G4', 6, 'out'],
  ['R1', 2, 'roof'], ['R2', 4, 'roof'], ['R3', 6, 'roof'],
];
export const AREAS = [['in', 'Inside hall'], ['out', 'Garden patio'], ['roof', 'Rooftop']];

export const SLOTS = ['12:00', '13:00', '14:00', '19:00', '20:00', '21:00'];

export const DEPOSIT = 100;

// Coupons anyone can use at billing. type: pct = percent off, flat = rupees off.
// min = minimum bill (subtotal), max = cap on a percent coupon.
export const OFFERS = [
  { code: 'WELCOME10', title: '10% off your bill', desc: 'Up to ₹150 off', type: 'pct', value: 10, max: 150, min: 0 },
  { code: 'FLAT50', title: '₹50 off', desc: 'On orders of ₹400 or more', type: 'flat', value: 50, min: 400 },
  { code: 'DINE15', title: '15% off', desc: 'On orders of ₹800 or more, up to ₹200', type: 'pct', value: 15, max: 200, min: 800 },
];

// Dineora Rewards: points are earned on every order and credited after the customer gives feedback.
//   earnPer          1 point for every ₹10 of the bill
//   pointValue       1 point = ₹1 off at billing
//   maxRedeemPct     points can pay at most this % of one bill
//   feedbackPoints   bonus points for giving feedback
//   feedbackVoucher  voucher given after feedback (valid for `days` days, one use)
export const REWARDS = {
  earnPer: 10,
  pointValue: 1,
  maxRedeemPct: 25,
  feedbackPoints: 50,
  feedbackVoucher: { type: 'flat', value: 50, min: 300, days: 30 },
};

// Banner / logo slots. Drop a file with one of these names into images/banners/ (jpg, jpeg, png, webp or avif).
// Anything you do not add keeps the built-in illustration or default.
//   logo-full            big logo on the login screen
//   logo-mark            small logo in the headers
//   hero-bg              wide background photo behind the home page banner text
//   hero-1, hero-2, hero-3   the three round photos in the home banner
//   cat-all, cat-snacks, cat-mains, cat-drinks, cat-bakery, cat-desserts   round category photos on Home
//   offer-1, offer-2, offer-3   background of the three offer cards on Home
//   reserve              photo on the Reserve page summary card
//   login-1 ... login-4  the four round photos on the login screen
export const BANNERS = [
  'logo-full', 'logo-mark', 'hero-bg', 'hero-1', 'hero-2', 'hero-3',
  'cat-all', 'cat-snacks', 'cat-mains', 'cat-drinks', 'cat-bakery', 'cat-desserts',
  'offer-1', 'offer-2', 'offer-3', 'reserve', 'login-1', 'login-2', 'login-3', 'login-4',
];
export const DEMO_OTP = '1234'; // replace with a real SMS provider (e.g. MSG91) before going live

// Staff logins. Change these passwords before going live.
export const STAFF = [
  { email: 'admin@dineora.in', password: 'admin123', role: 'a', name: 'Super Admin' },
  { email: 'kitchen@dineora.in', password: 'kitchen123', role: 'k', name: 'Kitchen staff' },
  { email: 'desk@dineora.in', password: 'desk123', role: 'f', name: 'Front desk' },
];

// Dish photos: drop images/menu/<dish-name-with-dashes>.jpg (for example images/menu/masala-chai.jpg).
// To use a different file name, add  img: 'my-file.jpg'  to a dish below (the file still goes in images/menu/).
// id, n = name, p = price, v = veg, t = prep minutes, cat = category, d = description, k = illustration key
export const MENU = [
  {"id": 1, "n": "Masala Chai", "p": 60, "v": 1, "t": 5, "cat": "Drinks", "d": "Ginger and cardamom, brewed fresh", "k": "chai"},
  {"id": 2, "n": "Cold Coffee", "p": 150, "v": 1, "t": 7, "cat": "Drinks", "d": "Thick, chilled and topped with cream", "k": "cold"},
  {"id": 3, "n": "Shikanji", "p": 70, "v": 1, "t": 4, "cat": "Drinks", "d": "Fresh lime with masala soda", "k": "lime"},
  {"id": 4, "n": "Veg Maggi", "p": 120, "v": 1, "t": 10, "cat": "Snacks", "d": "Masala noodles tossed with vegetables", "k": "noodle"},
  {"id": 5, "n": "Paneer Tikka Sandwich", "p": 180, "v": 1, "t": 12, "cat": "Snacks", "d": "Grilled, with mint chutney", "k": "sand"},
  {"id": 6, "n": "Poha Jalebi", "p": 90, "v": 1, "t": 8, "cat": "Snacks", "d": "The classic Indori breakfast", "k": "poha"},
  {"id": 7, "n": "Veg Puff", "p": 60, "v": 1, "t": 4, "cat": "Bakery", "d": "Baked, with spiced potato filling", "k": "puff"},
  {"id": 8, "n": "Choco Croissant", "p": 130, "v": 1, "t": 6, "cat": "Bakery", "d": "Flaky, filled with dark chocolate", "k": "croi"},
  {"id": 9, "n": "Dal Bafla", "p": 220, "v": 1, "t": 18, "cat": "Mains", "d": "Baked wheat balls, garlic dal", "k": "dal"},
  {"id": 10, "n": "Paneer Butter Masala", "p": 260, "v": 1, "t": 18, "cat": "Mains", "d": "Creamy tomato gravy, butter naan", "k": "pbm"},
  {"id": 11, "n": "Chicken Biryani", "p": 290, "v": 0, "t": 25, "cat": "Mains", "d": "Dum cooked, served with raita", "k": "biry"},
  {"id": 12, "n": "Chicken Club Sandwich", "p": 240, "v": 0, "t": 15, "cat": "Mains", "d": "Triple layer club with fries", "k": "club"},
  {"id": 13, "n": "Choco Lava Cake", "p": 160, "v": 1, "t": 10, "cat": "Desserts", "d": "Warm molten centre, vanilla scoop", "k": "lava"},
  {"id": 14, "n": "Gulab Jamun", "p": 90, "v": 1, "t": 5, "cat": "Desserts", "d": "Two pieces in warm syrup", "k": "jamun"}
];
