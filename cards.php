<?php
// Card directory: /cards (everything), /cards/<business type>, /cards/in-<city>, /cards/<business type>-in-<city>.
// Lists the live cards on plain server pages so Google finds every card through our site. A page needs 2+ cards to be indexed.
require __DIR__.'/api/config.php';
$base = basePath();
$site = origin().$base;
$e = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES);
$types = bizTypes();
$path = trim(rawurldecode(substr(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH), strlen($base) - 1)), '/');
$part = preg_match('#^cards/([a-z0-9-]+)$#', $path, $m) ? $m[1] : '';
$type = ''; $citySlug = '';
if(str_starts_with($part, 'in-')) $citySlug = substr($part, 3);
elseif(preg_match('/^(.+)-in-([a-z0-9-]+)$/', $part, $m) && isset($types[$m[1]])) [$type, $citySlug] = [$m[1], $m[2]];
elseif(isset($types[$part])) $type = $part;

$all = liveCards();
$cards = array_values(array_filter($all, fn($c) => (!$type || $c['type'] === $type) && (!$citySlug || $c['citySlug'] === $citySlug)));
$found = $path === 'cards' || (($type || $citySlug) && $cards);
if(!$found) http_response_code(404);
$city = $citySlug && $cards ? $cards[0]['city'] : '';
$label = $type ? $types[$type]['label'] : '';
$n = count($cards);

// counts for the profession / city links
$byType = []; $byCity = [];
foreach($all as $c){
  if($c['type'] && isset($types[$c['type']]) && (!$citySlug || $c['citySlug'] === $citySlug)) $byType[$c['type']] = ($byType[$c['type']] ?? 0) + 1;
  if($c['citySlug'] && (!$type || $c['type'] === $type)) $byCity[$c['citySlug']] = [$c['city'], ($byCity[$c['citySlug']][1] ?? 0) + 1];
}
arsort($byType);

$crumbs = [['Home', $site], ['Cards', dirUrl()]];
if($type) $crumbs[] = [$label, dirUrl($type)];
if($city) $crumbs[] = [$type ? "$label in $city" : $city, dirUrl($type, $citySlug)];
$names = implode(', ', array_slice(array_map(fn($c) => $c['business'] ?: $c['name'], $cards), 0, 3));
if(!$found){ $title = 'Page not found | '.SITE_NAME; $h1 = 'Page not found'; $intro = 'There are no live cards here yet.'; }
elseif($type && $city){
  $title = "$label in $city - Contact, Services & Reviews | ".SITE_NAME; $h1 = "$label in $city";
  $intro = "$n ".($n === 1 ? 'business' : 'businesses')." in $city with a ".SITE_NAME." digital visiting card - $names. Open a card to call, WhatsApp, see services and reviews or book directly.";
} elseif($type){
  $title = "$label - Digital Visiting Cards | ".SITE_NAME; $h1 = "$label - Digital Visiting Cards";
  $intro = "See $n live digital visiting ".($n === 1 ? 'card' : 'cards')." of {$types[$type]['title']}s and ".strtolower($label)." businesses - $names. Each card shows contact details, services, location and reviews.";
} elseif($city){
  $title = "Local Businesses in $city - Digital Visiting Cards | ".SITE_NAME; $h1 = "Digital Visiting Cards in $city";
  $intro = "$n local ".($n === 1 ? 'business' : 'businesses')." in $city use a ".SITE_NAME." NFC digital visiting card - $names. Tap a card to call, WhatsApp, get directions or save the contact.";
} else {
  $title = 'Digital Visiting Cards of Local Businesses | '.SITE_NAME; $h1 = 'Digital Visiting Cards of Local Businesses';
  $intro = "Browse $n live NFC digital visiting cards made by ".SITE_NAME." for doctors, lawyers, shops and service businesses. Open any card to call, WhatsApp or save it.";
}
$canon = $found ? dirUrl($type, $citySlug) : '';
siteHead(['title' => $title, 'desc' => mb_substr($intro, 0, 160), 'canonical' => $canon, 'noindex' => !$found || ($part && $n < 2),
  'image' => $site.'dist/brand/app-icon.png',
  'ld' => $found ? [crumbsLd($crumbs), ['@context' => 'https://schema.org', '@type' => 'ItemList', 'name' => $h1, 'numberOfItems' => $n,
    'itemListElement' => array_map(fn($c, $i) => ['@type' => 'ListItem', 'position' => $i + 1, 'url' => $c['url'], 'name' => $c['business'] ?: $c['name']], array_slice($cards, 0, 60), array_keys(array_slice($cards, 0, 60)))]] : [],
  'extra' => '<style>
.dc{display:flex;flex-direction:column;gap:12px;padding:18px;background:#fff;border:1px solid var(--line);border-radius:18px;text-decoration:none;color:inherit;transition:transform .25s,box-shadow .25s}
.dc:hover{transform:translateY(-4px);box-shadow:0 16px 34px rgba(60,40,10,.12)}
.dc-top{display:flex;align-items:center;gap:12px}
.dc-av{width:56px;height:56px;flex:none;border-radius:50%;overflow:hidden;display:grid;place-items:center;color:#fff;font-weight:700;font-size:22px;box-shadow:0 0 0 3px #fff,0 0 0 5px var(--c)}
.dc-av img{width:100%;height:100%;object-fit:cover}
.dc b{display:block;font-size:17px;color:var(--ink);line-height:1.3}
.dc small{display:block;color:var(--muted);font-size:13px}
.dc p{margin:0;font-size:14px;color:var(--txt)}
.dc em{font-style:normal;font-size:13px;font-weight:700;color:var(--gold)}
</style>']);
siteHeader();
?>
<main class="wrap">
<?php siteCrumbs($crumbs) ?>
  <section class="hero"><h1><?= $e($h1) ?></h1><p><?= $e($intro) ?></p></section>
<?php if($found): ?>
  <?php if(count($byType) > ($type ? 0 : 1) && !$type): ?><nav class="chips wrapped" aria-label="Professions">
    <?php foreach($byType as $k => $c): ?><a href="<?= $e(dirUrl($k, $citySlug)) ?>"><?= $e($types[$k]['label']) ?> (<?= $c ?>)</a><?php endforeach ?></nav><?php endif ?>
  <?php if(count($byCity) > 1 || (!$citySlug && $byCity)): ?><nav class="chips wrapped" aria-label="Cities">
    <?php foreach($byCity as $k => [$cn, $c]): ?><a class="<?= $k === $citySlug ? 'on' : '' ?>" href="<?= $e(dirUrl($type, $k)) ?>"><?= $e($cn) ?> (<?= $c ?>)</a><?php endforeach ?></nav><?php endif ?>
  <div class="grid">
  <?php foreach(array_slice($cards, 0, 120) as $c): ?>
    <a class="dc" href="<?= $e($c['url']) ?>">
      <span class="dc-top"><span class="dc-av" style="--c:<?= $e($c['primary']) ?>;background:<?= $e($c['primary']) ?>"><?= $c['photo'] ? '<img src="'.$e($site.'uploads/'.$c['photo']).'" alt="" loading="lazy">' : $e(mb_substr($c['business'] ?: $c['name'], 0, 1)) ?></span>
        <span><b><?= $e($c['business'] ?: $c['name']) ?></b><small><?= $e(implode(' · ', array_filter([$c['business'] && $c['business'] !== $c['name'] ? $c['name'] : '', $c['title'], $c['city']]))) ?></small></span></span>
      <?php if($c['items']): ?><p><?= $e(implode(', ', array_slice($c['items'], 0, 5))) ?></p><?php elseif($c['tagline']): ?><p><?= $e($c['tagline']) ?></p><?php endif ?>
      <em>Open card →</em>
    </a>
  <?php endforeach ?>
  </div>
  <div class="cta"><div><b><?= $type ? 'Are you a '.$e(strtolower($types[$type]['title'])).'?' : 'Own a business?' ?></b><p>Get your NFC + QR digital visiting card and be listed here too.</p></div>
    <a class="btn" href="<?= $e($site) ?>create-my-card">Create My Card</a></div>
<?php else: ?>
  <p><a class="btn" href="<?= $e(dirUrl()) ?>">See all cards</a></p>
<?php endif ?>
</main>
<?php siteFooter();
