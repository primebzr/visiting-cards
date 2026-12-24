<?php
// Copy this file to api/config.local.php (that file is not in git) and put your own values in it.
// ===== CHANGE THESE =====
const ADMIN_USER  = 'admin@gmail.com'; // admin login email
const ADMIN_PASS  = 'change-me'; // used until you set a new password from the admin panel - change it before going live
const SITE_NAME   = 'Tip-Top-NFC';
const BASE_DOMAIN = ''; // e.g. 'tiptopnfc.com' => cards open at slug.tiptopnfc.com (needs wildcard DNS + vhost)
const SITE_WHATSAPP = '91XXXXXXXXXX'; // YOUR WhatsApp number with country code, digits only - used by the floating chat button
// Email for form notifications (booking / message / call back / order) to the card owner.
// Gmail: SMTP_USER = your Gmail address, SMTP_PASS = a 16-letter "App Password" (Google Account -> Security -> App passwords).
const SMTP_HOST = 'smtp.gmail.com', SMTP_PORT = 587, SMTP_USER = '', SMTP_PASS = '';
const MAIL_FROM = ''; // sender address; empty = SMTP_USER
const DB_HOST = '127.0.0.1', DB_USER = 'root', DB_PASS = '', DB_NAME = 'tiptop_cards';
// ========================
