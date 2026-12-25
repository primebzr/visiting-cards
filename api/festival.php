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
  'christmas' => ['#b91c1c', '#15803d', ['❄', '🎄', '❄', '⭐', '❄'], ['#60a5fa', '', '#93c5fd', '', '#818cf8']],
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
      if($today >= $from && $today <= $to) return $on ? ['slug' => $slug] : $hit = ['slug' => $slug, 'name' => $name, 'greet' => $greet, 'look' => FEST_LOOK[$slug]];
    }
  }
  return null;
}

// greeting bar + lights + falling items; '' when no festival today. Put it right after <body>.
function festivalHtml(){
  $f = festivalToday();
  if(!$f) return '';
  [$c1, $c2, $items, $cols] = $f['look'];
  $h = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8');
  $js = json_encode(['s' => $f['slug'], 'i' => $items, 'c' => $cols, 'l' => [$c1, $c2, '#facc15', '#ffffff']], JSON_UNESCAPED_UNICODE | JSON_HEX_TAG);
  return '<style>'
    .'.fx-fest{position:relative;z-index:60;display:flex;align-items:center;justify-content:center;gap:8px;padding:8px 44px 14px;background:linear-gradient(90deg,var(--f1),var(--f2));color:#fff;font:600 14px/1.3 Inter,system-ui,sans-serif;text-align:center;letter-spacing:.01em}'
    .'.fx-fest b{font-weight:800}.fx-fest small{opacity:.9;font-weight:500;font-size:13px}'
    .'.fx-fest button{position:absolute;right:8px;top:50%;transform:translateY(-60%);width:30px;height:30px;border:0;border-radius:50%;background:rgba(255,255,255,.18);color:#fff;font-size:18px;line-height:1;cursor:pointer}'
    .'.fx-lights{position:absolute;left:0;right:0;bottom:0;height:9px;display:flex;justify-content:space-around;overflow:hidden;pointer-events:none}'
    .'.fx-lights i{width:7px;height:7px;border-radius:50%;margin-top:1px;box-shadow:0 0 6px 1px currentColor;background:currentColor;animation:fxTw 1.6s ease-in-out infinite}'
    .'.fx-lights i:nth-child(2n){animation-delay:.4s}.fx-lights i:nth-child(3n){animation-delay:.8s}'
    .'@keyframes fxTw{0%,100%{opacity:1}50%{opacity:.35}}'
    .'.fx-fall{position:fixed;inset:0;z-index:45;pointer-events:none;overflow:hidden}'
    .'.fx-fall span{position:absolute;top:-8%;opacity:.85;animation:fxFall linear forwards;will-change:transform}'
    .'@keyframes fxFall{to{transform:translate3d(var(--x),112vh,0) rotate(var(--r))}}'
    .'.fx-off .fx-fest,.fx-off .fx-fall{display:none}'
    .'@media (max-width:560px){.fx-fest{font-size:13px;padding:7px 40px 13px}.fx-fest small{display:none}}'
    .'@media (prefers-reduced-motion:reduce){.fx-fall{display:none}.fx-lights i{animation:none}}'
    .'@media print{.fx-fest,.fx-fall{display:none}}'
    .'</style>'
    .'<div class="fx-fest" role="note" style="--f1:'.$h($c1).';--f2:'.$h($c2).'"><span><b>'.$h($f['greet']).'</b> <small>from '.$h(defined('SITE_NAME') ? SITE_NAME : 'us').'</small></span>'
    .'<button type="button" aria-label="Hide festival greeting">&times;</button><span class="fx-lights" aria-hidden="true"></span></div>'
    .'<div class="fx-fall" aria-hidden="true"></div>'
    .'<script>(function(F){var d=document,r=d.documentElement,k="fx-hide-"+F.s;try{if(sessionStorage.getItem(k)){r.className+=" fx-off";return}}catch(e){}'
    .'var bar=d.querySelector(".fx-fest"),L=bar.querySelector(".fx-lights"),n=Math.ceil(innerWidth/26),i;for(i=0;i<n;i++){var b=d.createElement("i");b.style.color=F.l[i%F.l.length];L.appendChild(b)}'
    .'bar.querySelector("button").onclick=function(){r.className+=" fx-off";try{sessionStorage.setItem(k,1)}catch(e){}};'
    .'if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;'
    .'var box=d.querySelector(".fx-fall"),max=innerWidth<600?9:16,live=0,made=0;'
    // a few at a time, and only for the first ~40 seconds: festive, not in the way
    .'function one(){if(made>=max*3)return;if(live>=max){setTimeout(one,900);return}var s=d.createElement("span"),j=Math.floor(Math.random()*F.i.length),t=7+Math.random()*6;'
    .'s.textContent=F.i[j];if(F.c[j]){s.style.color=F.c[j]}s.style.left=(Math.random()*100)+"%";s.style.fontSize=(F.c[j]?10+Math.random()*10:14+Math.random()*12)+"px";'
    .'s.style.setProperty("--x",(Math.random()*80-40)+"px");s.style.setProperty("--r",(Math.random()*360-180)+"deg");s.style.animationDuration=t+"s";'
    .'live++;made++;s.addEventListener("animationend",function(){s.remove();live--});box.appendChild(s);setTimeout(one,500+Math.random()*900)}'
    .'setTimeout(one,600)})('.$js.')</script>';
}
