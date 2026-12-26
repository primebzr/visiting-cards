<?php
// Shared layout for the plain server pages (blog.php, cards.php): <head> with all SEO tags, header, footer, WhatsApp button.

// $m: title, desc, canonical, image, type (website / article), noindex, keywords, ld (JSON-LD blocks), extra (more <head> HTML)
function siteHead(array $m){
  $seo = seoSettings(); $base = basePath(); $e = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES);
  $noindex = $seo['noindex'] || !empty($m['noindex']);
  echo '<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
    .'<title>'.$e($m['title']).'</title><meta name="description" content="'.$e($m['desc']).'">'
    .'<meta name="robots" content="'.($noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large, max-snippet:-1').'">'
    .(!empty($m['canonical']) ? '<link rel="canonical" href="'.$e($m['canonical']).'"><meta property="og:url" content="'.$e($m['canonical']).'">' : '')
    .(!empty($m['keywords']) ? '<meta name="keywords" content="'.$e($m['keywords']).'">' : '')
    .'<meta property="og:type" content="'.$e($m['type'] ?? 'website').'"><meta property="og:site_name" content="'.$e(SITE_NAME).'"><meta property="og:locale" content="en_IN">'
    .'<meta property="og:title" content="'.$e($m['ogTitle'] ?? $m['title']).'"><meta property="og:description" content="'.$e($m['desc']).'">'
    .(!empty($m['image']) ? '<meta property="og:image" content="'.$e($m['image']).'"><meta name="twitter:image" content="'.$e($m['image']).'">' : '')
    .'<meta name="twitter:card" content="summary_large_image">'
    .($seo['google'] ? '<meta name="google-site-verification" content="'.$e($seo['google']).'">' : '')
    .($seo['bing'] ? '<meta name="msvalidate.01" content="'.$e($seo['bing']).'">' : '')
    .implode('', array_map(fn($j) => '<script type="application/ld+json">'.json_encode($j, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG).'</script>', $m['ld'] ?? []))
    .gaTag($seo['ga'])
    .$seo['headCode']
    .'<link rel="icon" href="'.$e($base).'dist/brand/favicon.png"><meta name="theme-color" content="#f5ecd9">'
    .'<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Cinzel:wght@700&display=swap" rel="stylesheet">'
    .'<style>'.SITE_CSS.NAV_CSS.FOOT_CSS.'</style>'.($m['extra'] ?? '').'</head><body>';
}

// website menu (same as the app pages' header)
// [path, label, icon path (shown on phones)]
const SITE_MENU = [
  ['', 'Home', 'M12 3 2 11.5h3V21h5.5v-6h3v6H19v-9.5h3z'],
  ['how-it-works', 'How it works', 'M4 5h3v3H4zm5 .5h11v2H9zM4 10.5h3v3H4zm5 .5h11v2H9zM4 16h3v3H4zm5 .5h11v2H9z'],
  ['customers', 'Card designs', 'M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm2 4v2h7V9zm0 4v2h9v-2zm11.5-4v5H19V9z'],
  ['blog', 'Blog', 'M4 4h13v3h3v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zm2 2v12h10V6zm2 2h6v2H8zm0 4h6v2H8z'],
  ['about-us', 'About', 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-1 5h2v2h-2zm0 4h2v6h-2z'],
  ['contact-us', 'Contact', 'M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z'],
  ['create-my-card', 'Create My Card', 'M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7z'],
  ['account', 'Account', 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 4a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7zm0 14a8 8 0 0 1-6.2-2.9C7 15.4 9.4 14.5 12 14.5s5 .9 6.2 2.6A8 8 0 0 1 12 20z'],
];
function siteHeader(){
  $site = origin().basePath(); $e = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES);
  $here = explode('/', trim(substr(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH), strlen(basePath()) - 1), '/'))[0];
  echo festivalHtml();
  echo '<header class="top"><div class="wrap"><a class="brand" href="'.$e($site).'" aria-label="'.$e(SITE_NAME).' home"><img src="'.$e(basePath()).'dist/brand/emblem-sm.png" alt="" width="36" height="36"><span>'.$e(SITE_NAME).'</span></a>'
    .'<nav class="menu" id="menu" aria-label="Main menu">'.implode('', array_map(fn($m) => '<a href="'.$e($site.$m[0]).'"'.(($c = trim(($m[0] === 'create-my-card' ? 'acc ' : ($m[0] === 'account' ? 'acc2 ' : '')).($here === $m[0] ? 'on' : ''))) ? ' class="'.$c.'"' : '').($here === $m[0] ? ' aria-current="page"' : '').'>'.'<svg class="mi" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="'.$m[2].'"/></svg>'.$m[1].'</a>', SITE_MENU))
    .'</nav>'
    .'<button class="burger" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="menu" onclick="var o=document.body.classList.toggle(\'menu-open\');this.setAttribute(\'aria-expanded\',o);'
    // the phone menu fits the space between the header (below the festival bar) and the bottom tab bar, and scrolls inside
    .'var h=this.closest(\'header\'),t=document.querySelector(\'.tabbar\'),b=t&&getComputedStyle(t).display!=\'none\'?t.offsetHeight:0;'
    .'var y=h.getBoundingClientRect().bottom,s=document.documentElement.style;s.setProperty(\'--menu-top\',y+\'px\');s.setProperty(\'--menu-room\',Math.max(220,innerHeight-y-b-8)+\'px\')">'
    .'<svg viewBox="0 0 24 24" width="22" height="22"><path d="M3 6h18M3 12h18M3 18h18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button></div></header>';
}

// breadcrumb trail: [[name, url], ...] - the last one is the current page
function siteCrumbs(array $crumbs, $narrow = false){
  $e = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES);
  echo '<ol class="crumbs'.($narrow ? ' narrow' : '').'">';
  foreach($crumbs as $i => [$n, $u]) echo '<li>'.($i < count($crumbs) - 1 ? '<a href="'.$e($u).'">'.$e($n).'</a>' : $e($n)).'</li>';
  echo '</ol>';
}
function crumbsLd(array $crumbs){
  return ['@context' => 'https://schema.org', '@type' => 'BreadcrumbList',
    'itemListElement' => array_map(fn($c, $i) => ['@type' => 'ListItem', 'position' => $i + 1, 'name' => $c[0], 'item' => $c[1]], $crumbs, array_keys($crumbs))];
}

// website footer (same as the landing page): brand, links, policies, contact + floating WhatsApp button.
// $close = false leaves </body></html> to the page
function siteFooterHtml(){
  $site = origin().basePath(); $e = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES);
  $org = seoSettings()['org'];
  $phone = preg_replace('/^(\d{2})(\d{5})(\d+)$/', '+$1 $2 $3', SITE_WHATSAPP);
  $icons = ['instagram' => '<path d="M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0 8.2A3.2 3.2 0 1 1 12 8.8a3.2 3.2 0 0 1 0 6.4zM17.3 5.5a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4zM21.9 7.9c-.1-1.6-.4-3-1.6-4.2S17.7 2.2 16.1 2.1C14.4 2 9.6 2 7.9 2.1 6.3 2.2 4.9 2.5 3.7 3.7S2.2 6.3 2.1 7.9C2 9.6 2 14.4 2.1 16.1c.1 1.6.4 3 1.6 4.2s2.6 1.5 4.2 1.6c1.7.1 6.5.1 8.2 0 1.6-.1 3-.4 4.2-1.6s1.5-2.6 1.6-4.2c.1-1.7.1-6.5 0-8.2z"/>',
    'facebook' => '<path d="M14 8V6.2c0-.8.2-1.2 1.4-1.2H17V2h-2.7C11 2 10 3.6 10 6.3V8H8v3h2v11h4V11h2.7l.3-3h-3z"/>',
    'youtube' => '<path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12 31 31 0 0 0 1 16.8a3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8zM9.8 15.1V8.9L15.6 12l-5.8 3.1z"/>',
    'linkedin' => '<path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.5h4V21H3zM9.5 9.5h3.8v1.6h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.6 4.8 6.1V21h-4v-5.1c0-1.2 0-2.8-1.7-2.8s-2 1.3-2 2.7V21h-4z"/>'];
  $social = '';
  foreach($icons as $k => $p) if(!empty($org[$k])) $social .= '<a href="'.$e($org[$k]).'" aria-label="'.$k.'"><svg viewBox="0 0 24 24">'.$p.'</svg></a>';
  $link = fn($path, $text) => '<a href="'.$e($site.$path).'">'.$text.'</a>';
  return '<footer class="sfoot"><div class="sfoot-in">'
    .'<div class="sfoot-brand"><a class="sfoot-logo" href="'.$e($site).'"><img src="'.$e(basePath()).'dist/brand/emblem-sm.png" alt="" width="36" height="36"><span>'.$e(SITE_NAME).'</span></a>'
      .'<p>Smart NFC &amp; QR digital visiting cards for shops, clinics, professionals and service businesses.</p>'
      .'<a class="sfoot-btn" href="'.$e($site).'create-my-card">Create My Card</a></div>'
    .'<nav><b>Explore</b>'.$link('how-it-works', 'How it works').$link('customers', 'Card designs').$link('cards', 'All cards').$link('blog', 'Blog').$link('faq', 'FAQ').'</nav>'
    .'<nav><b>Company</b>'.$link('about-us', 'About us').$link('contact-us', 'Contact us').$link('create-my-card', 'Create My Card').$link('payment', 'Payment').'</nav>'
    .'<nav><b>Policies</b>'.$link('privacy-policy', 'Privacy Policy').$link('terms-and-conditions', 'Terms &amp; Conditions').$link('refund-policy', 'Refund Policy').'</nav>'
    .'<div class="sfoot-contact"><b>Contact</b><a href="https://wa.me/'.$e(SITE_WHATSAPP).'" target="_blank" rel="noopener" aria-label="WhatsApp '.$e($phone).'"><svg viewBox="0 0 32 32" width="18" height="18" aria-hidden="true"><path d="M16 3a13 13 0 0 0-11.2 19.6L3 29l6.6-1.7A13 13 0 1 0 16 3zm0 23.6c-2 0-3.9-.5-5.6-1.5l-.4-.2-3.9 1 1-3.8-.3-.4A10.6 10.6 0 1 1 16 26.6zm5.8-7.9c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2l-1 1.2c-.2.2-.4.2-.7.1-.3-.2-1.4-.5-2.6-1.6-1-.9-1.6-1.9-1.8-2.2-.2-.3 0-.5.1-.7l.5-.6.3-.5c.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.2-1.2 2.9s1.2 3.4 1.4 3.6c.2.2 2.4 3.7 5.8 5.2 2.9 1.1 3.4.9 4.1.8.6-.1 1.9-.8 2.2-1.5.3-.7.3-1.4.2-1.5-.1-.2-.3-.3-.6-.4z"/></svg>'.$e($phone).'</a>'
      .($org['email'] ? '<a href="mailto:'.$e($org['email']).'">'.$e($org['email']).'</a>' : '').($social ? '<div class="sfoot-social">'.$social.'</div>' : '').'</div>'
    .'</div><div class="sfoot-bar"><div><span>© '.date('Y').' '.$e(SITE_NAME).'. All rights reserved.</span></div></div></footer>'
    .siteTabBar()
    .'<a class="wa" href="https://api.whatsapp.com/send?phone='.$e(SITE_WHATSAPP).'&amp;text='.rawurlencode("Hi ".SITE_NAME." 👋\n\nI want a *digital visiting card* for my business.\nPlease share the details.\n\nThank you!").'" target="_blank" rel="noopener" aria-label="Chat with us on WhatsApp"><span class="wa-tip">Chat with us</span>'
    .'<svg viewBox="0 0 32 32"><path d="M16 3a13 13 0 0 0-11.2 19.6L3 29l6.6-1.7A13 13 0 1 0 16 3zm0 23.6c-2 0-3.9-.5-5.6-1.5l-.4-.2-3.9 1 1-3.8-.3-.4A10.6 10.6 0 1 1 16 26.6zm5.8-7.9c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2l-1 1.2c-.2.2-.4.2-.7.1-.3-.2-1.4-.5-2.6-1.6-1-.9-1.6-1.9-1.8-2.2-.2-.3 0-.5.1-.7l.5-.6.3-.5c.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.2-1.2 2.9s1.2 3.4 1.4 3.6c.2.2 2.4 3.7 5.8 5.2 2.9 1.1 3.4.9 4.1.8.6-.1 1.9-.8 2.2-1.5.3-.7.3-1.4.2-1.5-.1-.2-.3-.3-.6-.4z"/></svg></a>';
}
function siteFooter(){ echo siteFooterHtml().'</body></html>'; }

// phone-only bottom bar, like an app (same as frontend/src/components/AppTabBar.jsx)
function siteTabBar(){
  $b = basePath(); $e = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES);
  $here = explode('/', trim(substr(parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/', strlen($b)), '/'))[0];
  $svg = fn($d, $vb = '0 0 24 24') => '<svg viewBox="'.$vb.'" aria-hidden="true"><path fill-rule="evenodd" d="'.$d.'"/></svg>';
  $tab = fn($path, $label, $icon, $cls = '') => '<a href="'.$e($b.$path).'" class="'.trim($cls.($here === $path ? ' on' : '')).'"'.($here === $path ? ' aria-current="page"' : '').'>'.$icon.'<span>'.$label.'</span></a>';
  return '<nav class="tabbar" aria-label="Quick menu">'
    .$tab('', 'Home', $svg('M12 3 2 11.5h3V21h5.5v-6h3v6H19v-9.5h3z'))
    .$tab('customers', 'Designs', $svg('M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm2 4v2h7V9zm0 4v2h9v-2zm11.5-4v5H19V9z'))
    .$tab('create-my-card', 'Create', '<i>'.$svg('M10.6 4h2.8v6.6H20v2.8h-6.6V20h-2.8v-6.6H4v-2.8h6.6z').'</i>', 'tb-main')
    .$tab('blog', 'Blog', $svg('M4 4h13v3h3v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zm2 2v12h10V6zm2 2h6v2H8zm0 4h6v2H8z'))
    .$tab('account', 'Account', $svg('M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 4a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7zm0 14a8 8 0 0 1-6.2-2.9C7 15.4 9.4 14.5 12 14.5s5 .9 6.2 2.6A8 8 0 0 1 12 20z')).'</nav>';
}

// footer styles
const FOOT_CSS = <<<'CSS'
/* sticky WhatsApp button with a soft pulse (same as PrimeBzr) */
a.wa{position:fixed;right:22px;bottom:calc(22px + env(safe-area-inset-bottom,0px));z-index:96;width:60px;height:60px;border-radius:50%;background:#25d366;color:#fff!important;display:flex;align-items:center;justify-content:center;font-size:32px;text-decoration:none;box-shadow:0 10px 28px rgba(37,211,102,.45);transition:transform .25s ease,box-shadow .25s ease;animation:waGrow 2.6s ease-in-out infinite,waGlow 2.6s ease-in-out infinite}
a.wa::before,a.wa::after{content:"";position:absolute;inset:0;border-radius:50%;background:#25d366;z-index:-1;animation:waRing 2.6s ease-out infinite}
a.wa::after{animation-delay:1.3s}
a.wa:hover{transform:scale(1.12);box-shadow:0 14px 34px rgba(37,211,102,.6);animation-play-state:paused}
a.wa svg{filter:drop-shadow(0 0 4px rgba(255,255,255,.7))}
.wa-tip{position:absolute;right:72px;white-space:nowrap;background:#1f1708;color:#fff;font-size:13px;font-weight:600;padding:7px 12px;border-radius:8px;opacity:0;transform:translateX(8px);transition:opacity .2s ease,transform .2s ease;pointer-events:none}
a.wa:hover .wa-tip{opacity:1;transform:none}
@keyframes waGrow{0%,100%{transform:scale(1) rotate(0)}40%{transform:scale(1.08) rotate(0)}46%{transform:scale(1.08) rotate(-12deg)}52%{transform:scale(1.08) rotate(10deg)}58%{transform:scale(1.08) rotate(-6deg)}64%{transform:scale(1.04) rotate(0)}}
@keyframes waGlow{0%,100%{box-shadow:0 0 0 0 rgba(37,211,102,.55),0 8px 22px rgba(37,211,102,.35)}50%{box-shadow:0 0 18px 6px rgba(37,211,102,.75),0 0 42px 14px rgba(37,211,102,.35),0 12px 30px rgba(37,211,102,.5)}}
@keyframes waRing{0%{transform:scale(1);opacity:.55}100%{transform:scale(1.9);opacity:0}}
@media (max-width:575px){a.wa{right:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));width:54px;height:54px;font-size:29px}.wa-tip{display:none}}
@media (max-width:760px){.tabbar ~ a.wa{bottom:calc(82px + env(safe-area-inset-bottom,0px))}}
@keyframes waGlowS{0%,100%{box-shadow:0 0 0 0 rgba(37,211,102,.5),0 6px 16px rgba(37,211,102,.3)}50%{box-shadow:0 0 10px 3px rgba(37,211,102,.55),0 8px 20px rgba(37,211,102,.35)}}
@keyframes waRingS{0%{transform:scale(1);opacity:.45}100%{transform:scale(1.45);opacity:0}}
@media (max-width:575px){a.wa{animation:waGrow 2.6s ease-in-out infinite,waGlowS 2.6s ease-in-out infinite}a.wa::before,a.wa::after{animation-name:waRingS}}
@media (prefers-reduced-motion:reduce){a.wa,a.wa::before,a.wa::after{animation:none}}
a.wa svg{width:30px;height:30px;fill:#fff}
.sfoot{background:#f5ecd9;border-top:1px solid rgba(125,97,22,.22);color:#6b6b6b;font:14.5px/1.6 Inter,system-ui,sans-serif}
.sfoot-in{max-width:1140px;margin:0 auto;padding:44px 16px 34px;display:grid;grid-template-columns:1.5fr 1fr 1fr 1fr 1.2fr;gap:28px 36px}
.sfoot-logo{display:flex;align-items:center;gap:8px;text-decoration:none;font-family:Cinzel,Georgia,serif;font-weight:700;font-size:18px;color:#7d6116}
.sfoot-brand p{margin:12px 0 16px;max-width:320px}
.sfoot-btn{display:inline-flex;padding:9px 16px;border-radius:10px;background:linear-gradient(135deg,#c9a02c,#a57d18 55%,#7d6116);color:#fff!important;font-weight:700;font-size:13.5px;text-decoration:none}
.sfoot nav,.sfoot-contact{display:flex;flex-direction:column;align-items:flex-start;gap:10px}
.sfoot b{margin-bottom:4px;font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:#1f1708}
.sfoot nav a,.sfoot-contact>a{color:#3a3326;text-decoration:none;transition:color .2s}
.sfoot nav a:hover,.sfoot-contact>a:hover{color:#a57d18}
.sfoot-social{display:flex;gap:8px;margin-top:4px}
.sfoot-social a{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;background:#fff;border:1px solid rgba(125,97,22,.22)}
.sfoot-social svg{width:17px;height:17px;fill:#8a6914}
.sfoot-bar{border-top:1px solid rgba(125,97,22,.22);padding:16px 0 calc(16px + env(safe-area-inset-bottom,0px));font-size:13.5px}
.sfoot-bar>div{max-width:1140px;margin:0 auto;padding:0 96px 0 16px;display:flex;flex-wrap:wrap;gap:6px 14px}
.sfoot-bar a{color:#8a6914;font-weight:600;text-decoration:none}
@media (max-width:860px){.sfoot-in{grid-template-columns:1fr 1fr 1fr}.sfoot-brand{grid-column:1/-1}}
@media (max-width:560px){
  .sfoot-in{grid-template-columns:1fr 1fr;padding-block:34px 26px;gap:26px 18px;text-align:center}
  .sfoot-brand,.sfoot-contact{grid-column:1/-1;display:flex;flex-direction:column;align-items:center}
  .sfoot-brand p{margin-inline:auto}
  .sfoot nav{align-items:center}
  .sfoot-bar>div{justify-content:center;padding:0 16px 64px}
}
.sfoot-contact>a[href*="wa.me"]{white-space:nowrap}
@media (max-width:560px){.sfoot-bar>div{flex-direction:column;align-items:flex-start;gap:4px;padding:0 16px}}
/* premium dark footer */
.sfoot{background:linear-gradient(180deg,#221a0c 0%,#17110a 100%);border-top:0;color:#cbbd9f;position:relative}
.sfoot::before{content:"";position:absolute;left:0;right:0;top:0;height:3px;background:linear-gradient(90deg,transparent,#c9a02c 20%,#e9cf7a 50%,#c9a02c 80%,transparent)}
.sfoot b{color:#e9cf7a!important;letter-spacing:.14em}
.sfoot nav a,.sfoot-contact>a{color:#efe6d2!important}
.sfoot nav a:hover,.sfoot-contact>a:hover{color:#e9cf7a!important}
.sfoot-brand p{color:#bfb091}
.sfoot-logo{color:#e9cf7a!important}
.sfoot-social a{background:rgba(255,255,255,.06)!important;border:1px solid rgba(212,175,55,.35)!important;color:#e9cf7a!important}
.sfoot-social a:hover{background:linear-gradient(135deg,#c9a02c,#a57d18)!important;color:#fff!important}
.sfoot-contact>a[href*="wa.me"]{display:inline-flex;align-items:center;gap:8px;padding:10px 16px;border-radius:12px;background:#25d366;color:#fff!important;font-weight:700;text-decoration:none}
.sfoot-contact>a[href*="wa.me"] svg{color:#fff!important;fill:#fff}
.sfoot-contact>a[href*="wa.me"]:hover{background:#1ebe5a;color:#fff!important;transform:none}
.sfoot-bar{border-top:1px solid rgba(212,175,55,.18);background:rgba(0,0,0,.25);color:#a8997a}
.sfoot-bar a{color:#e9cf7a!important}
@media (max-width:560px){
  .sfoot-in{text-align:left;gap:26px 16px}
  .sfoot-brand,.sfoot-contact{align-items:flex-start!important}
  .sfoot-brand p{margin-inline:0!important}
  .sfoot nav{align-items:flex-start!important}
  .sfoot nav:nth-of-type(3){grid-column:1/-1;flex-direction:row!important;flex-wrap:wrap;gap:8px 18px!important}
  .sfoot nav:nth-of-type(3) b{width:100%}
  .sfoot-contact>a[href*="wa.me"]{align-self:stretch;justify-content:center}
}
CSS;

const SITE_CSS = <<<'CSS'
*{box-sizing:border-box}
:root{--ink:#1f1708;--txt:#3a3326;--muted:#6b6b6b;--line:rgba(125,97,22,.22);--soft:#f7f2e8;--gold:#a57d18;--grad:linear-gradient(135deg,#c9a02c 0%,#a57d18 55%,#7d6116 100%)}
html{scroll-behavior:smooth;overflow-x:clip}
body{margin:0;font:16px/1.65 Inter,system-ui,-apple-system,'Segoe UI',sans-serif;color:var(--txt);background:#fffdf8}
a{color:var(--gold)}
img{max-width:100%}
.wrap{max-width:1140px;margin:0 auto;padding-inline:16px}

.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:10px 18px;border-radius:12px;background:var(--grad);color:#fff!important;text-decoration:none;border:0;cursor:pointer;font:inherit;font-weight:700;white-space:nowrap;box-shadow:0 6px 16px rgba(125,97,22,.25)}
.btn.light{background:#fff;color:var(--gold)!important;border:1px solid var(--line);box-shadow:none}
.crumbs{display:flex;flex-wrap:wrap;gap:6px;margin:22px 0 0;padding:0;list-style:none;font-size:13.5px;color:var(--muted)}
.crumbs li+li::before{content:'›';margin-right:6px}
.crumbs a{color:var(--muted);text-decoration:none}
.crumbs.narrow{max-width:760px;margin-inline:auto}
.hero{padding:26px 0 8px}
h1{font-family:Cinzel,Georgia,serif;color:var(--ink);font-size:clamp(28px,5vw,42px);line-height:1.2;margin:8px 0 10px}
h2.sec{font-family:Cinzel,Georgia,serif;color:var(--ink);font-size:24px;margin:30px 0 4px}
.hero p{margin:0;color:var(--muted);max-width:720px}
.chips{display:flex;gap:8px;overflow-x:auto;padding:18px 0 6px;scrollbar-width:none}
.chips a{flex:none;padding:8px 14px;border-radius:999px;border:1px solid var(--line);background:#fff;text-decoration:none;color:var(--txt);font-size:13.5px;font-weight:600}
.chips a.on{background:var(--ink);border-color:var(--ink);color:#fff}
.chips.wrapped{flex-wrap:wrap;overflow:visible}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:20px;padding:16px 0 40px}
.empty{padding:60px 0;text-align:center;color:var(--muted)}
.cta{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;margin:10px 0 30px;padding:22px;border-radius:20px;background:linear-gradient(135deg,#2a2318,#1c1710);color:#efe4c8}
.cta b{display:block;font-family:Cinzel,serif;font-size:21px;color:#f1d68a}
.cta p{margin:4px 0 0;color:#cfc3a6;font-size:14.5px}
@media (max-width:600px){.grid{grid-template-columns:1fr}.cta{padding:18px}}
CSS;

// header + menu styles
const NAV_CSS = <<<'CSS'
.tabbar{display:none}
@media (max-width:760px){
  .tabbar{position:fixed;left:0;right:0;bottom:0;z-index:95;display:grid;grid-template-columns:repeat(5,1fr);align-items:end;background:#fffdf8;border-top:1px solid rgba(125,97,22,.22);box-shadow:0 -6px 24px rgba(60,40,10,.08);padding:6px 4px calc(6px + env(safe-area-inset-bottom,0px))}
  .tabbar a{display:flex;flex-direction:column;align-items:center;gap:3px;font:600 11px/1.2 Inter,system-ui,sans-serif;color:#6b6b6b;text-decoration:none;padding:4px 0;-webkit-tap-highlight-color:transparent}
  .tabbar svg{width:20px;height:20px;fill:currentColor}
  .tabbar a.on{color:#a57d18}
  .tabbar .tb-main{color:#1f1708}
  .tabbar .tb-main i{width:52px;height:52px;margin-top:-28px;border-radius:50%;background:linear-gradient(135deg,#c9a02c 0%,#a57d18 55%,#7d6116 100%);color:#fff;display:grid;place-items:center;box-shadow:0 8px 20px rgba(125,97,22,.35);border:4px solid #fffdf8}
  .tabbar .tb-main i svg{width:18px;height:18px}
  body:has(.tabbar) .sfoot-bar{padding-bottom:calc(82px + env(safe-area-inset-bottom,0px))}
  .top-cta{display:none}.burger{margin-left:auto}
}
.top{position:sticky;top:0;z-index:20;background:#f5ecd9;border-bottom:1px solid rgba(125,97,22,.22)}
.top .wrap{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:64px}
.brand{display:flex;align-items:center;gap:8px;text-decoration:none;font-family:Cinzel,Georgia,serif;font-weight:700;font-size:18px;color:#1f1708}
.brand img{width:36px;height:auto}
.top .wrap{position:relative}
.menu{display:flex;align-items:center;gap:4px;margin-left:auto}
.menu a:not(.btn){padding:8px 12px;border-radius:10px;text-decoration:none;font-weight:600;font-size:14.5px;color:#1f1708}
.menu a:not(.btn):hover,.menu a.on{background:rgba(201,160,44,.16);color:#7d6116}
.menu a.acc{margin-left:6px;border:1.5px solid #c9a02c;border-radius:99px!important;padding:7px 16px!important;background:linear-gradient(135deg,#c9a02c 0%,#a57d18 55%,#7d6116 100%);color:#fff!important;box-shadow:0 6px 16px rgba(125,97,22,.28)}
.menu a.acc2{margin-left:4px;border-radius:99px!important;padding:7px 14px!important;box-shadow:inset 0 0 0 1.5px rgba(184,147,42,.55);color:#7d6116!important}
.menu a.acc2:hover,.menu a.acc2.on{background:#f7f2e8}
.menu a.acc:hover,.menu a.acc.on{filter:brightness(1.07);color:#fff!important}
.menu-cta{display:none!important}
.menu .mi{display:none}
.top-cta{margin-left:8px}
.burger{display:none;width:44px;height:44px;border:1px solid rgba(125,97,22,.22);border-radius:12px;background:#fff;color:#1f1708;place-items:center;cursor:pointer}
@media (max-width:960px){
  .burger{display:grid;margin-left:auto}
  .menu{display:none;position:absolute;top:100%;left:0;right:0;flex-direction:column;align-items:stretch;gap:2px;padding:10px 16px 16px;background:#fffdf8;border-bottom:1px solid rgba(125,97,22,.22);box-shadow:0 18px 30px rgba(60,40,10,.12)}
  .menu-open .menu{display:flex}
  .menu a:not(.btn){display:flex;align-items:center;gap:14px;padding:11px 12px!important;border-radius:12px}
  .menu .mi{display:block;width:36px;height:36px;padding:9px;border-radius:10px;background:#f7f2e8;fill:#a57d18;flex:none;box-sizing:border-box}
  .menu a.on .mi{background:linear-gradient(135deg,#c9a02c 0%,#a57d18 55%,#7d6116 100%);fill:#fff}
  .menu a.acc{margin:6px 0 0;border-radius:12px!important;padding:11px 12px!important;justify-content:flex-start}
  .menu a.acc .mi{background:rgba(255,255,255,.2);fill:#fff}
  .menu a.acc2{margin:8px 0 0;border-radius:12px!important;padding:11px 12px!important}
  .menu-cta{width:100%;justify-content:center}
  .menu{border-radius:0 0 20px 20px;max-height:var(--menu-room,calc(100dvh - 64px));overscroll-behavior:contain;overflow-y:auto;z-index:2}
  .menu-open::after{content:"";position:fixed;inset:var(--menu-top,64px) 0 0;background:rgba(31,23,8,.45);z-index:19}
  .menu-open{overflow:hidden}
  .menu a:not(.btn){padding:13px 12px;font-size:16px}
  .menu-cta{display:inline-flex!important;margin-top:8px;padding:13px}
}
@media (max-width:420px){.top-cta{display:none}.burger{margin-left:auto}}
CSS;
