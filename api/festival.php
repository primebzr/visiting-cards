<?php
// Festival look: around each Indian festival / special day the website gets a greeting bar with a
// string of lights and a few falling decorations (diyas, snow, colours...). Nothing else changes.
// Super Admin -> SEO -> "Festival decorations" turns it off. Not shown on customers' cards or in admin.

// slug => [name, date rule ('MM-DD' every year, or [year => 'MM-DD'] for days that move), greeting, days before, days after]
const FESTIVALS = [
  'new_year'     => ['New Year', '01-01', 'Happy New Year', 2, 1],
  'lohri'        => ['Lohri', '01-13', 'Happy Lohri', 1, 0],
  'sankranti'    => ['Makar Sankranti', '01-14', 'Happy Makar Sankranti', 0, 1],
  'republic'     => ['Republic Day', '01-26', 'Happy Republic Day', 2, 1],
  'shivratri'    => ['Maha Shivratri', [2027 => '03-06'], 'Happy Maha Shivratri', 1, 1],
  'womens_day'   => ["Women's Day", '03-08', "Happy Women's Day", 1, 0],
  'eid'          => ['Eid', [2027 => '03-10'], 'Eid Mubarak', 2, 2],
  'holi'         => ['Holi', [2027 => '03-22'], 'Happy Holi', 3, 1],
  'baisakhi'     => ['Baisakhi', [2027 => '04-14'], 'Happy Baisakhi', 1, 0],
  'ram_navami'   => ['Ram Navami', [2027 => '04-15'], 'Happy Ram Navami', 0, 1],
  'independence' => ['Independence Day', '08-15', 'Happy Independence Day', 2, 1],
  'raksha'       => ['Raksha Bandhan', [2027 => '08-17'], 'Happy Raksha Bandhan', 2, 1],
  'janmashtami'  => ['Janmashtami', [2027 => '08-25'], 'Happy Janmashtami', 1, 1],
  'ganesh'       => ['Ganesh Chaturthi', [2027 => '09-04'], 'Happy Ganesh Chaturthi', 1, 2],
  'teachers'     => ["Teachers' Day", '09-05', "Happy Teachers' Day", 0, 0],
  'navratri'     => ['Navratri', [2027 => '09-30'], 'Happy Navratri', 0, 8],
  'gandhi'       => ['Gandhi Jayanti', '10-02', 'Remembering Bapu on Gandhi Jayanti', 0, 0],
  'dussehra'     => ['Dussehra', [2027 => '10-09'], 'Happy Dussehra', 0, 1],
  'karwa_chauth' => ['Karwa Chauth', [2027 => '10-18'], 'Happy Karwa Chauth', 0, 0],
  'diwali'       => ['Diwali', [2027 => '10-29'], 'Happy Diwali', 4, 1],
  'bhai_dooj'    => ['Bhai Dooj', [2027 => '10-31'], 'Happy Bhai Dooj', 0, 0],
  'guru_nanak'   => ['Guru Nanak Jayanti', [2027 => '11-14'], 'Happy Gurpurab', 1, 0],
  'childrens'    => ["Children's Day", '11-14', "Happy Children's Day", 0, 0],
  'christmas'    => ['Christmas', '12-25', 'Merry Christmas', 3, 1],
];

// slug => [colour 1, colour 2, falling items, colours for plain dots ('' = emoji as is)]
const FEST_LOOK = [
  'new_year' => ['#4f46e5', '#db2777', ['🎉', '✨', '🎊'], []],
  'lohri' => ['#f59e0b', '#ea580c', ['🔥', '🪁', '✨'], []],
  'sankranti' => ['#f59e0b', '#0ea5e9', ['🪁', '☀️', '✨'], []],
  'republic' => ['#ff9933', '#138808', ['●', '●', '●'], ['#ff9933', '#1e3a8a', '#138808']],
  'shivratri' => ['#1e40af', '#64748b', ['🔱', '🌙', '✨'], []],
  'womens_day' => ['#9333ea', '#db2777', ['🌸', '💜', '✨'], []],
  'eid' => ['#059669', '#ca8a04', ['🌙', '⭐', '✨'], []],
  'holi' => ['#ec4899', '#8b5cf6', ['●', '●', '●', '●', '●'], ['#ec4899', '#8b5cf6', '#facc15', '#22c55e', '#3b82f6']],
  'baisakhi' => ['#f59e0b', '#16a34a', ['🌾', '🥁', '✨'], []],
  'ram_navami' => ['#f97316', '#facc15', ['🏹', '🌼', '✨'], []],
  'independence' => ['#ff9933', '#138808', ['●', '●', '●'], ['#ff9933', '#1e3a8a', '#138808']],
  'raksha' => ['#f97316', '#db2777', ['🎀', '✨', '💛'], []],
  'janmashtami' => ['#1d4ed8', '#facc15', ['🦚', '🌼', '✨'], []],
  'ganesh' => ['#f97316', '#dc2626', ['🌺', '🌼', '🪔'], []],
  'teachers' => ['#0ea5e9', '#6366f1', ['📚', '✏️', '🍎'], []],
  'navratri' => ['#dc2626', '#f59e0b', ['🌺', '🪔', '✨'], []],
  'gandhi' => ['#ff9933', '#138808', ['🕊️', '●', '●'], ['', '#ff9933', '#138808']],
  'dussehra' => ['#dc2626', '#f59e0b', ['🏹', '🔥', '✨'], []],
  'karwa_chauth' => ['#dc2626', '#f59e0b', ['🌕', '🪔', '💖'], []],
  'diwali' => ['#f59e0b', '#b91c1c', ['🪔', '✨', '🌟'], []],
  'bhai_dooj' => ['#f97316', '#db2777', ['🪔', '💛', '✨'], []],
  'guru_nanak' => ['#f59e0b', '#1e3a8a', ['🪔', '✨', '🙏'], []],
  'childrens' => ['#22c55e', '#3b82f6', ['🎈', '🎨', '⭐'], []],
  'christmas' => ['#b91c1c', '#15803d', ['❄', '❅', '❄', '❆', '❄'], ['#93c5fd', '#60a5fa', '#7dd3fc', '#93c5fd', '#a5b4fc']], // only snow (light blue: shows on the red bar and the cream header)
];

// the festival whose days include today (India time), or null
function festivalToday($on = null){ // $on: 'Y-m-d' to check another day (tests)
  static $done = false, $hit = null;
  if($done && !$on) return $hit;
  if(!$on) $done = true;
  if(function_exists('seoSettings') && !empty(seoSettings()['nofest'])) return null;
  $tz = new DateTimeZone('Asia/Kolkata');
  $today = new DateTime($on ?: 'today', $tz);
  $y = (int)$today->format('Y');
  foreach(FESTIVALS as $slug => [$name, $rule, $greet, $before, $after]){
    // a festival near new year can belong to last or next year (New Year's days start on 30 Dec)
    foreach([$y - 1, $y, $y + 1] as $yy){
      $md = is_array($rule) ? ($rule[$yy] ?? null) : $rule;
      if(!$md) continue;
      $day = new DateTime($yy.'-'.$md, $tz);
      $from = (clone $day)->modify("-$before day");
      $to = (clone $day)->modify("+$after day");
      if($today >= $from && $today <= $to) return $on ? ['slug' => $slug] : $hit = ['slug' => $slug, 'name' => $name, 'greet' => $greet, 'look' => FEST_LOOK[$slug],
        'to' => $to->format('Y-m-d'), 'end' => (new DateTime($to->format('Y-m-d').' 23:59:59', $tz))->getTimestamp(), 'pct' => festOfferPct($slug)];
    }
  }
  return null;
}

// festival offer: % off the card price during the festival days (Super Admin -> Payments can turn offers off)
const FEST_PCT = ['diwali' => 15, 'new_year' => 15, 'holi' => 15, 'christmas' => 15, 'dussehra' => 12, 'navratri' => 12, 'eid' => 12,
  'independence' => 12, 'republic' => 12, 'raksha' => 12, 'ganesh' => 12, 'womens_day' => 5, 'teachers' => 5, 'gandhi' => 5, 'childrens' => 5];
function festOfferPct($slug){ return function_exists('payCfg') && !empty(payCfg()['noFestOffer']) ? 0 : (FEST_PCT[$slug] ?? 10); }

// the card price today: ['price' => what to pay, 'mrp' => normal price, 'offer' => null or [name, pct, till (j M), end (unix)]]
function payPrice(){
  $mrp = payCfg()['price'];
  $f = festivalToday();
  if(!$f || $f['pct'] <= 0) return ['price' => $mrp, 'mrp' => $mrp, 'offer' => null];
  return ['price' => (int)round($mrp * (100 - $f['pct']) / 100), 'mrp' => $mrp,
          'offer' => ['name' => $f['name'], 'pct' => $f['pct'], 'till' => date('j M', $f['end']), 'end' => $f['end'], 'emoji' => festEmoji($f['slug'])]];
}

// emoji for the greeting card and the picture that moves along the top bar
function festEmoji($slug){
  return ['new_year' => '🎉', 'lohri' => '🔥', 'sankranti' => '🪁', 'republic' => '🇮🇳', 'shivratri' => '🔱', 'womens_day' => '🌸', 'eid' => '🌙',
    'holi' => '🎨', 'baisakhi' => '🌾', 'ram_navami' => '🏹', 'independence' => '🇮🇳', 'raksha' => '🎀', 'janmashtami' => '🦚', 'ganesh' => '🌺',
    'teachers' => '📚', 'navratri' => '🪔', 'gandhi' => '🕊️', 'dussehra' => '🏹', 'karwa_chauth' => '🌕', 'diwali' => '🪔', 'bhai_dooj' => '🪔',
    'guru_nanak' => '🙏', 'childrens' => '🎈', 'christmas' => '❄️'][$slug] ?? '🎉';
}
function festRide($slug){
  return ['new_year' => '🎈🎉🎈', 'sankranti' => '🪁 🪁', 'lohri' => '🔥🪁', 'diwali' => '🪔✨🪔', 'holi' => '🎨💦🎨',
    'independence' => '🪁 🪁', 'republic' => '🎈🇮🇳🎈', 'eid' => '🌙⭐', 'raksha' => '🎀', 'ganesh' => '🌺🪔', 'navratri' => '🪔🌺',
    'dussehra' => '🏹🔥', 'childrens' => '🎈🎈🎈', 'janmashtami' => '🦚🪈'][$slug] ?? '';
}

// greeting bar (offer + countdown + button), lights, a picture moving along the bar, falling items and a greeting card
// that opens once per festival. '' when no festival today. Put it right after <body>.
function festivalHtml(){
  $f = festivalToday();
  if(!$f) return '';
  [$c1, $c2, $items, $cols] = $f['look'];
  $h = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8');
  $pp = payPrice(); $o = $pp['offer'];
  $site = defined('SITE_NAME') ? SITE_NAME : '';
  $pay = (function_exists('basePath') ? basePath() : '/').'payment';
  $rs = fn($n) => '₹'.number_format($n);
  $em = festEmoji($f['slug']); $ride = festRide($f['slug']);
  $js = json_encode(['s' => $f['slug'], 'i' => $items, 'c' => $cols, 'l' => [$c1, $c2, '#facc15', '#ffffff'], 'end' => $f['end'] * 1000], JSON_UNESCAPED_UNICODE | JSON_HEX_TAG);
  return '<style>'
    .'.fx-fest{position:relative;z-index:60;display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:6px 14px;padding:9px 46px 16px;background:linear-gradient(90deg,var(--f1),var(--f2));color:#fff;font:600 14px/1.35 Inter,system-ui,sans-serif;text-align:center;overflow:hidden}'
    .'.fx-fest b{font-weight:800}.fx-g{display:inline-flex;align-items:center;gap:7px}.fx-g i{font-style:normal;font-size:18px}'
    .'.fx-o{display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:center}.fx-o s{opacity:.75;font-weight:500}'
    .'.fx-cd{font-size:12.5px;background:rgba(0,0,0,.18);padding:3px 9px;border-radius:99px;font-variant-numeric:tabular-nums}'
    .'.fx-btn{display:inline-block;background:#fff;color:var(--f1)!important;font-weight:800;font-size:13px;padding:6px 14px;border-radius:99px;text-decoration:none;box-shadow:0 3px 10px rgba(0,0,0,.18);animation:fxPulse 2s ease-in-out infinite}'
    .'@keyframes fxPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}'
    .'.fx-x{position:absolute;right:8px;top:50%;transform:translateY(-60%);width:30px;height:30px;border:0;border-radius:50%;background:rgba(255,255,255,.2);color:#fff;font-size:18px;line-height:1;cursor:pointer;z-index:2}'
    .'.fx-lights{position:absolute;left:0;right:0;bottom:0;height:9px;display:flex;justify-content:space-around;overflow:hidden;pointer-events:none}'
    .'.fx-lights i{width:7px;height:7px;border-radius:50%;margin-top:1px;box-shadow:0 0 6px 1px currentColor;background:currentColor;animation:fxTw 1.6s ease-in-out infinite}'
    .'.fx-lights i:nth-child(2n){animation-delay:.4s}.fx-lights i:nth-child(3n){animation-delay:.8s}'
    .'@keyframes fxTw{0%,100%{opacity:1}50%{opacity:.35}}'
    .'.fx-g,.fx-o{position:relative;z-index:1}.fx-ride{position:absolute;z-index:0;top:50%;left:0;font-size:20px;white-space:nowrap;pointer-events:none;opacity:.55;animation:fxRide 22s linear infinite;transform:translate(-120%,-55%)}'
    .'@keyframes fxRide{to{transform:translate(calc(100vw + 20%),-55%)}}'
    .'.fx-fall{position:fixed;left:0;right:0;top:0;height:0;z-index:61;pointer-events:none;overflow:hidden}'
    .'.fx-fall span{position:absolute;top:-30px;opacity:.85;animation:fxFall linear forwards;will-change:transform}'
    .'@keyframes fxFall{to{transform:translate3d(var(--x),var(--y),0) rotate(var(--r))}}'
    // greeting card (once per festival)
    .'.fx-pop{position:fixed;inset:0;z-index:500;display:none;place-items:center;padding:18px;background:rgba(20,14,4,.55);animation:fxIn .3s ease-out}'
    .'.fx-pop.on{display:grid}@keyframes fxIn{from{opacity:0}}'
    .'.fx-card{position:relative;width:min(380px,100%);border-radius:24px;overflow:hidden;background:#fff;text-align:center;font:15px/1.5 Inter,system-ui,sans-serif;color:#2a2418;box-shadow:0 30px 80px rgba(0,0,0,.4);animation:fxUp .45s cubic-bezier(.2,.9,.3,1.3)}'
    .'@keyframes fxUp{from{transform:translateY(30px) scale(.92);opacity:0}}'
    .'.fx-top{padding:26px 20px 22px;background:linear-gradient(135deg,var(--f1),var(--f2));color:#fff;position:relative}'
    .'.fx-top i{display:block;font-style:normal;font-size:56px;line-height:1;animation:fxBob 2.4s ease-in-out infinite}@keyframes fxBob{50%{transform:translateY(-6px) rotate(-4deg)}}'
    .'.fx-top b{display:block;font-size:26px;font-weight:800;margin-top:8px;font-family:Cinzel,Georgia,serif}.fx-top small{opacity:.9}'
    .'.fx-body{padding:18px 20px 20px;display:flex;flex-direction:column;gap:10px;align-items:center}'
    .'.fx-pct{display:inline-block;background:#fff4d6;color:#8a5a14;border:1px dashed #d4a63a;border-radius:12px;padding:6px 14px;font-weight:800;font-size:17px}'
    .'.fx-price{font-size:14px}.fx-price s{color:#8b8170;margin-right:6px}.fx-price b{font-size:24px;color:#1f7a3a}'
    .'.fx-body .fx-cd{background:#fdecec;color:#b91c1c;font-weight:700}'
    .'.fx-go{display:block;width:100%;padding:13px;border-radius:14px;background:linear-gradient(135deg,var(--f1),var(--f2));color:#fff!important;font-weight:800;text-decoration:none}'
    .'.fx-later{border:0;background:none;color:#8b8170;font:inherit;font-size:13px;cursor:pointer;text-decoration:underline}'
    .'.fx-pop .fx-x{top:12px;transform:none;right:12px}'
    .'.fx-off .fx-fest,.fx-off .fx-fall{display:none}'
    .'@media (max-width:560px){.fx-fest{font-size:13px;padding:8px 40px 15px;gap:5px 10px}.fx-o s,.fx-hide-m,.fx-ride{display:none}}'
    .'@media (prefers-reduced-motion:reduce){.fx-fall,.fx-ride{display:none}.fx-lights i,.fx-btn,.fx-top i{animation:none}}'
    .'@media print{.fx-fest,.fx-fall,.fx-pop{display:none}}'
    .'</style>'
    .'<div class="fx-fest" role="note" style="--f1:'.$h($c1).';--f2:'.$h($c2).'">'
    .($ride ? '<span class="fx-ride" aria-hidden="true">'.$h($ride).'</span>' : '')
    .'<span class="fx-g"><i aria-hidden="true">'.$h($em).'</i><b>'.$h($f['greet']).'</b>'.($o ? '' : ' <span class="fx-hide-m">from '.$h($site).'</span>').'</span>'
    .($o ? '<span class="fx-o"><span>'.$h($o['name']).' offer: <b>'.$o['pct'].'% off</b> · <s>'.$rs($pp['mrp']).'</s> <b>'.$rs($pp['price']).'</b></span>'
      .'<span class="fx-cd" data-fx-end>ends in …</span><a class="fx-btn" href="'.$h($pay).'">Grab offer</a></span>' : '')
    .'<button type="button" class="fx-x" aria-label="Hide festival greeting">&times;</button><span class="fx-lights" aria-hidden="true"></span></div>'
    .'<div class="fx-fall" aria-hidden="true"></div>'
    .'<div class="fx-pop" role="dialog" aria-modal="true" aria-label="'.$h($f['greet']).'" style="--f1:'.$h($c1).';--f2:'.$h($c2).'"><div class="fx-card">'
    .'<div class="fx-top"><button type="button" class="fx-x" aria-label="Close">&times;</button><i aria-hidden="true">'.$h($em).'</i><b>'.$h($f['greet']).'</b><small>Warm wishes from '.$h($site).'</small></div>'
    .'<div class="fx-body">'
    .($o ? '<span class="fx-pct">'.$o['pct'].'% OFF on your NFC card</span>'
      .'<span class="fx-price"><s>'.$rs($pp['mrp']).'</s><b>'.$rs($pp['price']).'</b> only till '.$h($o['till']).'</span>'
      .'<span class="fx-cd" data-fx-end>ends in …</span><a class="fx-go" href="'.$h($pay).'">Grab the offer</a>'
      : '<span>May this festival bring joy and success to you and your business.</span>')
    .'<button type="button" class="fx-later">'.($o ? 'Maybe later' : 'Close').'</button></div></div></div>'
    .'<script>(function(F){var d=document,r=d.documentElement,k="fx-hide-"+F.s;'
    // countdown on the bar and the card
    .'function cd(){var t=F.end-Date.now(),el=d.querySelectorAll("[data-fx-end]");if(t<0)t=0;var dd=Math.floor(t/864e5),hh=Math.floor(t%864e5/36e5),mm=Math.floor(t%36e5/6e4),ss=Math.floor(t%6e4/1e3);'
    .'var s="ends in "+(dd?dd+"d ":"")+hh+"h "+mm+"m "+(dd?"":ss+"s");for(var i=0;i<el.length;i++)el[i].textContent=s}cd();setInterval(cd,1000);'
    // greeting card: once per festival per browser, after a moment, not on the payment page
    .'var pop=d.querySelector(".fx-pop"),shut=function(){pop.classList.remove("on")};'
    .'pop.querySelectorAll(".fx-x,.fx-later").forEach(function(b){b.onclick=shut});pop.onclick=function(e){if(e.target===pop)shut()};d.addEventListener("keydown",function(e){if(e.key==="Escape")shut()});'
    .'try{if(!localStorage.getItem("fx-card-"+F.s)&&!/\/payment$/.test(location.pathname)){setTimeout(function(){pop.classList.add("on");localStorage.setItem("fx-card-"+F.s,1)},2500)}}catch(e){}'
    .'try{if(sessionStorage.getItem(k)){r.className+=" fx-off";return}}catch(e){}'
    .'var bar=d.querySelector(".fx-fest"),L=bar.querySelector(".fx-lights"),n=Math.ceil(innerWidth/26),i;for(i=0;i<n;i++){var b=d.createElement("i");b.style.color=F.l[i%F.l.length];L.appendChild(b)}'
    .'bar.querySelector(".fx-x").onclick=function(){r.className+=" fx-off";try{sessionStorage.setItem(k,1)}catch(e){}};'
    .'if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;'
    .'var box=d.querySelector(".fx-fall"),max=innerWidth<600?9:16,live=0,made=0,H=0;'
    // falling items stay inside the top area only: the greeting bar + the site header under it (it follows when the page scrolls)
    .'function fit(){var b=bar.getBoundingClientRect().bottom,h=d.querySelector("header"),e=h?h.getBoundingClientRect().bottom:0;H=Math.max(0,Math.round(Math.max(b,e)));box.style.height=H+"px"}'
    .'fit();addEventListener("scroll",fit,{passive:true});addEventListener("resize",fit);'
    .'function one(){fit();if(live>=max||H<20){setTimeout(one,900);return}var s=d.createElement("span"),j=Math.floor(Math.random()*F.i.length),t=2.5+H/60+Math.random()*2;'
    .'s.textContent=F.i[j];if(F.c[j]){s.style.color=F.c[j]}s.style.left=(Math.random()*100)+"%";s.style.fontSize=(F.c[j]?8+Math.random()*8:12+Math.random()*8)+"px";'
    .'s.style.setProperty("--x",(Math.random()*60-30)+"px");s.style.setProperty("--y",(H+40)+"px");s.style.setProperty("--r",(Math.random()*360-180)+"deg");s.style.animationDuration=t+"s";'
    .'live++;made++;s.addEventListener("animationend",function(){s.remove();live--});box.appendChild(s);setTimeout(one,500+Math.random()*900)}'
    .'setTimeout(one,600)})('.$js.')</script>';
}
