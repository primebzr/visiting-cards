<?php
// Query values are always plain text (an array like ?sort[]=x would break the code that reads them).
foreach($_GET as $k => $v) if(!is_string($v)) unset($_GET[$k]);
ini_set('display_errors', '0'); // errors go to the server log, never onto a page
// safety headers on every PHP page: no PHP version for attackers, HTTPS-only once visited, no plugins / no other <base>, framing only by us
if(PHP_SAPI !== 'cli' && !headers_sent()){
  header_remove('X-Powered-By');
  if(($_SERVER['HTTPS'] ?? '') === 'on' || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https') header('Strict-Transport-Security: max-age=31536000');
  header("Content-Security-Policy: base-uri 'self'; object-src 'none'; frame-ancestors 'self'");
}
// A session only where it is needed (the API, or a visitor who already has one, e.g. admin): plain pages stay cacheable.
if(PHP_SAPI !== 'cli' && session_status() === PHP_SESSION_NONE && (defined('NEED_SESSION') || isset($_COOKIE[session_name()]))){
  ini_set('session.use_strict_mode', '1');
  session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'httponly' => true, 'samesite' => 'Lax',
    'secure' => ($_SERVER['HTTPS'] ?? '') === 'on' || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https']);
  session_start();
}
date_default_timezone_set('Asia/Kolkata'); // India time for dates (blog schedule, activity log)
// ===== Settings =====
// Your own values (admin login, database, SMTP, WhatsApp...) go in api/config.local.php, which is NOT in git.
// Copy api/config.local.sample.php to api/config.local.php and fill it in. Anything not set there uses the default below.
if (is_file(__DIR__.'/config.local.php')) require __DIR__.'/config.local.php';
foreach ([
  'ADMIN_USER' => 'admin@gmail.com', // admin login email
  'ADMIN_PASS' => '',                // used until you set a new password from the admin panel; empty = no login until set
  'SITE_NAME' => 'Tip-Top-NFC',
  'SITE_URL' => '',                 // e.g. 'https://visiting.primebzr.com' - fixed address for links in emails, canonicals and the sitemap
  'BASE_DOMAIN' => '',               // e.g. 'tiptopnfc.com' => cards open at slug.tiptopnfc.com (needs wildcard DNS + vhost)
  'SITE_WHATSAPP' => '',             // YOUR WhatsApp number with country code, digits only - used by the floating chat button
  // Email for form notifications. Gmail: SMTP_USER = Gmail address, SMTP_PASS = a 16-letter "App Password".
  'SMTP_HOST' => 'smtp.gmail.com', 'SMTP_PORT' => 587, 'SMTP_USER' => '', 'SMTP_PASS' => '',
  'MAIL_FROM' => '',                 // sender address; empty = SMTP_USER
  'TEAM_EMAIL' => '',                // our inbox for new card requests, new accounts and the Contact form; empty = MAIL_FROM / SMTP_USER
  'DB_HOST' => '127.0.0.1', 'DB_USER' => 'root', 'DB_PASS' => '', 'DB_NAME' => 'tiptop_cards',
  'SUPER_EMAIL' => 'primebzr@gmail.com', // the first Super Admin (more can be added in Admin -> Team)
] as $k => $v) { defined($k) || define($k, $v); }
// ====================

const SCHEMA = 21; // bump when migrate() gets new steps

function db(){
  static $db;
  if($db) return $db;
  $db = new PDO('mysql:host='.DB_HOST.';charset=utf8mb4', DB_USER, DB_PASS, [PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
  $db->exec("SET time_zone = '+05:30'"); // same clock as PHP
  try { $db->exec('USE `'.DB_NAME.'`'); $v = (int)$db->query("SELECT v FROM settings WHERE k='schema'")->fetchColumn(); }
  catch(PDOException $x) { $v = 0; }
  if($v < SCHEMA) migrate($db);
  return $db;
}

// creates / upgrades tables once (runs only when the stored schema version is older than SCHEMA)
function migrate($db){
  try { $db->exec('CREATE DATABASE IF NOT EXISTS `'.DB_NAME.'` CHARACTER SET utf8mb4'); } catch(PDOException $x) {} // hosting: made in the panel
  $db->exec('USE `'.DB_NAME.'`');
  $db->exec("CREATE TABLE IF NOT EXISTS cards(id INT AUTO_INCREMENT PRIMARY KEY, slug VARCHAR(190) UNIQUE, status VARCHAR(20) DEFAULT 'pending',
    views INT DEFAULT 0, data MEDIUMTEXT, created TIMESTAMP DEFAULT CURRENT_TIMESTAMP, updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP) CHARACTER SET utf8mb4");
  $db->exec("CREATE TABLE IF NOT EXISTS settings(k VARCHAR(50) PRIMARY KEY, v TEXT)");
  $db->exec("CREATE TABLE IF NOT EXISTS testimonials(id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(80), business VARCHAR(120), rating TINYINT,
    text TEXT, photo VARCHAR(40), status VARCHAR(20) DEFAULT 'pending', created TIMESTAMP DEFAULT CURRENT_TIMESTAMP) CHARACTER SET utf8mb4");
  $alter = function($sql) use ($db){ try { $db->exec($sql); } catch(PDOException $x) {} }; // ignores "already exists"
  $alter("ALTER TABLE cards ADD INDEX st_id(status, id)");
  // review title, photos (JSON list) + how many, helpful votes
  $alter("ALTER TABLE testimonials ADD title VARCHAR(120) DEFAULT '', ADD photos TEXT, ADD helpful INT DEFAULT 0");
  $alter("ALTER TABLE testimonials ADD photo_count TINYINT DEFAULT 0");
  $alter("ALTER TABLE testimonials ADD INDEX st_id(status, id), ADD INDEX st_rating(status, rating), ADD INDEX st_help(status, helpful)");
  $db->exec("UPDATE testimonials SET photo_count = JSON_LENGTH(photos) WHERE photos LIKE '[%'");
  // bookings / messages / call-back requests sent from a card's forms
  $db->exec("CREATE TABLE IF NOT EXISTS enquiries(id INT AUTO_INCREMENT PRIMARY KEY, card_id INT, type VARCHAR(20), name VARCHAR(80), phone VARCHAR(30),
    email VARCHAR(190), details TEXT, status VARCHAR(20) DEFAULT 'new', created TIMESTAMP DEFAULT CURRENT_TIMESTAMP, INDEX card_st(card_id, status, id), INDEX st_id(status, id)) CHARACTER SET utf8mb4");
  // reviews of a customer's card live in "testimonials" too: card_id = the card, NULL = reviews of the website
  $alter("ALTER TABLE testimonials ADD card_id INT NULL, ADD INDEX card_st(card_id, status, id)");
  if($db->query("SHOW TABLES LIKE 'reviews'")->fetch()){ // old card reviews table -> move rows over, then drop it
    $db->exec("INSERT INTO testimonials(card_id,name,rating,text,status,created,photos,photo_count) SELECT card_id,name,rating,text,status,created,'[]',0 FROM reviews");
    $db->exec("DROP TABLE reviews");
  }
  // private key the customer's phone keeps to see the status of what it sent
  $alter("ALTER TABLE enquiries ADD token CHAR(32) NOT NULL DEFAULT ''");
  // only admin logs in: owners fill in their card from a private link (cards.invite); remove older account columns / table
  $alter("ALTER TABLE cards ADD invite CHAR(32) NULL, ADD UNIQUE INDEX(invite)");
  $alter("ALTER TABLE cards DROP INDEX user_id, DROP COLUMN user_id");
  $alter("ALTER TABLE testimonials DROP COLUMN user_id");
  $alter("ALTER TABLE enquiries DROP INDEX user_id, DROP COLUMN user_id");
  $db->exec("DROP TABLE IF EXISTS users");
  // activity log for admin: customer enquiries (they go to the card owner by email), reviews, owner requests, card changes, logins
  $db->exec("CREATE TABLE IF NOT EXISTS activity(id INT AUTO_INCREMENT PRIMARY KEY, type VARCHAR(20), text VARCHAR(500), card_id INT NULL, ref INT NULL,
    created TIMESTAMP DEFAULT CURRENT_TIMESTAMP, INDEX type_id(type, id)) CHARACTER SET utf8mb4");
  if(!$db->query('SELECT COUNT(*) FROM activity')->fetchColumn()){ // first run: fill in from what is already there
    $db->exec("INSERT INTO activity(type,text,card_id,ref,created) SELECT 'card', 'Card created', id, NULL, created FROM cards");
    $db->exec("INSERT INTO activity(type,text,card_id,ref,created) SELECT 'review', CONCAT(rating, ' star review by ', name), card_id, id, created FROM testimonials");
    $db->exec("INSERT INTO activity(type,text,card_id,ref,created) SELECT 'enquiry', type, card_id, id, created FROM enquiries ORDER BY created");
  }
  // payments for a card (Payment page): online (Razorpay, checked by its signature) or UPI with the transaction ID the buyer types (admin checks it)
  $db->exec("CREATE TABLE IF NOT EXISTS payments(id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(80), phone VARCHAR(30), business VARCHAR(120) DEFAULT '',
    amount INT, method VARCHAR(12), order_id VARCHAR(40) DEFAULT '', payment_id VARCHAR(40) DEFAULT '', utr VARCHAR(40) DEFAULT '',
    status VARCHAR(12) DEFAULT 'created', created TIMESTAMP DEFAULT CURRENT_TIMESTAMP, INDEX st_id(status, id), INDEX ord(order_id)) CHARACTER SET utf8mb4");
  $alter("ALTER TABLE payments ADD email VARCHAR(120) DEFAULT '' AFTER name"); // the Payment page asks only for the email
  // blog posts (body = cleaned HTML from the admin editor)
  $db->exec("CREATE TABLE IF NOT EXISTS posts(id INT AUTO_INCREMENT PRIMARY KEY, slug VARCHAR(190) UNIQUE, title VARCHAR(200), excerpt VARCHAR(400) DEFAULT '',
    body MEDIUMTEXT, cover VARCHAR(40) DEFAULT '', category VARCHAR(60) DEFAULT '', tags VARCHAR(300) DEFAULT '', seoTitle VARCHAR(120) DEFAULT '',
    seoDesc VARCHAR(320) DEFAULT '', status VARCHAR(20) DEFAULT 'draft', views INT DEFAULT 0, published DATETIME NULL,
    created TIMESTAMP DEFAULT CURRENT_TIMESTAMP, updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX st_pub(status, published), INDEX cat(category)) CHARACTER SET utf8mb4");
  // links a card used before (printed NFC / QR cards keep working) - card_id 0 = card deleted, link never given to another card
  $db->exec("CREATE TABLE IF NOT EXISTS slug_history(slug VARCHAR(190) PRIMARY KEY, card_id INT NOT NULL, created TIMESTAMP DEFAULT CURRENT_TIMESTAMP) CHARACTER SET utf8mb4");
  // rate limits per visitor IP (login, forms): a new browser session does not reset them
  $db->exec("CREATE TABLE IF NOT EXISTS hits(k VARCHAR(40) NOT NULL, ip VARBINARY(16) NOT NULL, t INT NOT NULL, INDEX k_ip_t(k, ip, t), INDEX t(t))");
  // who can log in: superadmin = everything (team, SEO, Claude Help, delete, export); admin = day-to-day work.
  // pass_hash = password (hashed); this site has its own logins, separate from any other site
  $db->exec("CREATE TABLE IF NOT EXISTS admins(id INT AUTO_INCREMENT PRIMARY KEY, email VARCHAR(190) UNIQUE, name VARCHAR(80) DEFAULT '',
    role VARCHAR(12) DEFAULT 'admin', pass_hash VARCHAR(255) DEFAULT '', active TINYINT DEFAULT 1, last_login DATETIME NULL,
    created TIMESTAMP DEFAULT CURRENT_TIMESTAMP) CHARACTER SET utf8mb4");
  if(!$db->query('SELECT COUNT(*) FROM admins')->fetchColumn()){
    $old = (string)($db->query("SELECT v FROM settings WHERE k='admin_hash'")->fetchColumn() ?: '');
    if(!$old && ADMIN_PASS !== '') $old = password_hash(ADMIN_PASS, PASSWORD_DEFAULT);
    $add = $db->prepare('INSERT IGNORE INTO admins(email, name, role, pass_hash) VALUES(?,?,?,?)');
    $add->execute([strtolower(SUPER_EMAIL), 'Super Admin', 'superadmin', '']);
    $add->execute([strtolower(ADMIN_USER), 'Admin', 'admin', $old]);
  }
  // Claude Help: the Super Admin writes what to fix or build; Claude reads it over SSH (php setup/claude-help.php) and answers
  $db->exec("CREATE TABLE IF NOT EXISTS claude_help(id INT AUTO_INCREMENT PRIMARY KEY, title VARCHAR(160) NOT NULL, body TEXT NOT NULL,
    page_url VARCHAR(255) NOT NULL DEFAULT '', priority VARCHAR(10) NOT NULL DEFAULT 'normal', status VARCHAR(12) NOT NULL DEFAULT 'open',
    files TEXT NULL, claude_note TEXT NULL, created_by INT NOT NULL DEFAULT 0, created_at INT NOT NULL, updated_at INT NOT NULL DEFAULT 0,
    fixed_at INT NOT NULL DEFAULT 0, INDEX st_id(status, id)) CHARACTER SET utf8mb4");
  // "stay logged in": one row per device; the cookie holds sel:token, only a hash of the token is kept here
  $db->exec("CREATE TABLE IF NOT EXISTS admin_tokens(sel CHAR(16) PRIMARY KEY, admin_id INT NOT NULL, hash CHAR(64) NOT NULL,
    created INT NOT NULL, used INT NOT NULL, INDEX a(admin_id)) CHARACTER SET ascii");
  // whose card it is: an Admin login is a customer and sees only the cards given to them (0 = only the Super Admin)
  $alter("ALTER TABLE cards ADD owner INT NOT NULL DEFAULT 0, ADD INDEX owner(owner)");
  // which "Create My Card" request a payment is for, and which reminder emails a request already got (1 = form not finished, 2 = payment pending)
  $alter("ALTER TABLE payments ADD card_id INT NULL, ADD INDEX card(card_id)");
  $alter("ALTER TABLE cards ADD remind TINYINT NOT NULL DEFAULT 0");
  // the account (login) email a customer gave in Create My Card - tells Super Admin whose account the card is for.
  // Its own column, never in the card's data, so it is not shown on the public card
  $alter("ALTER TABLE cards ADD account_email VARCHAR(190) NOT NULL DEFAULT ''");
  // card views per day (for the dashboard charts); one row per card per day
  $db->exec("CREATE TABLE IF NOT EXISTS views_daily(card_id INT NOT NULL, day DATE NOT NULL, n INT NOT NULL DEFAULT 0, PRIMARY KEY(card_id, day), INDEX day(day))");
  $db->prepare("REPLACE INTO settings VALUES('schema', ?)")->execute([SCHEMA]);
}

function csrf(){ return $_SESSION['csrf'] ??= bin2hex(random_bytes(16)); }

// URL path of the app root (the folder holding index.php), always ending in "/"
function basePath(){
  $d = str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME']));
  if(basename($d) === 'api') $d = dirname($d);
  return rtrim(str_replace('\\', '/', $d), '/').'/';
}
function origin(){
  if(SITE_URL && preg_match('#^https?://[^/]+#', SITE_URL, $m)) return $m[0];
  $https = ($_SERVER['HTTPS'] ?? '') === 'on' || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
  return ($https ? 'https' : 'http').'://'.($_SERVER['HTTP_HOST'] ?? 'localhost');
}
function cardUrl($slug){ return BASE_DOMAIN ? "https://$slug.".BASE_DOMAIN.'/' : origin().basePath()."c/$slug"; }

// slug from a wildcard subdomain like vikas.tiptopnfc.com
function subdomainSlug(){
  if(!BASE_DOMAIN) return '';
  $host = strtolower(preg_replace('/:\d+$/', '', $_SERVER['HTTP_HOST'] ?? ''));
  if(preg_match('/^([a-z0-9-]+)\.'.preg_quote(BASE_DOMAIN, '/').'$/', $host, $m) && $m[1] !== 'www') return $m[1];
  return '';
}

function approvedCard($slug){
  $q = db()->prepare("SELECT * FROM cards WHERE slug=? AND status='approved'");
  $q->execute([$slug]);
  return $q->fetch() ?: null;
}
function setting($k){ $q = db()->prepare('SELECT v FROM settings WHERE k=?'); $q->execute([$k]); return $q->fetchColumn(); }
require __DIR__.'/seo.php';
require __DIR__.'/blog.php';
// live cards of real customers (sample cards only appear in the Card Designs slider)
const REAL_CARDS = "status='approved' AND data NOT LIKE '%\"sample\":true%'";
function slugify($s){ return trim(preg_replace('/[^a-z0-9]+/', '-', strtolower($s)), '-'); }
require __DIR__.'/site.php';
require __DIR__.'/festival.php';
require __DIR__.'/dir.php';

// Invoice details (Super Admin -> Settings -> Invoice): who the invoice is from. With a GSTIN and a GST % the invoice
// becomes a Tax Invoice and the price (GST included) is split into taxable value + GST; without them it is a plain Invoice.
function invCfg(){
  $c = json_decode(setting('invoice') ?: '{}', true) ?: [];
  return ['name' => (string)($c['name'] ?? '') ?: SITE_NAME, 'address' => (string)($c['address'] ?? ''), 'phone' => (string)($c['phone'] ?? ''),
          'email' => (string)($c['email'] ?? ''), 'gstin' => (string)($c['gstin'] ?? ''), 'gstPct' => max(0, min(28, (float)($c['gstPct'] ?? 0))),
          'note' => (string)($c['note'] ?? '')];
}
function invNo($p){ return 'TT-'.date('Y', strtotime($p['created'])).'-'.str_pad((string)(int)$p['id'], 4, '0', STR_PAD_LEFT); }

// Payment page settings (Super Admin -> Payment): price in rupees, UPI ID + name, Razorpay keys (the secret never leaves the server)
function payCfg(){
  $c = json_decode(setting('pay') ?: '{}', true) ?: [];
  return ['price' => max(1, (int)($c['price'] ?? 899)), 'upi' => (string)($c['upi'] ?? ''), 'payee' => (string)($c['payee'] ?? ''), 'bank' => (string)($c['bank'] ?? ''),
          'rzpKey' => (string)($c['rzpKey'] ?? ''), 'rzpSecret' => (string)($c['rzpSecret'] ?? ''), 'noFestOffer' => !empty($c['noFestOffer'])];
}
