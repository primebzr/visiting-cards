Tip-Top-NFC Digital Cards - PHP + MySQL API, React PWA
=======================================================
Start on any Windows PC: double-click run.bat
  - Uses XAMPP's PHP / MySQL when present. Otherwise it downloads a portable PHP 8.2 and MariaDB once into ".runtime"
    (about 120 MB, needs internet the first time; Windows may ask to install the Visual C++ runtime and to allow the firewall).
  - A new PC gets all data (cards, blog, reviews, settings) from setup\database.sql; photos are in uploads\.
    Every start saves the latest data back to setup\database.sql, so copy the whole folder to move the site.
  - Opens http://localhost:8000/ (next free port if busy) and shows a link for phones on the same Wi-Fi.
  - setup\ and .runtime\ are never served to visitors (they hold the data copy and the downloads).

Offline: pages, cards, photos and fonts a visitor opened are saved on their phone (sw.js) and open without internet;
  slow internet (over 3 s) shows the saved copy first. Admin pages and forms always need internet (forms keep drafts).
Links open in the same tab, except WhatsApp chats and blog share buttons (they open the app).
WhatsApp links with a message use api.whatsapp.com/send (messages.js waUrl) - the short wa.me link breaks emojis.

URLs (XAMPP Apache on port 8080):
  Website        : http://localhost:8080/bhanu/bk.com/cardmaker/
  Customer cards : http://localhost:8080/bhanu/bk.com/cardmaker/customers   (plain web page, not a PWA)
  A card         : http://localhost:8080/bhanu/bk.com/cardmaker/c/<slug>
                   #about #services #reviews #contact   open that page of the card
                   #item-0 ...                           one service / product page
                   #book #message #callback #order       open a form directly
  Create My Card : /create-my-card  4 short steps; saved as a "New request" card from the first field (admin sees
                   half-filled forms marked "Form not finished"). The last button sends it and opens WhatsApp.
  Drafts         : every form (card forms, reviews, Create My Card, owner link, admin editor) keeps what was typed
                   in that browser until it is submitted.
  Admin panel    : /admin  (login at /login - ADMIN_USER / ADMIN_PASS from api/config.local.php; set a new password in Admin -> Settings).
                   Dashboard /admin, Cards /admin/cards, Activity log /admin/activity, Reviews /admin/reviews,
                   Blog /admin/blog, SEO /admin/seo, Settings /admin/settings. Installable as an app (counts on its icon, shortcuts on long-press).
                   Also linked from the website footer. Admin is the only account on the site.
  Owner link     : /fill/<token>  private link admin sends to an owner (Admin -> card -> "Owner link")
  Blog           : /blog (posts, ?c=category), /blog/<post>, /blog/feed.xml (RSS) - written in Admin -> Blog (blog.php).
                   A post with a future publish date is scheduled: it goes live by itself on that date.
  Card directory : /cards, /cards/<business type>, /cards/in-<city>, /cards/<type>-in-<city> (cards.php) - lists live cards so
                   Google finds every card through the site. A page is shown to Google once it has 2 or more cards.
  Policies       : /privacy-policy  /terms-and-conditions  /refund-policy

Customer enquiries (booking / message / call back / order on a card)
  Emailed to the card owner (the email on the card) with Confirmed / Done / Cancelled buttons - the customer sees that status
  on the card. Admin only sees them in the Activity log. Needs the SMTP settings in api/config.local.php to send email.

Sample cards
  Cards with "Sample card" ticked (Admin -> card -> top box) show only in the Card Designs slider on the home page. They are
  not counted as customers, are hidden from Google, the sitemap, the card directory and /customers, and their Call / WhatsApp
  buttons use our own number. 120 were added (one per business type) - untick or delete them any time.

Card links (safe for printed NFC / QR cards)
  Same business names get the city, then a number: aggarwal-sweets, aggarwal-sweets-jaipur, aggarwal-sweets-2.
  If a card's link is changed, the old link keeps redirecting to it; a deleted card's link is never given to another card.

Card flow (card status)
  New request           sent by the owner from "Create My Card". Admin opens it, picks the business type
                        (sets the design, buttons and starter items; the owner's details stay), adds item photos, sets Live.
  Draft (owner to fill) made by admin (Admin -> + New Card). Admin sends the owner link on WhatsApp.
  Waiting for approval  the owner sent details from their link. Admin checks and sets Live.
  Live                  the card is public; the owner link stops working.

Folders
  api/              PHP JSON API. api/config.local.php (not in git, copy config.local.sample.php) = admin login, DB, site name, WhatsApp number, BASE_DOMAIN, SMTP email.
                    Tables are created / upgraded automatically (SCHEMA version in config.php).
  index.php         serves the React app with per-card title, share preview and PWA manifest
  customers.php     showcase page of approved cards (paged, 24 per page)
  frontend/         React source (Vite). After any change:  cd frontend && npm run build   (outputs to dist/ and writes
                    api/businesses.json - the business types the PHP pages use)
  frontend/public/  static files copied into dist/ (brand logos, sample photo)
  uploads/          images uploaded by owners and admin
  sw.js             service worker (card pages work offline)
  router.php        same routing as .htaccess, for PHP's built-in server (run.bat)

SEO (Admin -> SEO)
  - Google title / description / keywords for every website page, the home page H1 and the FAQ, Google + Bing verification,
    Google Analytics ID, business details and share image. Each card has its own SEO section in the card editor.
  - Every page is sent with its title, description, canonical link, share preview and Google structured data, plus the page text
    as plain HTML for search engines. /sitemap.xml (all live cards, updates itself) and /robots.txt are automatic.
  - Put the site on its own domain with HTTPS, then submit https://yourdomain/sitemap.xml in Google Search Console.

Notes
  - "Add to Home Screen" needs HTTPS (or localhost).
  - Subdomains (slug.tiptopnfc.com): set BASE_DOMAIN in api/config.local.php + wildcard DNS and vhost.
  - Email: fill SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASS in api/config.local.php (e.g. Gmail + App Password).
    Then card forms (booking / message / call back / order) are emailed to the card's email, the customer gets a copy
    if they gave an email, and admin gets an email for every "Create My Card" request.
    Without SMTP nothing is emailed - everything is still listed under Admin -> Enquiries / Cards.
  - Customers see their own requests and status on the card (kept in their browser).
  - Photo library: put photos in frontend/src/stock/ named after a service / product title
    ("Teeth Cleaning" -> teeth-cleaning.jpg, "Gold Bangles & Kada" -> gold-bangles-and-kada.jpg), then run the build.
    Every card that lists that item and has no photo of its own shows it automatically. Use only photos you have the right to use.
  - Reviews: one system for the website and every card (table "testimonials", card_id NULL = website).
    Reviews go live straight away; admin can hide or delete them under Admin -> Testimonials.

Speed
  - The build makes a gzip copy of every JS / CSS file (frontend/scripts/compress.mjs); .htaccess sends it to browsers and sets
    long browser caching for built files and uploads. On hosting with mod_deflate, pages are compressed too.
  - New photos are resized and saved as WEBP in the browser before upload.

Before going live (checklist)
  1. Own domain with HTTPS (needed for "Add to Home Screen" and for Google).
  2. api/config.local.php: change ADMIN_PASS (or set a new password in Admin -> Settings), DB login, SMTP email details.
  3. Admin -> SEO: Google Search Console tag, Analytics ID, business address/city, share image.
  4. In Search Console submit https://yourdomain/sitemap.xml.
  5. Untick "Sample card" on cards that become real customers' cards, or delete sample cards you do not need.

