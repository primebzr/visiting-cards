<?php
// Public showcase of customer cards (plain web page - intentionally NOT a PWA: no manifest, no service worker).
// Each slide opens that customer's own installable card in a new tab.
require __DIR__.'/api/config.php';
$base = basePath();
$e = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES);
$cards = [];
$per = 24; $pg = max(1, (int)($_GET['p'] ?? 1)); $pages = 1; // 24 cards per page
try {
  $pages = max(1, (int)ceil(db()->query('SELECT COUNT(*) FROM cards WHERE '.REAL_CARDS)->fetchColumn() / $per));
  $pg = min($pg, $pages);
  $cards = db()->query('SELECT slug, data FROM cards WHERE '.REAL_CARDS." ORDER BY id DESC LIMIT $per OFFSET ".(($pg - 1) * $per))->fetchAll();
}
catch(Exception $x) { $err = 'Could not load cards - is MySQL running?'; }

$PRESET = ['legal' => '#c9a14a', 'blood' => '#d61f26', 'dental' => '#0d4fa3', 'tech' => '#0b3a8f', 'gym' => '#e11d48', 'salon' => '#db2777',
  'food' => '#ea580c', 'jewel' => '#c9a24a', 'green' => '#12814d', 'edu' => '#6d28d9', 'custom' => '#7c3aed'];
$DARK = ['legal' => ['#2a2318', '#0f0d09', '#f4ead8', '#8a6a24'], 'gym' => ['#2b0d15', '#0f0f12', '#f6eef0', '#be123c'], 'jewel' => ['#6b1530', '#4a0d1f', '#f7ecd9', '#8a5a14']]; // hero gradient, tile, accent text
function mixHex($a, $b, $t){
  [$a, $b] = [sscanf($a, '#%02x%02x%02x'), sscanf($b, '#%02x%02x%02x')];
  return vsprintf('#%02x%02x%02x', array_map(fn($i) => round($a[$i] + ($b[$i] - $a[$i]) * $t), [0, 1, 2]));
}
$icon = [
  'phone' => '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
  'chat'  => '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>',
  'mail'  => '<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>',
  'pin'   => '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
];
$svg = fn($k, $c = '') => '<svg class="'.$c.'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'.$icon[$k].'</svg>';
?><!doctype html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<?php $seo = seoSettings(); $sp = $seo['pages']['customers']; $canon = origin().$base.'customers' ?>
<title><?= $e($sp['title']).($pg > 1 ? ' - Page '.$pg : '') ?></title>
<meta name="description" content="<?= $e($sp['description']) ?>">
<?php if($sp['keywords']): ?><meta name="keywords" content="<?= $e($sp['keywords']) ?>"><?php endif ?>
<meta name="robots" content="<?= $seo['noindex'] ? 'noindex, nofollow' : 'index, follow, max-image-preview:large' ?>">
<link rel="canonical" href="<?= $e($canon.($pg > 1 ? '?p='.$pg : '')) ?>">
<meta property="og:type" content="website"><meta property="og:site_name" content="<?= $e(SITE_NAME) ?>">
<meta property="og:title" content="<?= $e($sp['title']) ?>"><meta property="og:description" content="<?= $e($sp['description']) ?>">
<meta property="og:url" content="<?= $e($canon) ?>"><meta property="og:image" content="<?= $e(origin().$base.($seo['ogImage'] ? 'uploads/'.$seo['ogImage'] : 'dist/brand/app-icon.png')) ?>">
<?php if($seo['google']): ?><meta name="google-site-verification" content="<?= $e($seo['google']) ?>"><?php endif ?>
<?php if($seo['bing']): ?><meta name="msvalidate.01" content="<?= $e($seo['bing']) ?>"><?php endif ?>
<?php if($seo['ga']): ?><script async src="https://www.googletagmanager.com/gtag/js?id=<?= $e($seo['ga']) ?>"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag("js",new Date());gtag("config","<?= $e($seo['ga']) ?>")</script><?php endif ?>
<?= $seo['headCode'] ?>
<link rel="icon" href="<?= $e($base) ?>dist/brand/favicon.png">
<meta name="theme-color" content="#f5ecd9">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&family=Inter:wght@400;500;600;700&family=Cinzel:wght@700&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box}
body{margin:0;font-family:Poppins,system-ui,sans-serif;color:#14213d;background:#f4f6fb}
a{color:inherit;text-decoration:none}
.wrap{max-width:1180px;margin:0 auto;padding-inline:16px}
.nav{background:#fff;border-bottom:1px solid #e5e9f2}
.nav .wrap{display:flex;align-items:center;justify-content:space-between;height:62px}
.brand{font-weight:700;font-size:18px;color:#0b3a8f}
.btn{display:inline-flex;align-items:center;gap:8px;background:#0b3a8f;color:#fff;padding:11px 20px;border-radius:12px;font-weight:600;font-size:14px}
.hero{text-align:center;padding:56px 16px 26px}
.pill{display:inline-block;background:#fff3d6;color:#8a5a00;padding:6px 14px;border-radius:999px;font-size:13px;font-weight:600}
.hero h1{font-size:clamp(30px,5vw,48px);line-height:1.1;margin:14px 0 10px}
.hero h1 span{color:#0b3a8f}
.hero p{color:#64748b;font-size:17px;max-width:620px;margin:0 auto}

/* slider */
.slider{position:relative;padding:20px 0 10px}
.track{display:flex;gap:22px;overflow-x:auto;scroll-snap-type:x mandatory;scroll-behavior:smooth;padding:14px 16px 30px;scrollbar-width:none}
.track::-webkit-scrollbar{display:none}
.slide{flex:0 0 280px;scroll-snap-align:start;background:#fff;border-radius:26px;overflow:hidden;box-shadow:0 12px 30px rgba(20,33,61,.12);transition:transform .25s,box-shadow .25s;display:flex;flex-direction:column}
.slide:hover{transform:translateY(-6px);box-shadow:0 20px 40px rgba(20,33,61,.2)}
.s-top{position:relative;height:150px;background:linear-gradient(150deg,var(--dk),var(--p));border-radius:0 0 50% 50%/0 0 30px 30px;padding:14px 16px;color:#fff}
.s-top.dark{background:linear-gradient(150deg,var(--h1),var(--dk));box-shadow:0 4px 0 var(--p)}
.s-brand{position:relative;display:flex;align-items:center;gap:8px;font-weight:600;font-size:14px;line-height:1.2}
.s-brand img{width:34px;height:34px;object-fit:contain;background:#fff;border-radius:8px;padding:3px}
.s-top.dark .s-brand small{color:var(--p)}
.s-brand small{display:block;font-weight:400;font-size:11px;opacity:.85}
.s-photo{position:absolute;left:50%;bottom:-52px;transform:translateX(-50%);width:110px;height:110px;border-radius:50%;background:#fff;padding:4px;box-shadow:0 0 0 3px var(--p),0 8px 20px rgba(0,0,0,.2)}
.s-photo img,.s-photo span{width:100%;height:100%;border-radius:50%;object-fit:cover;display:grid;place-items:center;background:var(--tile);color:var(--p);font-size:44px;font-weight:700}
.s-body{padding:62px 18px 20px;text-align:center;flex:1;display:flex;flex-direction:column}
.s-body h3{margin:0;font-size:20px}
.s-title{color:var(--accent);font-weight:600;font-size:13px;margin:2px 0}
.s-tag{color:#64748b;font-size:12px;font-style:italic;margin:0 0 14px;min-height:18px}
.s-acts{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:16px}
.s-acts span{display:grid;place-items:center;height:44px;border-radius:12px;background:var(--tile);color:var(--accent)}
.s-acts svg{width:20px;height:20px}
.s-btn{margin-top:auto;display:block;background:var(--p);color:var(--on-p);padding:12px;border-radius:999px;font-weight:600;font-size:14px}
.s-url{display:block;font-size:11px;color:#94a3b8;margin-top:8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.arrow{position:absolute;top:50%;transform:translateY(-50%);width:48px;height:48px;border-radius:50%;border:0;background:#fff;box-shadow:0 6px 18px rgba(20,33,61,.18);cursor:pointer;display:grid;place-items:center;z-index:2;color:#0b3a8f}
.arrow svg{width:22px;height:22px}
.arrow.prev{left:-12px}.arrow.next{right:-12px}
.dots{display:flex;justify-content:center;gap:8px}
.dots button{width:9px;height:9px;border-radius:99px;border:0;background:#cbd5e1;padding:0;cursor:pointer;transition:width .25s;position:relative}
.dots button::after{content:"";position:absolute;inset:-10px}
.dots button.on{width:26px;background:#0b3a8f}

.how{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin:46px auto}
.how div{background:#fff;border-radius:18px;padding:22px;box-shadow:0 2px 12px rgba(20,33,61,.06)}
.how b{display:block;font-size:16px;margin-bottom:4px}
.how i{display:inline-grid;place-items:center;width:34px;height:34px;border-radius:50%;background:#0b3a8f;color:#fff;font-style:normal;font-weight:700;margin-bottom:10px}
.how p{margin:0;color:#64748b;font-size:14px}
.cta{text-align:center;background:linear-gradient(120deg,#061f52,#0b3a8f);color:#fff;border-radius:24px;padding:40px 20px;margin-bottom:40px}
.cta h2{margin:0 0 8px;font-size:28px}
.cta p{margin:0 0 20px;opacity:.85}
.cta .btn{background:#ffc531;color:#14213d}
.empty{text-align:center;color:#64748b;padding:40px}
footer{text-align:center;color:#94a3b8;font-size:13px;padding:0 16px 30px}
.wa-fab{position:fixed;right:18px;bottom:18px;z-index:90;width:60px;height:60px;border-radius:50%;background:#25d366;color:#fff;display:grid;place-items:center;box-shadow:0 8px 24px rgba(37,211,102,.45)}
.wa-fab svg{width:32px;height:32px}
@media (max-width:700px){.how{grid-template-columns:1fr}.arrow{display:none}.slide{flex-basis:78vw;max-width:300px}}

/* Tip-Top-NFC brand: cream + gold (same as tip-top-nfc cream theme) */
:root{--gold-grad:linear-gradient(135deg,#6f5310 0%,#c49a26 45%,#7d6116 100%);--btn-grad:linear-gradient(135deg,#c9a02c 0%,#a57d18 55%,#7d6116 100%);--line:rgba(125,97,22,.25)}
body{background:#f5ecd9;color:#262626;font-family:Inter,system-ui,sans-serif}
.nav{background:rgba(251,246,234,.93);border-bottom:1px solid var(--line)}
.brand{display:flex;align-items:center;gap:8px;font-family:Cinzel,'Playfair Display',Georgia,serif}
.brand img{width:36px;height:36px;object-fit:contain}
.brand span{background:var(--gold-grad);-webkit-background-clip:text;background-clip:text;color:transparent}
.btn{background:var(--btn-grad);color:#fff}
.pill{background:#fbf6ea;color:#8a6914;border:1px solid var(--line)}
.hero h1{color:#1f1708;font-family:Cinzel,'Playfair Display',Georgia,serif}
.hero h1 span{background:var(--gold-grad);-webkit-background-clip:text;background-clip:text;color:transparent}
.hero p{color:#6b6b6b}
.slide{box-shadow:0 12px 30px rgba(60,40,10,.18)}
.arrow{background:#fbf6ea;color:#8a6914;box-shadow:0 0 0 1px var(--line),0 6px 18px rgba(60,40,10,.15)}
.dots button{background:#e3d3b1}.dots button.on{background:#a57d18}
.pages{display:flex;justify-content:center;align-items:center;gap:14px;margin-top:16px;font-size:14px;color:#6b6b6b}
.pages a{color:#8a6914;font-weight:600;text-decoration:none;padding:8px 14px;border:1px solid rgba(125,97,22,.3);border-radius:999px;background:#fbf6ea}
.how div{background:#fbf6ea;border:1px solid var(--line);box-shadow:none}
.how b{color:#1f1708}.how p{color:#6b6b6b}
.how i{background:var(--btn-grad);color:#fff}
.cta{background:#fbf6ea;border:1px solid var(--line);color:#1f1708}
.cta h2{font-family:Cinzel,'Playfair Display',Georgia,serif}
.cta p{color:#6b6b6b}
.cta .btn{background:var(--btn-grad);color:#fff}
.empty,footer{color:#6b6b6b}
.legal{display:flex;flex-wrap:wrap;justify-content:center;gap:6px 18px;margin-bottom:8px}.legal a{color:#262626}.legal a:hover{color:#8a6914}
<?= FOOT_CSS ?>
.wa{position:fixed;right:18px;bottom:calc(18px + env(safe-area-inset-bottom,0px));width:58px;height:58px;border-radius:50%;background:#25d366;display:grid;place-items:center;box-shadow:0 8px 24px rgba(37,211,102,.4);z-index:30}
.wa svg{width:30px;height:30px;fill:#fff}
</style>
</head>
<body>
<header class="nav"><div class="wrap">
  <a class="brand" href="<?= $e($base) ?>"><img src="<?= $e($base) ?>dist/brand/emblem-sm.png" alt="" width="36" height="36"><span><?= $e(SITE_NAME) ?></span></a>
  <a class="btn" href="<?= $e($base) ?>create-my-card">Create My Card</a>
</div></header>

<section class="hero wrap">
  <span class="pill">NFC + QR Smart Cards</span>
  <h1>Digital Cards of Our <span>Happy Customers</span></h1>
  <p>Tap any card to open it - each one works like an app and can be added to the home screen. <a href="<?= $e($base) ?>cards" style="color:#a57d18;font-weight:600">Browse cards by profession and city</a></p>
</section>

<?php if(!empty($err)): ?><p class="empty"><?= $e($err) ?></p>
<?php elseif(!$cards): ?><p class="empty">No customer cards yet.</p>
<?php else: ?>
<section class="slider wrap">
  <button class="arrow prev" aria-label="Previous"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 18 9 12 15 6"/></svg></button>
  <div class="track" id="track">
  <?php foreach($cards as $row):
    $d = json_decode($row['data'], true) ?: [];
    $theme = $d['theme'] ?? 'tech';
    $p = preg_match('/^#[0-9a-f]{6}$/i', $d['primary'] ?? '') ? $d['primary'] : ($PRESET[$theme] ?? '#0b3a8f');
    $dark = $DARK[$theme] ?? null;
    [$r, $g, $b] = sscanf($p, '#%02x%02x%02x');
    $vars = sprintf('--p:%s;--dk:%s;--tile:%s;--accent:%s;--on-p:%s', $p, $dark ? $dark[1] : mixHex($p, '#000000', .45), $dark ? $dark[2] : mixHex($p, '#ffffff', .9),
      $dark ? $dark[3] : $p, (0.299 * $r + 0.587 * $g + 0.114 * $b) / 255 > .6 ? '#17140f' : '#ffffff');
    if($dark) $vars .= ';--h1:'.$dark[0];
    $url = cardUrl($row['slug']);
    $name = $d['name'] ?? ''; $brand = ($d['business'] ?? '') ?: $name;
  ?>
    <a class="slide" href="<?= $e($url) ?>" style="<?= $vars ?>">
      <div class="s-top<?= $dark ? ' dark' : '' ?>">
        <div class="s-brand">
          <?php if(!empty($d['logo'])): ?><img src="<?= $e($base.'uploads/'.$d['logo']) ?>" alt=""><?php endif; ?>
          <span><?= $e($brand) ?><small><?= $e($d['tagline'] ?? '') ?></small></span>
        </div>
        <div class="s-photo"><?php if(!empty($d['photo'])): ?><img src="<?= $e($base.'uploads/'.$d['photo']) ?>" alt="<?= $e($name) ?>" loading="lazy"><?php
          else: ?><span><?= $e(mb_substr(preg_replace('/^(adv|dr|mr|mrs|ms)\.?\s+/i', '', $name), 0, 1)) ?></span><?php endif; ?></div>
      </div>
      <div class="s-body">
        <h3><?= $e($name) ?></h3>
        <p class="s-title"><?= $e($d['title'] ?? '') ?></p>
        <p class="s-tag"><?= $e($brand !== $name ? $brand : ($d['address'] ?? '')) ?></p>
        <div class="s-acts"><span><?= $svg('phone') ?></span><span><?= $svg('chat') ?></span><span><?= $svg('mail') ?></span><span><?= $svg('pin') ?></span></div>
        <span class="s-btn">Open Card &rarr;</span>
        <span class="s-url"><?= $e(preg_replace('#^https?://#', '', $url)) ?></span>
      </div>
    </a>
  <?php endforeach; ?>
  </div>
  <button class="arrow next" aria-label="Next"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"/></svg></button>
  <div class="dots" id="dots"></div>
  <?php if($pages > 1): ?><nav class="pages">
    <?php if($pg > 1): ?><a href="?p=<?= $pg - 1 ?>">&larr; Previous</a><?php endif; ?>
    <span>Page <?= $pg ?> of <?= $pages ?></span>
    <?php if($pg < $pages): ?><a href="?p=<?= $pg + 1 ?>">Next &rarr;</a><?php endif; ?>
  </nav><?php endif; ?>
</section>
<?php endif; ?>

<section class="wrap">
  <div class="how">
    <div><i>1</i><b>Scan or Tap</b><p>Scan the QR code or tap the NFC card with any phone.</p></div>
    <div><i>2</i><b>Card Opens</b><p>Call, WhatsApp, location, services and reviews - in one tap.</p></div>
    <div><i>3</i><b>Save as App</b><p>Add the card to the home screen and open it anytime like an app.</p></div>
  </div>
  <div class="cta">
    <h2>Want a card like these?</h2>
    <p>Create your smart digital card in a few minutes.</p>
    <a class="btn" href="<?= $e($base) ?>create-my-card">Create Your Card &rarr;</a>
  </div>
</section>
<?= siteFooterHtml() ?>
<script>
(() => {
  const track = document.getElementById('track'); if (!track) return
  const slides = [...track.children], dots = document.getElementById('dots')
  const step = () => slides[0].offsetWidth + 22
  const go = i => track.scrollTo({ left: Math.max(0, i) * step() })
  const current = () => Math.round(track.scrollLeft / step())
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  slides.forEach((_, i) => { const b = document.createElement('button'); b.setAttribute('aria-label', 'Card ' + (i + 1)); b.onclick = () => go(i); dots.append(b) })
  const mark = () => [...dots.children].forEach((d, i) => d.classList.toggle('on', i === Math.min(current(), slides.length - 1)))
  track.addEventListener('scroll', () => requestAnimationFrame(mark)); mark()
  const atEnd = () => track.scrollLeft + track.clientWidth >= track.scrollWidth - 5
  document.querySelector('.prev').onclick = () => go(current() - 1)
  document.querySelector('.next').onclick = () => atEnd() ? go(0) : go(current() + 1)
  // autoplay, paused while the visitor hovers or touches the slider
  let paused = false
  const area = track.parentElement
  area.addEventListener('mouseenter', () => paused = true); area.addEventListener('mouseleave', () => paused = false)
  area.addEventListener('touchstart', () => paused = true, { passive: true })
  if (!calm) setInterval(() => { if (!paused && !document.hidden) atEnd() ? go(0) : go(current() + 1) }, 3500)
})()
</script>
</body>
</html>
