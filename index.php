<?php
// Serves the built React app (dist/index.html) for every page, with the SEO done on the server: title, description, keywords,
// canonical link, robots, share preview (Open Graph / Twitter), structured data (JSON-LD), Google / Bing verification, Analytics,
// and the page's main text as plain HTML (read by search engines and link previews; React replaces it when the app starts).
// Also answers /sitemap.xml and /robots.txt. The SEO texts are edited in Admin -> SEO.
require __DIR__.'/api/config.php';
$base = basePath();
$site = origin().$base;
$path = rawurldecode(substr(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH), strlen($base) - 1));
$seo = seoSettings();
$e = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES);

if($path === '/robots.txt'){
  header('Content-Type: text/plain; charset=utf-8');
  echo "User-agent: *\n".($seo['noindex'] ? "Disallow: /\n" : "Disallow: {$base}admin\nDisallow: {$base}login\nDisallow: {$base}account\nDisallow: {$base}signup\nDisallow: {$base}fill/\nDisallow: {$base}dashboard\n")."\nSitemap: {$site}sitemap.xml\n";
  exit;
}
if($path === '/sitemap.xml'){
  header('Content-Type: application/xml; charset=utf-8');
  $u = fn($loc, $mod, $pri) => '<url><loc>'.$e($loc).'</loc>'.($mod ? '<lastmod>'.date('Y-m-d', strtotime($mod)).'</lastmod>' : '').'<priority>'.$pri.'</priority></url>';
  $x = '<?xml version="1.0" encoding="UTF-8"?>'."\n".'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">';
  foreach(SEO_PAGES as $k => [$p]) $x .= $u($site.$p, '', ['home' => '1.0', 'create' => '0.9', 'customers' => '0.8', 'blog' => '0.8', 'how' => '0.8', 'about' => '0.6', 'contact' => '0.6', 'faq' => '0.7'][$k] ?? '0.3');
  foreach(db()->query('SELECT slug, updated FROM cards WHERE '.REAL_CARDS.' ORDER BY id DESC LIMIT 45000') as $r) $x .= $u(cardUrl($r['slug']), $r['updated'], '0.7');
  foreach(db()->query("SELECT slug, updated FROM posts WHERE status='published' AND published <= NOW() ORDER BY published DESC LIMIT 5000") as $r) $x .= $u(postUrl($r['slug']), $r['updated'], '0.6');
  $x .= $u(dirUrl(), '', '0.8');
  foreach(dirPages() as $p) $x .= $u($p, '', '0.6'); // directory pages with 2+ cards
  echo $x.'</urlset>';
  exit;
}

$html = @file_get_contents(__DIR__.'/dist/index.html');
if(!$html){ http_response_code(500); exit('App not built yet. Run: cd frontend && npm install && npm run build'); }

$slug = subdomainSlug();
if(!$slug && preg_match('#^/c/([A-Za-z0-9-]+)/?$#', $path, $m)){
  if($m[1] !== strtolower($m[1])){ header('Location: '.cardUrl(strtolower($m[1])), true, 301); exit; } // /c/SmileCare -> /c/smilecare
  $slug = $m[1];
}
$card = null;
try { if($slug) $card = approvedCard($slug); } catch(Exception $x) {}
// an old link of a card (printed NFC / QR cards) -> its current link; a deleted card's link stays dead (never another business)
if($slug && !$card){
  try {
    $h = db()->prepare("SELECT c.slug FROM slug_history h JOIN cards c ON c.id=h.card_id WHERE h.slug=? AND h.card_id>0 AND c.status='approved' AND c.slug<>h.slug"); $h->execute([$slug]);
    if($to = $h->fetchColumn()){ header('Location: '.cardUrl($to), true, 301); exit; }
  } catch(Exception $x) {}
}
// card fields with empty defaults (older cards don't have every field)
$d = $card ? (json_decode($card['data'], true) ?: []) + array_fill_keys(['name', 'title', 'qualification', 'business', 'tagline', 'about', 'phone', 'email', 'address',
  'mapUrl', 'photo', 'logo', 'icon', 'primary', 'offerType', 'seoTitle', 'seoDesc', 'seoKeywords'], '') : null;
$appKey = !$card && preg_match('#^/(admin|login|account|signup)(/|$)#', $path) ? 'admin' : ''; // the admin panel installs as its own app
$installable = $card || $appKey; // only digital cards and the admin panel are apps - the public website is not
$private = (bool)preg_match('#^/(admin|login|account|signup|fill|dashboard)(/|$)#', $path);
$pageKey = array_search(trim($path, '/'), array_map(fn($p) => $p[0], SEO_PAGES), true);
$found = $card || $private || $pageKey !== false;
$sample = !empty($d['sample']); // sample card: kept out of Google
if(!$found) http_response_code(404); // unknown page or a card that is not live: the app shows "not found"

$org = $seo['org'];
// the schema.org type Google understands for each business type ("Dentist", "Restaurant"...), else its group's type
function schemaType($key, $group){
  static $byKey = ['dentist' => 'Dentist', 'doctor' => 'Physician', 'child-dr' => 'Physician', 'gyno' => 'Physician', 'ortho' => 'Physician', 'skin' => 'Physician',
    'ent' => 'Physician', 'eye' => 'Physician', 'hospital' => 'Hospital', 'nursing' => 'MedicalClinic', 'lab' => 'DiagnosticLab', 'pharmacy' => 'Pharmacy',
    'optical' => 'Optician', 'vet' => 'VeterinaryCare', 'spa' => 'DaySpa', 'tattoo' => 'TattooParlor', 'gym' => 'ExerciseGym', 'trainer' => 'ExerciseGym',
    'school' => 'School', 'playschool' => 'Preschool', 'lawyer' => 'LegalService', 'ca' => 'AccountingService', 'tax' => 'AccountingService',
    'insurance' => 'InsuranceAgency', 'loan' => 'FinancialService', 'electrician' => 'Electrician', 'plumber' => 'Plumber', 'painter' => 'HousePainter',
    'ac-repair' => 'HVACBusiness', 'contractor' => 'GeneralContractor', 'laundry' => 'DryCleaningOrLaundry', 'travel' => 'TravelAgency', 'tours' => 'TravelAgency',
    'property' => 'RealEstateAgent', 'builder' => 'RealEstateAgent', 'hotel' => 'Hotel', 'pg' => 'LodgingBusiness', 'car-service' => 'AutoRepair',
    'bike-service' => 'AutoRepair', 'car-wash' => 'AutoWash', 'car-dealer' => 'AutoDealer', 'bike-showroom' => 'MotorcycleDealer', 'auto-parts' => 'AutoPartsStore',
    'tyres' => 'AutoPartsStore', 'restaurant' => 'Restaurant', 'dhaba' => 'Restaurant', 'pizza' => 'Restaurant', 'fastfood' => 'FastFoodRestaurant',
    'cafe' => 'CafeOrCoffeeShop', 'bakery' => 'Bakery', 'icecream' => 'IceCreamShop', 'grocery' => 'GroceryStore', 'clothing' => 'ClothingStore',
    'saree' => 'ClothingStore', 'kidswear' => 'ClothingStore', 'footwear' => 'ShoeStore', 'jewellery' => 'JewelryStore', 'artificial' => 'JewelryStore',
    'mobile-shop' => 'ElectronicsStore', 'electronics' => 'ElectronicsStore', 'computer-shop' => 'ComputerStore', 'furniture' => 'FurnitureStore',
    'mattress' => 'FurnitureStore', 'hardware' => 'HardwareStore', 'electrical' => 'HardwareStore', 'paint-shop' => 'HardwareStore', 'sanitary' => 'HardwareStore',
    'building-material' => 'HardwareStore', 'books' => 'BookStore', 'stationery' => 'OfficeEquipmentStore', 'toys' => 'ToyStore', 'pet-shop' => 'PetStore',
    'nursery' => 'GardenStore', 'home-decor' => 'HomeGoodsStore', 'kitchenware' => 'HomeGoodsStore', 'cycle-shop' => 'BikeStore',
    'sports-shop' => 'SportingGoodsStore', 'wholesale' => 'WholesaleStore', 'watch' => 'JewelryStore',
    'mobile-repair' => 'LocalBusiness', 'laptop-repair' => 'LocalBusiness', 'tailor' => 'LocalBusiness', 'architect' => 'ProfessionalService',
    'maid' => 'LocalBusiness', 'security' => 'LocalBusiness', 'photographer' => 'ProfessionalService'];
  static $byGroup = ['health' => 'MedicalClinic', 'beauty' => 'BeautySalon', 'fitness' => 'SportsActivityLocation', 'education' => 'EducationalOrganization',
    'professional' => 'ProfessionalService', 'home' => 'HomeAndConstructionBusiness', 'auto' => 'AutomotiveBusiness', 'food' => 'FoodEstablishment', 'shop' => 'Store'];
  return $byKey[$key] ?? $byGroup[$group] ?? 'LocalBusiness';
}

// how people may type our name (Tip-Top-NFC, Tip Top NFC, TipTopNFC) - helps Google match brand searches
function brandNames(){
  $n = SITE_NAME; $a = [str_replace('-', ' ', $n), str_replace(['-', ' '], '', $n)];
  return array_values(array_unique(array_filter($a, fn($x) => $x !== $n)));
}
// social profile links (a bare "instagram.com" is not a profile)
$sameAs = fn($a) => array_values(array_filter([$a['instagram'] ?? '', $a['facebook'] ?? '', $a['youtube'] ?? '', $a['linkedin'] ?? '', $a['twitter'] ?? ''],
  fn($u) => preg_match('#^https?://[^/]+/[^/?\#]+#', $u)));
$cut = fn($s, $n) => mb_strlen($s = trim(preg_replace('/\s+/', ' ', (string)$s))) > $n ? rtrim(mb_substr($s, 0, $n - 1)).'…' : $s;
$ld = []; // JSON-LD blocks
$body = ''; // the page's main text as plain HTML

if($card){
  $parts = explode(',', $d['address'] ?? '');
  $city = trim(end($parts));
  $who = $d['name'].($d['title'] ? ' - '.$d['title'] : '');
  $biz = $d['business'] && $d['business'] !== $d['name'] ? $d['business'] : '';
  $where = trim($biz.($city && stripos($biz, $city) === false ? ', '.$city : ''), ', ');
  // Google shows about 60-65 characters: drop the city, then the business, if the title is longer
  $title = $d['seoTitle'] ?: (function() use ($who, $where, $biz){
    foreach([$who.($where ? ' | '.$where : ''), $who.($biz ? ' | '.$biz : ''), $who] as $t) if(mb_strlen($t) <= 65) return $t;
    return $who;
  })();
  $desc = $d['seoDesc'] ?: $cut(implode(' ', array_filter([$d['tagline'], $d['about']])) ?: $who, 160);
  $items = array_column($d['services'] ?? [], 'title');
  $keys = $d['seoKeywords'] ?: implode(', ', array_filter(array_merge([$d['business'], $d['title'], $city], array_slice($items, 0, 6))));
  $canon = cardUrl($card['slug']);
  // the picture WhatsApp, Facebook etc. show when the card link is shared: the customer's logo first, then their app icon,
  // then their photo; a card with none of them shows the Tip-Top logo
  $pic = ($d['logo'] ?? '') ?: (($d['icon'] ?? '') ?: ($d['photo'] ?? ''));
  $img = $pic ? $site.'uploads/'.$pic : $site.'dist/brand/app-icon.png';
  $r = db()->prepare("SELECT COUNT(*) n, AVG(rating) a FROM testimonials WHERE card_id=? AND status='approved'"); $r->execute([$card['id']]); $r = $r->fetch();
  $products = false; // service based cards (Tip-Top-NFC has no shop mode)
  $type = bizTypes()[$d['businessType'] ?? ''] ?? null;
  // photo and logo for Google (result thumbnail, Google Images, the business panel)
  $pics = array_values(array_unique(array_filter([$d['photo'] ? $site.'uploads/'.$d['photo'] : '', $d['logo'] ? $site.'uploads/'.$d['logo'] : ''])));
  if(!$sample) $ld[] = array_filter(['@context' => 'https://schema.org', '@type' => schemaType($d['businessType'] ?? '', $type['group'] ?? ''),
    'name' => $d['business'] ?: $d['name'], 'url' => $canon, 'image' => $pics ? (count($pics) > 1 ? $pics : $pics[0]) : null,
    'logo' => $d['logo'] ? $site.'uploads/'.$d['logo'] : null,
    'description' => $desc, 'telephone' => $d['phone'] ?: null, 'email' => $d['email'] ?: null,
    'address' => $d['address'] ? array_filter(['@type' => 'PostalAddress', 'streetAddress' => $d['address'], 'addressLocality' => $city ?: null, 'addressCountry' => 'IN']) : null,
    'hasMap' => $d['mapUrl'] ?: null, 'sameAs' => $sameAs($d) ?: null,
    'employee' => array_filter(['@type' => 'Person', 'name' => $d['name'], 'jobTitle' => $d['title'] ?: null]),
    'aggregateRating' => $r['n'] > 0 ? ['@type' => 'AggregateRating', 'ratingValue' => round($r['a'], 1), 'reviewCount' => (int)$r['n'], 'bestRating' => 5] : null,
    'makesOffer' => $items ? array_map(fn($t) => ['@type' => 'Offer', 'itemOffered' => ['@type' => $products ? 'Product' : 'Service', 'name' => $t]], array_slice($items, 0, 20)) : null,
  ]);
  // the card page belongs to our website and brand (Google ties every card back to Tip-Top-NFC)
  $ld[] = ['@context' => 'https://schema.org', '@type' => 'ProfilePage', 'url' => $canon, 'name' => $d['business'] ?: $d['name'],
    'isPartOf' => ['@type' => 'WebSite', '@id' => $site.'#website', 'name' => SITE_NAME, 'url' => $site],
    'publisher' => ['@type' => 'Organization', '@id' => $site.'#org', 'name' => $org['name'], 'url' => $site, 'logo' => $site.'dist/brand/app-icon.png']];
  // Home > Cards > profession (in city) > this card: links the card into our site
  $citySlug = slugify(cityOf($d['address']));
  $crumbs = array_filter([['Home', $site], ['Cards', dirUrl()], $type ? [$type['label'], dirUrl($d['businessType'])] : null,
    $type && $citySlug ? [$type['label'].' in '.cityOf($d['address']), dirUrl($d['businessType'], $citySlug)] : null, [$d['business'] ?: $d['name'], $canon]]);
  $ld[] = crumbsLd(array_values($crumbs));
  $list = '';
  foreach($d['services'] ?? [] as $s) $list .= '<li><b>'.$e($s['title']).'</b>'.(!empty($s['price']) ? ' - ₹'.$e($s['price']) : '').(!empty($s['desc']) ? ': '.$e($s['desc']) : '').'</li>';
  $alt = trim($d['name'].($d['business'] && $d['business'] !== $d['name'] ? ' - '.$d['business'] : '').($city ? ', '.$city : ''));
  $body = ($d['photo'] ? '<img src="'.$e($site.'uploads/'.$d['photo']).'" alt="'.$e($alt).'" width="160" height="160">' : '')
    .($d['logo'] ? '<img src="'.$e($site.'uploads/'.$d['logo']).'" alt="'.$e(($d['business'] ?: $d['name']).' logo').'" width="120" height="120">' : '')
    .'<h1>'.$e($d['name']).'</h1><p>'.$e(implode(' · ', array_filter([$d['title'], $d['qualification'], $d['business']]))).'</p>'.($d['tagline'] ? '<p>'.$e($d['tagline']).'</p>' : '')
    .($d['about'] ? '<h2>About</h2><p>'.$e($d['about']).'</p>' : '')
    .($list ? '<h2>'.($products ? 'Products' : 'Services').'</h2><ul>'.$list.'</ul>' : '')
    .'<h2>Contact</h2><p>'.implode('<br>', array_map($e, array_filter([$d['phone'], $d['email'], $d['address']]))).'</p>'
    .'<nav>'.implode(' › ', array_map(fn($c) => '<a href="'.$e($c[1]).'">'.$e($c[0]).'</a>', array_slice(array_values($crumbs), 0, -1))).'</nav>'
    .'<p>Digital visiting card made with <a href="'.$e($site).'">'.$e(SITE_NAME).'</a> - <a href="'.$e($site.'create-my-card').'">create your own card</a>.</p>';
} else {
  $pg = $seo['pages'][$pageKey ?: 'home'];
  $title = $private || !$found ? SITE_NAME : $pg['title'];
  $desc = $pg['description'];
  $keys = $pg['keywords'];
  $canon = $found && !$private ? $site.SEO_PAGES[$pageKey ?: 'home'][0] : '';
  $img = $seo['ogImage'] ? $site.'uploads/'.$seo['ogImage'] : $site.'dist/brand/app-icon.png';
  if($pageKey === 'home'){
    $ld[] = array_filter(['@context' => 'https://schema.org', '@type' => 'Organization', '@id' => $site.'#org', 'name' => $org['name'], 'alternateName' => brandNames(), 'url' => $site, 'logo' => $site.'dist/brand/app-icon.png',
      'telephone' => $org['phone'] ?: null, 'email' => $org['email'] ?: null, 'sameAs' => $sameAs($org) ?: null,
      'address' => $org['address'] || $org['city'] ? array_filter(['@type' => 'PostalAddress', 'streetAddress' => $org['address'] ?: null, 'addressLocality' => $org['city'] ?: null,
        'addressRegion' => $org['state'] ?: null, 'postalCode' => $org['pincode'] ?: null, 'addressCountry' => 'IN']) : null,
      'contactPoint' => ['@type' => 'ContactPoint', 'telephone' => '+'.SITE_WHATSAPP, 'contactType' => 'customer service', 'areaServed' => 'IN', 'availableLanguage' => ['en', 'hi']]]);
    $ld[] = ['@context' => 'https://schema.org', '@type' => 'WebSite', '@id' => $site.'#website', 'name' => SITE_NAME, 'alternateName' => brandNames(), 'url' => $site, 'publisher' => ['@id' => $site.'#org']];
    if($seo['faq']) $ld[] = ['@context' => 'https://schema.org', '@type' => 'FAQPage',
      'mainEntity' => array_map(fn($f) => ['@type' => 'Question', 'name' => $f[0], 'acceptedAnswer' => ['@type' => 'Answer', 'text' => $f[1]]], $seo['faq'])];
    $cards = '';
    try { foreach(db()->query('SELECT slug, data FROM cards WHERE '.REAL_CARDS.' ORDER BY id DESC LIMIT 40') as $c){ $x = json_decode($c['data'], true);
      $cards .= '<li><a href="'.$e(cardUrl($c['slug'])).'">'.$e($x['business'] ?: $x['name']).'</a> - '.$e($x['name'].($x['title'] ? ', '.$x['title'] : '')).'</li>'; } } catch(Exception $x) {}
    $faq = '';
    foreach($seo['faq'] as [$q, $a]) $faq .= '<h3>'.$e($q).'</h3><p>'.$e($a).'</p>';
    $body = '<h1>'.$e($seo['h1']).'</h1><p>'.$e($desc).'</p>'
      .($cards ? '<h2>Card designs of our customers</h2><ul>'.$cards.'</ul>' : '')
      .'<h2>How it works</h2><ol><li>Send your details</li><li>Get your card</li><li>Customers tap &amp; save</li></ol>'
      .($faq ? '<h2>Questions people ask</h2>'.$faq : '')
      .(($bp = latestPosts(6)) ? '<h2>From our blog</h2><ul>'.implode('', array_map(fn($p) => '<li><a href="'.$e(postUrl($p['slug'])).'">'.$e($p['title']).'</a></li>', $bp)).'</ul>' : '')
      .'<p><a href="'.$e($site.'create-my-card').'">Create My Card</a> · <a href="'.$e(dirUrl()).'">Browse cards</a> · <a href="'.$e($site.'customers').'">Our customers</a> · <a href="'.$e($site.'blog').'">Blog</a> · <a href="'.$e($site.'how-it-works').'">How it works</a> · <a href="'.$e($site.'faq').'">FAQ</a> · <a href="'.$e($site.'about-us').'">About us</a> · <a href="'.$e($site.'contact-us').'">Contact</a> · <a href="'.$e($site.'privacy-policy').'">Privacy</a> · <a href="'.$e($site.'terms-and-conditions').'">Terms</a></p>';
  } elseif($pageKey === 'customers'){
    $cards = '';
    try { foreach(db()->query('SELECT slug, data FROM cards WHERE '.REAL_CARDS.' ORDER BY id DESC LIMIT 300') as $c){ $x = json_decode($c['data'], true);
      $cards .= '<li><a href="'.$e(cardUrl($c['slug'])).'">'.$e($x['business'] ?: $x['name']).'</a> - '.$e($x['name'].($x['title'] ? ', '.$x['title'] : '')).'</li>'; } } catch(Exception $x) {}
    $ld[] = crumbsLd([['Home', $site], ['Card designs', $canon]]);
    $body = '<h1>Card Designs</h1><p>'.$e($desc).'</p>'.($cards ? '<ul>'.$cards.'</ul>' : '').'<p><a href="'.$e($site.'create-my-card').'">Create My Card</a> · <a href="'.$e(dirUrl()).'">Browse cards</a></p>';
  } elseif($pageKey !== false){
    $ld[] = crumbsLd([['Home', $site], [preg_replace('/\s*\|.*$/', '', $pg['title']), $canon]]);
    $body = '<h1>'.$e(preg_replace('/\s*\|.*$/', '', $pg['title'])).'</h1><p>'.$e($desc).'</p><p><a href="'.$e($site).'">'.$e(SITE_NAME).'</a></p>';
  }
}

$color = ($d['primary'] ?? '') ?: ($appKey ? '#f6f2ea' : '#f5ecd9');
// site icon: always the Tip-Top-NFC logo (a card's own icon is used only by its install manifest)
$robots = $seo['noindex'] || $private || !$found || $sample ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1';
$app = ($card ? ['card' => array_merge($d, ['id' => (int)$card['id'], 'slug' => $card['slug'], 'status' => $card['status'], 'views' => (int)$card['views'], 'url' => cardUrl($card['slug']), 'created' => $card['created']]),
  'cardStats' => ['count' => (int)$r['n'], 'avg' => round((float)$r['a'], 1)]] : []) + ['base' => $base, 'home' => BASE_DOMAIN ? 'https://'.BASE_DOMAIN.'/' : $site, 'slug' => subdomainSlug(), 'siteName' => SITE_NAME, 'whatsapp' => SITE_WHATSAPP,
  'h1' => $seo['h1'], 'faq' => $seo['faq'], 'social' => array_filter(array_intersect_key($seo['org'], array_flip(['instagram', 'facebook', 'youtube', 'linkedin']))), 'email' => $seo['org']['email'], 'titles' => array_map(fn($p) => $p['title'], $seo['pages'])];
$ga = $private ? '' : gaTag($seo['ga']);

$head = '<base href="'.$e($base).'dist/">'
  .'<meta name="description" content="'.$e($desc).'">'
  .($keys ? '<meta name="keywords" content="'.$e($keys).'">' : '')
  .'<meta name="robots" content="'.$robots.'">'
  .($canon ? '<link rel="canonical" href="'.$e($canon).'">' : '')
  .($seo['google'] ? '<meta name="google-site-verification" content="'.$e($seo['google']).'">' : '')
  .($seo['bing'] ? '<meta name="msvalidate.01" content="'.$e($seo['bing']).'">' : '')
  .'<meta property="og:type" content="'.($card ? 'profile' : 'website').'"><meta property="og:site_name" content="'.$e(SITE_NAME).'"><meta property="og:locale" content="en_IN">'
  .'<meta property="og:title" content="'.$e($title).'"><meta property="og:description" content="'.$e($desc).'">'
  .($canon ? '<meta property="og:url" content="'.$e($canon).'">' : '')
  .($img ? '<meta property="og:image" content="'.$e($img).'"><meta name="twitter:image" content="'.$e($img).'">' : '')
  .'<meta name="twitter:card" content="'.($img && !$card ? 'summary_large_image' : 'summary').'"><meta name="twitter:title" content="'.$e($title).'"><meta name="twitter:description" content="'.$e($desc).'">'
  .($installable ? '<link rel="manifest" href="'.$e($base.'api/?r=manifest'.($card ? '&slug='.$card['slug'] : '&app='.$appKey)).'">' : '')
  .'<meta name="theme-color" content="'.$e($color).'">'
  .'<link rel="icon" href="'.$e($base.'dist/brand/favicon.png').'"><link rel="apple-touch-icon" href="'.$e($base.'dist/brand/app-icon.png').'">'
  .($installable ? '<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">' : '')
  .'<meta name="apple-mobile-web-app-title" content="'.$e($d ? ($d['business'] ?: $d['name']) : ($appKey ? 'Admin' : SITE_NAME)).'">'
  .implode('', array_map(fn($j) => '<script type="application/ld+json">'.json_encode($j, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG).'</script>', $ld))
  .'<script>window.__APP__='.json_encode($app, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG).'</script>'
  // the page text below is for search engines and browsers without JavaScript; while the app loads, visitors see a branded loader instead of plain text
  .'<script>document.documentElement.className+=" js"</script>'
  .'<style>.ssr{max-width:760px;margin:0 auto;padding:28px 18px;font:16px/1.6 system-ui,sans-serif;color:#2a2418}.ssr a{color:#7d6116}.ssr img{max-width:100%;height:auto;border-radius:14px;margin:0 12px 8px 0;object-fit:cover}'
  .'.js .ssr{position:absolute!important;width:1px;height:1px;padding:0!important;margin:-1px;border:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}'
  .'.boot{display:none}.js .boot{position:fixed;inset:0;display:grid;place-items:center;background:'.($card ? '#fff' : '#fbf7ee').';z-index:1}'
  .'.boot i{width:42px;height:42px;border-radius:50%;border:3px solid rgba(165,125,24,.2);border-top-color:#a57d18;animation:bootspin .8s linear infinite}'
  .'@keyframes bootspin{to{transform:rotate(360deg)}}@media (prefers-reduced-motion:reduce){.boot i{animation-duration:2.4s}}</style>'
  .$ga.($private ? '' : $seo['headCode']);

$html = preg_replace_callback('#<title>.*?</title>#s', fn() => '<title>'.$e($title).'</title>', $html); // a callback: $1 or \\1 in a title stays as typed
$html = str_replace('<html lang="en">', '<html lang="en-IN">', $html);
$html = str_replace('<div id="root"></div>', (!$card && !$appKey && !preg_match('#^/create-my-card/?$#', $path) ? festivalHtml() : '').'<div id="root"><div class="boot" aria-hidden="true"><i></i></div>'.($body ? '<main class="ssr">'.$body.'</main>' : '').'</div>', $html);
$at = stripos($html, '<meta charset="UTF-8">');
echo $at === false ? $head.$html : substr_replace($html, $head, $at + strlen('<meta charset="UTF-8">'), 0);
