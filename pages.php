<?php
// Information pages as plain server pages (fast, and the full text is in the HTML for Google):
// /how-it-works, /about-us, /contact-us, /faq, /privacy-policy, /terms-and-conditions, /refund-policy.
// Titles and descriptions can be changed in Admin -> SEO; the page text lives here.
require __DIR__.'/api/config.php';
const PAGES_CSS = <<<'CSS'
[hidden]{display:none!important}
.page{max-width:820px;padding-bottom:30px}
.page-head{margin:6px 0 10px}
.kicker{display:inline-block;font-size:12px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:var(--gold)}
.page .lead{font-size:18px;color:var(--muted);margin:4px 0 0}
.upd{margin:0;color:var(--muted);font-size:14px}
.page section{margin:26px 0}
.page h2{font-family:Cinzel,Georgia,serif;color:var(--ink);font-size:23px;line-height:1.3;margin:0 0 8px}
.page h3{margin:0 0 4px;font-size:17px;color:var(--ink)}
.page p,.page li{font-size:16.5px}
.page ul{padding-left:20px}
.page li{margin:7px 0}
.ticks{list-style:none;padding:0!important}
.ticks li{position:relative;padding-left:30px}
.ticks li::before{content:'✓';position:absolute;left:0;top:0;width:22px;height:22px;border-radius:50%;background:#efe3c4;color:#7d6116;font-weight:800;font-size:13px;display:grid;place-items:center}
.steps{list-style:none;padding:0!important;display:flex;flex-direction:column;gap:14px}
.steps li{display:flex;gap:14px;align-items:flex-start;background:#fff;border:1px solid var(--line);border-radius:16px;padding:16px}
.steps p{margin:0;color:var(--muted);overflow-wrap:anywhere}
.steps li>div{min-width:0}
.num{flex:none;width:36px;height:36px;border-radius:50%;background:var(--grad);color:#fff;font-weight:800;display:grid;place-items:center}
.faqs details{background:#fff;border:1px solid var(--line);border-radius:14px;margin:10px 0;padding:0 16px}
.faqs summary{cursor:pointer;padding:15px 0;font-weight:700;color:var(--ink);list-style:none}
.faqs summary::-webkit-details-marker{display:none}
.faqs summary::after{content:'+';float:right;font-size:20px;line-height:1;color:var(--gold)}
.faqs details[open] summary::after{content:'−'}
.faqs details p{margin:0 0 15px;color:var(--muted)}
.cgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,330px),1fr));gap:12px}
.cbox{display:flex;align-items:center;gap:14px;padding:16px;border-radius:18px;background:#fff;border:1px solid var(--line);text-decoration:none;color:var(--txt);box-shadow:0 6px 18px rgba(60,40,10,.06);transition:transform .15s,box-shadow .2s}
a.cbox:hover{transform:translateY(-2px);box-shadow:0 12px 26px rgba(60,40,10,.12)}
.cb-ic{flex:none;width:46px;height:46px;border-radius:14px;display:grid;place-items:center;background:#f4ead2;color:#8a6914}
.cb-ic svg{width:22px;height:22px;fill:currentColor}
.cb-wa .cb-ic{background:#25d366;color:#fff}
.cf-head .cb-ic,.cf-ok .cb-ic{background:var(--grad);color:#fff}
.cb-wa{border-color:#bfe9cd;background:linear-gradient(135deg,#f3fcf6,#fff)}
.cb-tx{flex:1;min-width:0;display:flex;flex-direction:column}
.cb-tx b{color:var(--ink);font-size:16px}
.cb-tx span{font-weight:700;color:var(--gold);overflow-wrap:normal;word-break:normal;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cb-pin .cb-tx span{white-space:normal;overflow-wrap:break-word}
.cb-tx small{color:var(--muted);font-size:13px}
.cb-go{flex:none;font-style:normal;font-size:26px;line-height:1;color:#c9b27a}
@media (min-width:760px){.cgrid{grid-template-columns:repeat(3,minmax(0,1fr))}.cgrid .cbox{flex-direction:column;align-items:flex-start;gap:10px;position:relative}.cgrid .cb-tx{width:100%}.cgrid .cb-go{position:absolute;top:18px;right:16px}}
.chelp{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px}
.chelp>div{padding:16px 18px;border-radius:16px;background:#fbf6ea;border:1px solid var(--line)}
.chelp b{display:block;color:var(--ink);font-size:16px;margin-bottom:4px}
.chelp p{margin:0;color:var(--muted);font-size:15px!important}
.cform{display:grid;gap:14px;background:#fff;border:1px solid var(--line);border-radius:22px;padding:20px;box-shadow:0 18px 44px rgba(60,40,10,.1)}
.cf-head{display:flex;gap:12px;align-items:center;padding-bottom:14px;border-bottom:1px solid var(--line)}
.cf-head b{display:block;color:var(--ink);font-size:17px}
.cf-head small{color:var(--muted);font-size:13.5px}
.cf-row{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.cf-hp{position:absolute!important;left:-9999px;width:1px;height:1px;overflow:hidden}
.cform label{display:grid;gap:6px;font-weight:600;font-size:14.5px;color:var(--ink)}
.cform input:not([type=radio]),.cform textarea{font:inherit;font-weight:400;padding:12px 14px;border-radius:12px;border:1px solid var(--line);background:#fffdf8;width:100%;transition:border-color .15s,box-shadow .15s}
.cform input:focus,.cform textarea:focus{outline:0;border-color:#c9a54a;box-shadow:0 0 0 3px rgba(201,165,74,.2)}
.cf-err{margin:0;padding:10px 14px;border-radius:12px;background:#fdecec;color:#a12a2a;font-size:14.5px}
.cf-err a{font-weight:700;color:#128c4a}
.cf-ok{justify-items:center;text-align:center}
.cf-ok .cb-ic{font-size:22px;font-weight:800}
.cf-ok b{color:var(--ink);font-size:18px}
.cf-ok p{margin:0;color:var(--muted)}
.cf-send{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;padding:14px;font-size:16px}
.cf-send svg{width:20px;height:20px;fill:currentColor}
.cf-note{color:var(--muted);text-align:center;font-size:13px}
.cmore{margin-top:12px;color:var(--muted)}

.pimg{margin:22px 0 6px}
.pimg img{display:block;width:100%;height:auto;border-radius:22px;border:1px solid var(--line);box-shadow:0 18px 44px rgba(60,40,10,.12)}
.pimg figcaption{margin-top:8px;color:var(--muted);font-size:14px;text-align:center}
@media (max-width:600px){.page .lead{font-size:17px}.cf-row{grid-template-columns:1fr}.cform{padding:16px}.cbox{padding:14px}}
CSS;
$base = basePath();
$site = origin().$base;
$seo = seoSettings();
$org = $seo['org'];
$e = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES);
$path = trim(rawurldecode(substr(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH), strlen($base) - 1)), '/');
const POLICY_UPDATED = '25 December 2026';

$keyOf = ['how-it-works' => 'how', 'about-us' => 'about', 'contact-us' => 'contact', 'faq' => 'faq',
  'privacy-policy' => 'privacy', 'terms-and-conditions' => 'terms', 'refund-policy' => 'refund'];
$key = $keyOf[$path] ?? null;
if(!$key){ http_response_code(404); header('Location: '.$site); exit; }

$name = SITE_NAME;
$phone = preg_replace('/^(\d{2})(\d{5})(\d+)$/', '+$1 $2 $3', SITE_WHATSAPP);
$wa = 'https://wa.me/'.SITE_WHATSAPP;
$email = $org['email'];
$place = implode(', ', array_filter([$org['address'], $org['city'], $org['state'], $org['pincode']]));
$contactLine = 'WhatsApp / call <a href="'.$e($wa).'">'.$e($phone).'</a>'.($email ? ' or email <a href="mailto:'.$e($email).'">'.$e($email).'</a>' : '');
$pg = $seo['pages'][$key];
$h1 = preg_replace('/\s*[|\-–].*$/u', '', $pg['title']);
$canon = $site.$path;
$ld = [crumbsLd([['Home', $site], [$h1, $canon]])];
$cta = '<div class="cta"><div><b>Ready for your own card?</b><p>Fill in your details in about 2 minutes - we design it and send it to you.</p></div>'
  .'<a class="btn" href="'.$e($site).'create-my-card">Create My Card</a></div>';

// ---- page text: [heading, html] sections ----
$sections = [];
$intro = '';
switch($key){
case 'how':
  $intro = 'A '.$e($name).' card is a printed PVC visiting card with an NFC chip and a QR code. One tap or scan opens your digital card on the customer\'s phone - no app needed.';
  $steps = [
    ['Send your details', 'Tap Create My Card and fill in your name, business, contact details and services. It takes about 2 minutes.'],
    ['We design your card', 'Our team picks a design for your type of business, adds your logo, photos and services, and sends you a private link to check everything.'],
    ['Your digital card goes live', 'Once you approve it, your card gets its own link (for example '.$e($site).'c/your-name). You can share it on WhatsApp, Instagram or anywhere.'],
    ['Get your NFC card', 'We print a premium PVC card with your details, a QR code and an NFC chip that opens your digital card.'],
    ['Customers tap, scan and save', 'A tap on most smartphones (or a scan of the QR code with any camera) opens your card. Customers can call, WhatsApp, get directions, save your contact, book or leave a review.'],
  ];
  $ol = '';
  foreach($steps as $i => [$t, $d]) $ol .= '<li><span class="num">'.($i + 1).'</span><div><h3>'.$t.'</h3><p>'.$d.'</p></div></li>';
  $sections[] = ['The 5 simple steps', '<ol class="steps">'.$ol.'</ol>'];
  $sections[] = ['What your digital card can show', '<ul class="ticks"><li>Call, WhatsApp, email and website buttons</li><li>Google Maps directions to your shop or clinic</li>'
    .'<li>Your services or products with photos and prices</li><li>Booking, message and call-back forms that reach you by email</li>'
    .'<li>Customer reviews with star ratings</li><li>"Save contact" so your number goes straight into their phone</li>'
    .'<li>Social media links and a QR code to share</li><li>It can be added to the home screen like an app and opens even on slow internet</li></ul>'];
  $sections[] = ['NFC or QR - which one works?', '<p>Both. Most modern Android phones and iPhones (iPhone XS and newer) read NFC: the customer just holds the phone near the card. '
    .'For phones without NFC, or with NFC turned off, the QR code on the card opens the same page with the camera.</p>'];
  $sections[] = ['Changing your details later', '<p>Your printed card never needs to change. When your phone number, offers, services or photos change, message us and we update your digital card - the same link and the same NFC card keep working.</p>'];
  $ld[] = ['@context' => 'https://schema.org', '@type' => 'HowTo', 'name' => 'How to get an NFC digital visiting card from '.$name,
    'step' => array_map(fn($s, $i) => ['@type' => 'HowToStep', 'position' => $i + 1, 'name' => $s[0], 'text' => strip_tags($s[1])], $steps, array_keys($steps))];
  break;

case 'about':
  $intro = $e($name).' makes NFC and QR digital visiting cards for shops, clinics, professionals and service businesses.';
  $sections[] = ['What we do', '<p>A paper visiting card gets lost, and it cannot show your services, location or reviews. We give your business a digital card on its own link, plus a premium PVC card with an NFC chip and QR code that opens it. '
    .'Your customers get everything in one tap - call, WhatsApp, directions, services, offers and reviews - and can save your contact straight into their phone.</p>'];
  $sections[] = ['Who it is for', '<p>Doctors and clinics, lawyers, jewellers, salons, shops, restaurants, real estate agents, repair services, coaches, consultants and any business that meets customers face to face. '
    .'We have ready designs for many types of business, and every card is set up by our team - you do not have to design anything yourself.</p>'];
  $sections[] = ['How we work', '<ul class="ticks"><li>You send your details in about 2 minutes</li><li>We design the card and send you a private link to check it</li>'
    .'<li>Every card is checked before it goes live</li><li>We print and deliver your NFC card</li><li>Later changes are done by our team when you message us</li></ul>'];
  $sections[] = ['Our promise', '<p>Clear pricing told to you before you order, no app for your customers to install, and a real person to talk to on WhatsApp. '
    .'See real cards made for our customers on the <a href="'.$e($site).'customers">Card designs</a> page.</p>'];
  $sections[] = ['Contact', '<p>'.$contactLine.'.'.($place ? '<br>Address: '.$e($place) : '').'</p>'];
  $ld[] = ['@context' => 'https://schema.org', '@type' => 'AboutPage', 'name' => $h1, 'url' => $canon,
    'mainEntity' => array_filter(['@type' => 'Organization', 'name' => $org['name'], 'url' => $site, 'logo' => $site.'dist/brand/app-icon.png', 'email' => $email ?: null, 'telephone' => '+'.SITE_WHATSAPP])];
  break;

case 'contact':
  $intro = 'Questions about a card, an order or a change? Message us - a real person from our team replies.';
  $ic = fn($d, $vb = '0 0 24 24') => '<svg viewBox="'.$vb.'" aria-hidden="true"><path d="'.$d.'"/></svg>';
  $icWa = $ic('M16 3a13 13 0 0 0-11.2 19.6L3 29l6.6-1.7A13 13 0 1 0 16 3zm0 23.6c-2 0-3.9-.5-5.6-1.5l-.4-.2-3.9 1 1-3.8-.3-.4A10.6 10.6 0 1 1 16 26.6zm5.8-7.9c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2l-1 1.2c-.2.2-.4.2-.7.1-.3-.2-1.4-.5-2.6-1.6-1-.9-1.6-1.9-1.8-2.2-.2-.3 0-.5.1-.7l.5-.6.3-.5c.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.2-1.2 2.9s1.2 3.4 1.4 3.6c.2.2 2.4 3.7 5.8 5.2 2.9 1.1 3.4.9 4.1.8.6-.1 1.9-.8 2.2-1.5.3-.7.3-1.4.2-1.5-.1-.2-.3-.3-.6-.4z', '0 0 32 32');
  $icPhone = $ic('M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25c1.1.37 2.3.57 3.6.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z');
  $icMail = $ic('M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm8 7.2L4 6.5V8l8 4.7L20 8V6.5z');
  $icPin = $ic('M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z');
  $go = '<i class="cb-go" aria-hidden="true">›</i>';
  $box = fn($cls, $href, $icon, $t, $v, $sub, $ext = false) => ($href ? '<a class="cbox '.$cls.'" href="'.$e($href).'"'.($ext ? ' target="_blank" rel="noopener"' : '').'>' : '<div class="cbox '.$cls.'">')
    .'<span class="cb-ic">'.$icon.'</span><span class="cb-tx"><b>'.$e($t).'</b><span>'.$e($v).'</span><small>'.$e($sub).'</small></span>'.($href ? $go.'</a>' : '</div>');
  // the form comes first: name, email, phone, message -> our inbox (api ?r=contact)
  $sections[] = ['', '<form class="cform" id="cform" novalidate>'
    .'<div class="cf-head"><span class="cb-ic">'.$icMail.'</span><span><b>Send us a message</b><small>We reply on email, WhatsApp or a call - usually the same day.</small></span></div>'
    .'<div class="cf-row"><label>Your name *<input name="name" required maxlength="80" autocomplete="name" placeholder="e.g. Rakesh Soni"></label>'
    .'<label>Email *<input name="email" type="email" required maxlength="120" autocomplete="email" placeholder="you@example.com"></label></div>'
    .'<label>Phone number *<input name="phone" type="tel" required maxlength="30" autocomplete="tel" inputmode="tel" placeholder="98765 43210"></label>'
    .'<label>Message *<textarea name="message" rows="4" maxlength="2000" required placeholder="Write your question or the change you need"></textarea></label>'
    .'<label class="cf-hp" aria-hidden="true">Website <input name="website" tabindex="-1" autocomplete="off"></label>'
    .'<p class="cf-err" id="cf-err" role="alert" hidden></p>'
    .'<button class="btn cf-send" type="submit">'.$icMail.' Send message</button>'
    .'<small class="cf-note">Your details are used only to reply to you.</small></form>'
    .'<div class="cform cf-ok" id="cf-ok" hidden><span class="cb-ic">✓</span><b>Thank you! Your message is sent.</b><p>Our team will reply to you soon.</p></div>'
    .'<script>(function(){var f=document.getElementById("cform"),er=document.getElementById("cf-err"),api='.json_encode($base.'api/').',t0=Date.now();'
    .'function bad(m,w){er.hidden=false;er.innerHTML="";er.appendChild(document.createTextNode(m));if(w){var a=document.createElement("a");a.href='.json_encode($wa).';a.target="_blank";a.rel="noopener";a.textContent=" Message us on WhatsApp";er.appendChild(a)}}'
    .'f.addEventListener("submit",function(e){e.preventDefault();er.hidden=true;'
    .'var x=f.elements,d={name:x.name.value.trim(),email:x.email.value.trim(),phone:x.phone.value.trim(),message:x.message.value.trim(),website:x.website.value,secs:Math.round((Date.now()-t0)/1000)};'
    .'if(!d.name)return bad("Please enter your name.");if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email))return bad("Please enter a valid email.");'
    .'if(d.phone.replace(/\D/g,"").length<10)return bad("Please enter a valid phone number.");if(d.message.length<2)return bad("Please write your message.");'
    .'var b=f.querySelector("button");b.disabled=true;b.lastChild.textContent=" Sending...";'
    .'fetch(api+"?r=config",{credentials:"same-origin"}).then(function(r){return r.json()}).then(function(c){'
    .'return fetch(api+"?r=contact",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json","X-CSRF":c.csrf},body:JSON.stringify(d)})})'
    .'.then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(j.error||"Could not send");return j})})'
    .'.then(function(){f.hidden=true;document.getElementById("cf-ok").hidden=false})'
    .'.catch(function(x){bad(x.message||"Could not send. Please try again.",true);b.disabled=false;b.lastChild.textContent=" Send message"})})})()</script>'];
  $sections[] = ['Talk to us', '<div class="cgrid">'
    .$box('cb-wa', $wa, $icWa, 'WhatsApp', $phone, 'Fastest reply - chat with our team', true)
    .$box('cb-call', 'tel:+'.SITE_WHATSAPP, $icPhone, 'Call us', $phone, 'Talk to a real person')
    .($email ? $box('cb-mail', 'mailto:'.$email, $icMail, 'Email', $email, 'For details and documents') : '')
    .($place ? $box('cb-pin', '', $icPin, 'Address', $place, 'Our office') : '')
    .'</div>'];
  $sections[] = ['We can help with', '<div class="chelp">'
    .'<div><b>A new NFC card</b><p>Tell us your business and we suggest a design. Or fill the <a href="'.$e($site).'create-my-card">Create My Card</a> form yourself.</p></div>'
    .'<div><b>A change on your card</b><p>New number, new services, new photos or prices - send the change and your card link.</p></div>'
    .'<div><b>Orders and delivery</b><p>Ask about your order, printing, delivery or a damaged card. See our <a href="'.$e($site).'refund-policy">Refund Policy</a>.</p></div>'
    .'</div>'];
  $sections[] = ['Before you message', '<ul class="ticks"><li>Your name and business name</li><li>Your card link, if you already have a card</li>'
    .'<li>For a change: the new text, or a screenshot of what to change</li><li>For a damaged card: photos of the card (within 7 days of delivery)</li></ul>'];
  $cq = [
    ['How long does it take?', 'Your digital card is usually ready soon after you send your details and approve the design. Printing and delivery of the NFC card take a few more days depending on your location.'],
    ['Can I share my card without the physical card?', 'Yes. Your digital card has its own link and QR code - share it on WhatsApp, Instagram, email or print the QR on your shop counter.'],
    ['Is my information safe?', 'We use your details only to make and show your card and to contact you about it. We never sell your information.'],
  ];
  $sections[] = ['Common questions', '<div class="faqs">'.implode('', array_map(fn($f) => '<details><summary>'.$e($f[0]).'</summary><p>'.$e($f[1]).'</p></details>', $cq))
    .'</div><p class="cmore">More answers on our <a href="'.$e($site).'faq">FAQ page</a> · <a href="'.$e($site).'how-it-works">How it works</a> · <a href="'.$e($site).'customers">Card designs</a></p>'];
  $ld[] = ['@context' => 'https://schema.org', '@type' => 'ContactPage', 'name' => $h1, 'url' => $canon,
    'mainEntity' => array_filter(['@type' => 'Organization', 'name' => $org['name'], 'url' => $site, 'email' => $email ?: null,
      'contactPoint' => ['@type' => 'ContactPoint', 'telephone' => '+'.SITE_WHATSAPP, 'contactType' => 'customer service', 'areaServed' => 'IN', 'availableLanguage' => ['en', 'hi']]])];
  break;

case 'faq':
  $intro = 'Short answers to what people ask us most. Anything else? <a href="'.$e($wa).'">Ask us on WhatsApp</a>.';
  $more = [
    ['Which phones can read the NFC card?', 'Most Android phones with NFC and iPhone XS or newer open the card with a tap. Any phone with a camera can scan the QR code printed on the same card.'],
    ['Do I need internet to share my card?', 'Your customer needs internet to open your card the first time. After that, a card saved to the home screen also opens on slow internet.'],
    ['Can I share my card without the physical card?', 'Yes. Your digital card has its own link and QR code - share it on WhatsApp, Instagram, email or print the QR on your shop counter.'],
    ['How do customers contact me from the card?', 'With one tap they can call, WhatsApp, email, get directions or save your contact. Booking, message and call-back forms send the details to your email.'],
    ['How long does it take?', 'Your digital card is usually ready soon after you send your details and approve the design. Printing and delivery of the NFC card take a few more days depending on your location.'],
    ['Can I have reviews on my card?', 'Yes. Customers can leave a star rating and a review on your card. Only real reviews from your customers are shown.'],
    ['Is my information safe?', 'We use your details only to make and show your card and to contact you about it. We never sell your information. Read our Privacy Policy for details.'],
    ['What if my card arrives damaged?', 'Tell us within 7 days of delivery with photos and we replace it free if the damage, chip problem or printing mistake is from our side. See our Refund Policy.'],
  ];
  $all = array_merge($seo['faq'], $more);
  $list = '';
  foreach($all as $i => [$q, $a]) $list .= '<details'.($i === 0 ? ' open' : '').'><summary>'.$e($q).'</summary><p>'.$e($a).'</p></details>';
  $sections[] = ['', '<div class="faqs">'.$list.'</div>'];
  $ld[] = ['@context' => 'https://schema.org', '@type' => 'FAQPage',
    'mainEntity' => array_map(fn($f) => ['@type' => 'Question', 'name' => $f[0], 'acceptedAnswer' => ['@type' => 'Answer', 'text' => $f[1]]], $all)];
  break;

case 'privacy':
  $intro = 'This policy explains what information '.$e($name).' collects, why, and the choices you have. It follows the Information Technology Act, 2000 and the Digital Personal Data Protection Act, 2023 of India.';
  $sections = [
    ['Who we are', '<p>'.$e($name).' ("we", "us") makes NFC and QR digital visiting cards and runs this website ('.$e($site).'). For any privacy question, '.$contactLine.'.</p>'],
    ['Information we collect', '<ul>'
      .'<li><b>Create My Card form:</b> your name, designation, business name and type, mobile and WhatsApp number, email, address, map link, website, services, about text, photo, logo, social media links and any note you add. What you type is saved as you go (even before you press Submit) so our team can help you finish your card.</li>'
      .'<li><b>Card details:</b> everything shown on your digital card, which you or our team add.</li>'
      .'<li><b>Forms on a card:</b> when someone books, sends a message, asks for a call back or places an order on a card, we collect their name, phone, email and the details they enter, and send them to the card owner by email.</li>'
      .'<li><b>Reviews:</b> name, rating, review text and optional photos.</li>'
      .'<li><b>Usage:</b> how many times a card is opened (a simple count, not who opened it), and basic server logs (IP address, browser) kept for security.</li></ul>'],
    ['How we use it', '<ul><li>To create, show and host digital cards and print NFC cards</li><li>To contact you about your order and changes on WhatsApp, phone or email</li>'
      .'<li>To pass enquiries from a card to its owner</li><li>To prevent spam, misuse and fraud</li><li>To improve the website</li></ul><p>We do not sell or rent personal information, and we do not use it for advertising by others.</p>'],
    ['What is public', '<p>Once a card is approved, everything on it is public: anyone with the link, QR code or NFC card can see it, search engines may show it, and it may appear on our Card designs page. Do not add details you do not want to share. Reviews shown on a card are public too.</p>'],
    ['Who we share it with', '<p>Only with the services needed to run the website - our hosting provider (servers in India or abroad) and email delivery - and only as needed. We may share information if the law requires it.</p>'],
    ['Cookies and storage on your phone', '<p>We use one session cookie for logins and to protect forms. Your phone may save drafts of forms you are filling, and pages you have opened so they work on slow internet. '
      .($seo['ga'] ? 'We use Google Analytics to count visits; it sets its own cookies. ' : '').'We do not use advertising cookies.</p>'],
    ['How long we keep it', '<p>Card details are kept while the card is active. Unfinished Create My Card forms and enquiries are deleted when they are no longer needed. You can ask us to delete your data at any time.</p>'],
    ['Your rights', '<p>You can ask to see, correct or delete your personal information, or withdraw your consent, by contacting us. When a card is deleted, its enquiries and reviews are deleted with it. We reply within 30 days.</p>'],
    ['Children', '<p>Our service is meant for businesses and people aged 18 or above.</p>'],
    ['Security', '<p>Passwords are stored encrypted, the website uses HTTPS, and only our team can see unpublished details. No online service is completely secure, but we take reasonable care to protect your data.</p>'],
    ['Grievance contact', '<p>If you have a complaint about how your data is handled, '.$contactLine.'. We aim to resolve complaints within 30 days.</p>'],
    ['Changes', '<p>We may update this policy. The date at the top shows the latest version.</p>'],
  ];
  break;

case 'terms':
  $intro = 'These terms apply when you use this website or order a digital card or NFC card from '.$e($name).'.';
  $sections = [
    ['Our service', '<p>We make digital visiting cards that open on their own link, and printed PVC cards with an NFC chip and QR code that open them. Our team sets up, checks and updates cards for our customers.</p>'],
    ['Orders and payment', '<p>The price of your card and any extras is told to you before you order. Work starts after payment as agreed with you. Prices may change for new orders.</p>'],
    ['Your information and content', '<p>You must give correct details and have the right to use the photos, logos and names on your card. You are responsible for what your card says about your business.</p>'],
    ['Approval and removal', '<p>Every card is checked before it goes live. We may decline, ask for changes to, or remove a card with false, misleading, illegal, hateful or adult content, or one that uses someone else\'s name or brand without permission.</p>'],
    ['Physical cards', '<p>Cards are printed with the design of your digital card. Colours and finish may look slightly different from the screen. NFC works on most modern smartphones; the QR code works on any phone with a camera.</p>'],
    ['Reviews and enquiries', '<p>Reviews on cards must be honest and from real customers. We may hide or remove reviews that are fake, abusive or off-topic. Enquiries sent from a card go to the card owner, who is responsible for replying.</p>'],
    ['Availability', '<p>We aim to keep every card online at all times but cannot promise uninterrupted service. We may improve or change features of the service.</p>'],
    ['Our designs', '<p>Card designs, the website and its code belong to '.$e($name).'. Your own content (name, logo, photos) stays yours.</p>'],
    ['Liability', '<p>We are not responsible for losses caused by wrong details given to us, by how others use the information on your card, or by events outside our control. Our total liability for any order is limited to the amount paid for it.</p>'],
    ['Law', '<p>These terms are governed by the laws of India.</p>'],
    ['Changes and contact', '<p>We may update these terms; the latest version is always on this page. Questions? '.$contactLine.'.</p>'],
  ];
  break;

case 'refund':
  $intro = 'Every card is made specially for you, so here is exactly when you can get a refund or a free replacement.';
  $sections = [
    ['Cancellation before work starts', '<p>You can cancel for a full refund before we start designing your card.</p>'],
    ['Digital card', '<p>Once your digital card has been designed and approved by you, the setup work is complete and is not refundable.</p>'],
    ['Physical cards and stands', '<p>NFC cards and stands are printed with your details, so they cannot be returned or refunded once printing has started.</p>'],
    ['Damaged or wrong items', '<p>If your card arrives damaged, the NFC chip does not work, or there is a printing mistake from our side, tell us within 7 days of delivery with photos. We will replace it free of cost.</p>'],
    ['How refunds are paid', '<p>Approved refunds are paid to the original payment method within 7 working days.</p>'],
    ['Contact', '<p>For a cancellation, replacement or refund, '.$contactLine.'.</p>'],
  ];
  break;
}

$legal = in_array($key, ['privacy', 'terms', 'refund']);
siteHead(['title' => $pg['title'], 'desc' => $pg['description'], 'keywords' => $pg['keywords'], 'canonical' => $canon,
  'image' => $seo['ogImage'] ? $site.'uploads/'.$seo['ogImage'] : $site.'dist/brand/app-icon.png', 'ld' => $ld, 'extra' => '<style>'.PAGES_CSS.'</style>']);
siteHeader();
echo '<main class="wrap page">';
siteCrumbs([['Home', $site], [$h1, $canon]], true);
echo '<header class="page-head"><span class="kicker">'.($legal ? 'Legal' : $e($name)).'</span><h1>'.$e($h1).'</h1>'
  .($legal ? '<p class="upd">Last updated: '.POLICY_UPDATED.'</p>' : '').'<p class="lead">'.$intro.'</p></header>';
// a real product photo (our customers' digital cards on phones with their printed NFC cards) on the about and how-it-works pages
if(in_array($key, ['how', 'about'])) echo '<figure class="pimg"><img src="'.$e($base).'dist/img/real-nfc-cards.jpg" width="2400" height="1280" loading="lazy" decoding="async"'
  .' alt="Real '.$e($name).' cards: customers\' digital visiting cards on phones with their printed NFC PVC cards"><figcaption>Real cards we made for our customers - the digital card on the phone and the printed NFC card.</figcaption></figure>';
foreach($sections as [$h, $html]) echo '<section>'.($h ? '<h2>'.$e($h).'</h2>' : '').$html.'</section>';
if(!$legal && $key !== 'contact') echo $cta;
echo '</main>';
siteFooter();
