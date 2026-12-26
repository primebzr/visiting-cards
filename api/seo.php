<?php
// SEO settings (edited in Admin -> SEO, stored as JSON in settings 'seo') and the defaults used until something is saved.

// website pages: key => [path, default title, default description]
const SEO_PAGES = [
  'home'      => ['', 'NFC Digital Visiting Cards for Business | Tip-Top-NFC',
                  'Get an NFC + QR digital visiting card for your shop, clinic or business. One tap shares your phone, WhatsApp, location, services and reviews. No app needed.'],
  'create'    => ['create-my-card', 'Create Your Digital Visiting Card | Tip-Top-NFC',
                  'Fill in your details in 2 minutes and get your NFC + QR digital visiting card with your own link - ready to share on WhatsApp and to tap on any phone.'],
  'customers' => ['customers', 'Card Designs of Our Customers | Tip-Top-NFC',
                  'See NFC digital visiting cards made for doctors, lawyers, shops and service businesses. Tap any card to open it live.'],
  'blog'      => ['blog', 'Blog - Digital Visiting Card Tips | Tip-Top-NFC',
                  'Tips on NFC and digital visiting cards: how they work, how to share your card and how to win more customers from it.'],
  'how'       => ['how-it-works', 'How NFC Digital Visiting Cards Work | Tip-Top-NFC',
                  'See how a Tip-Top-NFC card works: send your details, we design your digital card and NFC card, and customers tap or scan to call, WhatsApp, save and review you.'],
  'about'     => ['about-us', 'About Us - NFC & QR Digital Visiting Cards | Tip-Top-NFC',
                  'Tip-Top-NFC makes NFC and QR digital visiting cards for shops, clinics, professionals and service businesses in India. Learn who we are and how we work.'],
  'contact'   => ['contact-us', 'Contact Us | Tip-Top-NFC Digital Visiting Cards',
                  'Talk to Tip-Top-NFC on WhatsApp or email about NFC and QR digital visiting cards for your business - orders, changes and support.'],
  'pay'       => ['payment', 'Pay for Your NFC Visiting Card | Tip-Top-NFC',
                  'Pay for your NFC + QR digital visiting card by bank transfer (NEFT, IMPS) or UPI and send the reference number. Help on WhatsApp at every step.'],
  'faq'       => ['faq', 'FAQ - NFC Digital Visiting Card Questions | Tip-Top-NFC',
                  'Answers to common questions about NFC digital visiting cards: how they work, which phones they work on, updates, delivery, privacy and refunds.'],
  'privacy'   => ['privacy-policy', 'Privacy Policy | Tip-Top-NFC Digital Visiting Cards', 'Read how Tip-Top-NFC collects, uses and protects the personal information of our customers and the people who open their cards.'],
  'terms'     => ['terms-and-conditions', 'Terms & Conditions | Tip-Top-NFC Digital Visiting Cards', 'Read the terms and conditions for using Tip-Top-NFC digital visiting cards, NFC cards and the card website.'],
  'refund'    => ['refund-policy', 'Refund Policy | Tip-Top-NFC Digital Visiting Cards', 'Refund and replacement policy for Tip-Top-NFC digital visiting cards and PVC NFC cards - when and how you can get a refund.'],
];

const SEO_FAQ = [
  ['What is an NFC digital card?', 'A visiting card with a tiny chip inside. When someone taps it on their phone, your digital card opens. Every card also has a QR code for phones without NFC.'],
  ['Do my customers need an app?', 'No. Your card opens in the phone’s browser. They can also save it on their home screen like an app.'],
  ['Can I change my details later?', 'Yes - message us on WhatsApp and we update your photo, services, offers or contact details. The physical card never needs to change.'],
  ['What does the physical card look like?', 'A premium PVC card in visiting card size with your logo, details, QR code and an NFC chip - the same design as your digital card.'],
  ['How do I get started?', 'Tap "Create My Card" and fill in your details. We set up your card and send you a link to check it. Once approved, your card goes live and we deliver your NFC card.'],
];

function seoDefaults(){
  $pages = [];
  foreach(SEO_PAGES as $k => [, $t, $d]) $pages[$k] = ['title' => $t, 'description' => $d, 'keywords' => ''];
  $pages['home']['keywords'] = 'nfc visiting card, digital visiting card, smart business card, nfc business card india, qr visiting card, digital business card';
  return [
    'h1' => 'Smart NFC & QR Digital Visiting Cards',
    'ogImage' => '', 'google' => '', 'bing' => '', 'ga' => '', 'noindex' => false, 'nofest' => false, 'headCode' => '',
    'org' => ['name' => SITE_NAME, 'phone' => '+'.SITE_WHATSAPP, 'email' => 'connect@primebzr.com', 'address' => '', 'city' => '', 'state' => '', 'pincode' => '',
              'instagram' => '', 'facebook' => '', 'youtube' => '', 'linkedin' => ''],
    'pages' => $pages,
    'faq' => SEO_FAQ,
  ];
}

// Google Analytics / Google tag for <head>: a GTM-... ID loads Google Tag Manager, G-... / GT-... / AW-... load gtag.js
function gaTag($id){
  if(!preg_match('/^(G|GT|AW|GTM)-[A-Z0-9]{4,20}$/', (string)$id)) return '';
  if(str_starts_with($id, 'GTM-'))
    return '<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({"gtm.start":new Date().getTime(),event:"gtm.js"});var f=d.getElementsByTagName(s)[0],j=d.createElement(s);j.async=true;j.src="https://www.googletagmanager.com/gtm.js?id="+i;f.parentNode.insertBefore(j,f)})(window,document,"script","dataLayer","'.$id.'")</script>';
  return '<script async src="https://www.googletagmanager.com/gtag/js?id='.$id.'"></script>'
    .'<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag("js",new Date());gtag("config","'.$id.'")</script>';
}

// saved settings over the defaults (empty saved fields fall back to the default)
function seoSettings(){
  static $s;
  if($s) return $s;
  $d = seoDefaults();
  $saved = json_decode(setting('seo') ?: '{}', true) ?: [];
  foreach(['h1', 'ogImage', 'google', 'bing', 'ga', 'headCode'] as $k) if(isset($saved[$k]) && $saved[$k] !== '') $d[$k] = $saved[$k];
  $d['noindex'] = !empty($saved['noindex']);
  $d['nofest'] = !empty($saved['nofest']);
  foreach($d['org'] as $k => $v) if(!empty($saved['org'][$k])) $d['org'][$k] = $saved['org'][$k];
  foreach($d['pages'] as $p => $v) foreach($v as $k => $x) if(!empty($saved['pages'][$p][$k])) $d['pages'][$p][$k] = $saved['pages'][$p][$k];
  if(!empty($saved['faq'])) $d['faq'] = $saved['faq'];
  return $s = $d;
}

// cleans what admin posted (lengths, URLs, verification codes)
function seoClean($in){
  $str = fn($v, $n = 300) => trim(mb_substr((string)$v, 0, $n));
  $url = fn($v) => ($v = $str($v)) !== '' && !preg_match('#^https?://#i', $v) ? 'https://'.$v : $v;
  // a pasted <meta ... content="xyz"> tag keeps only the code
  $code = fn($v) => preg_match('/content=["\']([^"\']+)/i', (string)$v, $m) ? $str($m[1], 120) : $str($v, 120);
  $o = ['h1' => $str($in['h1'] ?? '', 120), 'ogImage' => preg_match('/^[a-f0-9]+\.(jpg|png|webp)$/', (string)($in['ogImage'] ?? '')) ? $in['ogImage'] : '',
        'google' => $code($in['google'] ?? ''), 'bing' => $code($in['bing'] ?? ''), 'ga' => preg_match('/^(G|GT|AW|GTM)-[A-Z0-9]{4,20}$/i', $str($in['ga'] ?? '')) ? strtoupper($str($in['ga'])) : '',
        'noindex' => !empty($in['noindex']), 'nofest' => !empty($in['nofest']), 'headCode' => mb_substr((string)($in['headCode'] ?? ''), 0, 5000), 'org' => [], 'pages' => [], 'faq' => []];
  foreach(array_keys(seoDefaults()['org']) as $k)
    $o['org'][$k] = in_array($k, ['instagram', 'facebook', 'youtube', 'linkedin']) ? $url($in['org'][$k] ?? '') : $str($in['org'][$k] ?? '', 200);
  foreach(array_keys(SEO_PAGES) as $p)
    $o['pages'][$p] = ['title' => $str($in['pages'][$p]['title'] ?? '', 120), 'description' => $str($in['pages'][$p]['description'] ?? '', 320), 'keywords' => $str($in['pages'][$p]['keywords'] ?? '', 300)];
  foreach(array_slice((array)($in['faq'] ?? []), 0, 20) as $f)
    if(is_array($f) && ($q = $str($f[0] ?? '', 200)) !== '' && ($a = $str($f[1] ?? '', 1000)) !== '') $o['faq'][] = [$q, $a];
  return $o;
}

// the link-preview picture tags (WhatsApp, Facebook, X, LinkedIn). Width, height and type are given so the
// picture shows on the very first share - without them WhatsApp / Facebook often leave it out.
function ogImageTags($url, $alt = ""){
  if(!$url) return '';
  $e = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES);
  $t = '<meta property="og:image" content="'.$e($url).'">';
  if(strpos($url, 'https://') === 0) $t .= '<meta property="og:image:secure_url" content="'.$e($url).'">';
  $path = parse_url($url, PHP_URL_PATH) ?: '';
  $rel = ltrim(substr($path, strlen(basePath())), '/'); // e.g. uploads/abc.png or dist/brand/share.jpg
  $file = dirname(__DIR__).'/'.$rel;
  if($rel !== '' && strpos($rel, '..') === false && is_file($file) && ($i = @getimagesize($file)))
    $t .= '<meta property="og:image:type" content="'.$e($i['mime']).'"><meta property="og:image:width" content="'.$i[0].'"><meta property="og:image:height" content="'.$i[1].'">';
  return $t.'<meta property="og:image:alt" content="'.$e($alt ?: SITE_NAME).'"><meta name="twitter:image" content="'.$e($url).'">';
}
