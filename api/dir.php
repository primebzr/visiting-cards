<?php
// Card directory helpers (cards.php pages, sitemap, card breadcrumbs): business types, city of a card, live cards, page links.

// business types from the app (written by the frontend build: api/businesses.json)
function bizTypes(){ static $b; return $b ??= json_decode(@file_get_contents(__DIR__.'/businesses.json') ?: '{}', true) ?: []; }

// city = last part of the address, without a PIN code ("Shop 4, Karol Bagh, Delhi - 110005" -> "Delhi")
function cityOf($address){
  $parts = array_values(array_filter(array_map('trim', explode(',', (string)$address))));
  $c = trim(preg_replace('/[\s\-–]*\d{6}$/', '', $parts ? end($parts) : ''));
  return $c === '' || preg_match('/\d/', $c) ? '' : mb_convert_case($c, MB_CASE_TITLE);
}

// every live card with what the directory needs (newest first)
function liveCards(){
  static $cards;
  if($cards !== null) return $cards;
  $cards = [];
  foreach(db()->query('SELECT slug, data FROM cards WHERE '.REAL_CARDS.' ORDER BY id DESC') as $r){
    $d = json_decode($r['data'], true) ?: [];
    $city = cityOf($d['address'] ?? '');
    $cards[] = ['slug' => $r['slug'], 'url' => cardUrl($r['slug']), 'name' => $d['name'] ?? '', 'business' => $d['business'] ?? '', 'title' => $d['title'] ?? '',
      'photo' => ($d['photo'] ?? '') ?: ($d['logo'] ?? ''), 'primary' => ($d['primary'] ?? '') ?: '#a57d18', 'type' => $d['businessType'] ?? '',
      'city' => $city, 'citySlug' => slugify($city), 'items' => array_column($d['services'] ?? [], 'title'), 'tagline' => $d['tagline'] ?? ''];
  }
  return $cards;
}

// /cards, /cards/dentist, /cards/in-delhi, /cards/dentist-in-delhi
function dirUrl($type = '', $city = ''){
  $p = $type.($city ? ($type ? '-' : '').'in-'.$city : '');
  return origin().basePath().'cards'.($p ? '/'.$p : '');
}

// directory pages worth showing to Google (at least $min cards): [url => lastmod]
function dirPages($min = 2){
  $count = [];
  foreach(liveCards() as $c){
    $keys = [];
    if($c['type']) $keys[] = [$c['type'], ''];
    if($c['citySlug']) $keys[] = ['', $c['citySlug']];
    if($c['type'] && $c['citySlug']) $keys[] = [$c['type'], $c['citySlug']];
    foreach($keys as $k){ $u = dirUrl(...$k); $count[$u] = ($count[$u] ?? 0) + 1; }
  }
  return array_keys(array_filter($count, fn($n) => $n >= $min));
}
