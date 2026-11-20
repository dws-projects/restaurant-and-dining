DINEORA PHOTOS
==============
Put your photos in this folder. No code change and no rebuild needed:
copy the file in, then refresh the page in the browser.
Anything you do not add keeps the built-in illustration.

File types: jpg, jpeg, png, webp, avif. Upper or lower case both work (Masala-Chai.JPG is fine).
Best size for dish photos: 800 x 600 px (4:3), under 300 KB each.
After replacing a photo, if the old one still shows, press Ctrl+F5 once.

1) DISH PHOTOS  ->  images/menu/
   Name the file after the dish, small letters, dashes instead of spaces:

  masala-chai.jpg      (Masala Chai)
  cold-coffee.jpg      (Cold Coffee)
  shikanji.jpg      (Shikanji)
  veg-maggi.jpg      (Veg Maggi)
  paneer-tikka-sandwich.jpg      (Paneer Tikka Sandwich)
  poha-jalebi.jpg      (Poha Jalebi)
  veg-puff.jpg      (Veg Puff)
  choco-croissant.jpg      (Choco Croissant)
  dal-bafla.jpg      (Dal Bafla)
  paneer-butter-masala.jpg      (Paneer Butter Masala)
  chicken-biryani.jpg      (Chicken Biryani)
  chicken-club-sandwich.jpg      (Chicken Club Sandwich)
  choco-lava-cake.jpg      (Choco Lava Cake)
  gulab-jamun.jpg      (Gulab Jamun)

   Using a different file name? Open server/seed.js and add  img: 'my-file.jpg'  to that dish.

2) BANNERS AND LOGOS  ->  images/banners/
   Name                 Where it shows                                      Best size
   hero-bg              wide background behind the Home page banner text    1600 x 700
   hero-1, hero-2, hero-3   the 3 round photos in the Home banner           600 x 600
   cat-all, cat-snacks, cat-mains, cat-drinks, cat-bakery, cat-desserts
                        the round category photos on Home                   400 x 400
   offer-1, offer-2, offer-3   background of the 3 offer cards on Home      800 x 400
   reserve              photo on the Reserve page summary card              800 x 300
   login-1 ... login-4  the 4 round photos on the login screen             400 x 400
   logo-full            big logo on the login screen                        800 x 400
   logo-mark            small logo in the headers                           200 x 200

   Example: images/banners/hero-bg.jpg
   (hero-bg and the offer cards get a dark tint on top so the white text stays readable.)

If you run the app from a different place, set IMAGES_DIR=/path/to/images before npm start.
