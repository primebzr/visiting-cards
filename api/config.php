<?php
// Query values are always plain text (an array like ?sort[]=x would break the code that reads them).
foreach($_GET as $k => $v) if(!is_string($v)) unset($_GET[$k]);
ini_set('display_errors', '0'); // errors go to the server log, never onto a page
// A session only where it is needed (the API, or a visitor who already has one, e.g. admin): plain pages stay cacheable.
if(PHP_SAPI !== 'cli' && session_status() === PHP_SESSION_NONE && (defined('NEED_SESSION') || isset($_COOKIE[session_name()]))){
  ini_set('session.use_strict_mode', '1');
  session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'httponly' => true, 'samesite' => 'Lax',
    'secure' => ($_SERVER['HTTPS'] ?? '') === 'on' || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https']);
  session_start();
}date_default_timezone_set('Asia/Kolkata'); // India time for dates (blog schedule, activity log)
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
  'DB_HOST' => '127.0.0.1', 'DB_USER' => 'root', 'DB_PASS' => '', 'DB_NAME' => 'tiptop_cards',
] as $k => $v) { defined($k) || define($k, $v); }
// ====================

const SCHEMA = 13; // bump when migrate() gets new steps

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
require __DIR__.'/dir.php';
