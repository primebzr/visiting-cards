<?php
const NEED_SESSION = 1;
require __DIR__.'/config.php';
require __DIR__.'/mail.php';

const STR_FIELDS = ['businessType','offerType','theme','primary','name','title','qualification','business','tagline','headline','footer','phone','whatsapp','email',
  'website','address','mapUrl','about','ctaLabel','ctaType','ctaUrl','promoTitle','promoButton','rating','reviewCount',
  'instagram','facebook','youtube','linkedin','twitter','brandIcon','pattern','askType','askNote','askStep','seoTitle','seoDesc','seoKeywords']; // ask*: from "Create My Card" (the owner's words, how far they got); seo*: admin's own title / description for Google
const URL_FIELDS = ['website','mapUrl','ctaUrl','instagram','facebook','youtube','linkedin','twitter'];
const ACTIONS    = ['call','whatsapp','email','location','website','booking','save','share'];
const IMG_FIELDS = ['photo','logo','icon'];
const STATUSES   = ['pending','approved','rejected'];            // reviews
// request = sent by the owner from "Create My Card", draft = waiting for the owner to fill in details from their link
const CARD_STATUSES = ['request','draft','pending','approved','rejected'];
// details the owner fills in from the link; everything else (design, business type, buttons, rating) is decided by admin
const OWNER_FIELDS = ['name','title','qualification','business','tagline','headline','footer','phone','whatsapp','email','website','address','mapUrl','about',
  'services','promoTitle','promoButton','ctaLabel','instagram','facebook','youtube','linkedin','twitter','photo','logo','icon'];
const UPLOADS    = __DIR__.'/../uploads/';

function out($d, $code = 200){
  http_response_code($code);
  header('Content-Type: application/json; charset=utf-8');
  header('Cache-Control: no-store');
  echo json_encode($d, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
  exit;
}
function fail($msg, $code = 400){ out(['error' => $msg], $code); }
function needAdmin(){ if(empty($_SESSION['admin']) || empty($_SESSION['role'])) fail('Please login', 401); }
// ---------- stay logged in ----------
// After login the browser keeps a 30-day cookie, so admin stays logged in even after closing the browser or a server session clean-up.
// It ends 30 days after login (using the site does not stretch it), so everyone logs in again once a month.
// Logout, a password change, blocking or deleting the login ends it.
const REM = 'tt_rem'; const REM_LIFE = 30 * 86400; // 30 days
function remCookie($v, $t){
  setcookie(REM, $v, ['expires' => $t, 'path' => '/', 'httponly' => true, 'samesite' => 'Lax',
    'secure' => ($_SERVER['HTTPS'] ?? '') === 'on' || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https']);
}
function remIssue($id){
  $sel = bin2hex(random_bytes(8)); $tok = bin2hex(random_bytes(32));
  db()->prepare('INSERT INTO admin_tokens VALUES(?,?,?,?,?)')->execute([$sel, $id, hash('sha256', $tok), time(), time()]);
  db()->prepare('DELETE FROM admin_tokens WHERE created<?')->execute([time() - REM_LIFE]); // old ones of every login
  remCookie($sel.':'.$tok, time() + REM_LIFE);
  return $sel;
}
function remForget(){
  $c = (string)($_COOKIE[REM] ?? '');
  if($c !== '') db()->prepare('DELETE FROM admin_tokens WHERE sel=?')->execute([substr($c, 0, 16)]);
  remCookie('', time() - 3600);
}
function remRestore(){
  $c = (string)($_COOKIE[REM] ?? '');
  $ok = preg_match('/^([a-f0-9]{16}):([a-f0-9]{64})$/', $c, $m);
  if(!empty($_SESSION['admin']) && empty($_SESSION['rem'])) return; // logged in without the cookie (old login): nothing to check
  if(empty($_SESSION['admin']) && !$ok) return;
  $sel = $ok ? $m[1] : (string)$_SESSION['rem'];
  $q = db()->prepare('SELECT t.hash, t.created, a.id, a.role, a.name, a.email FROM admin_tokens t JOIN admins a ON a.id=t.admin_id AND a.active=1 WHERE t.sel=?');
  $q->execute([$sel]); $r = $q->fetch();
  // gone (logout elsewhere, password changed, blocked, deleted), wrong or older than 30 days: logged out
  if(!$r || $r['created'] < time() - REM_LIFE || ($ok && !hash_equals($r['hash'], hash('sha256', $m[2])))){
    if(!empty($_SESSION['admin'])){ $_SESSION = []; session_regenerate_id(true); }
    remForget(); return;
  }
  if(empty($_SESSION['admin'])){
    session_regenerate_id(true);
    db()->prepare('UPDATE admin_tokens SET used=? WHERE sel=?')->execute([time(), $sel]);
  }
  // role / name always fresh from the team list
  $_SESSION['admin'] = (int)$r['id']; $_SESSION['role'] = $r['role']; $_SESSION['name'] = $r['name']; $_SESSION['email'] = $r['email']; $_SESSION['rem'] = $sel;
}
remRestore();
function isSuper(){ return ($_SESSION['role'] ?? '') === 'superadmin'; }
function needSuper(){ needAdmin(); if(!isSuper()) fail('Only the Super Admin can do this.', 403); }
// Admin = a customer: only their own cards (and those cards' enquiries / reviews). Super Admin: everything.
// SQL condition on a cards column ("owner" or "c.owner")
function own($col = 'owner'){ return isSuper() ? '1=1' : $col.'='.(int)$_SESSION['admin']; }
function ownCard($id){ // a card this login may open, or 404
  $q = db()->prepare('SELECT * FROM cards WHERE id=? AND '.own()); $q->execute([(int)$id]);
  return $q->fetch() ?: fail('Card not found', 404);
}
function owners(){ // customers (Admin logins) a card can be given to
  return array_map(fn($r) => ['id' => (int)$r['id'], 'name' => $r['name'], 'email' => $r['email']], db()->query("SELECT id, name, email FROM admins WHERE role='admin' ORDER BY name, email")->fetchAll());
}
const CH_DIR = __DIR__.'/../private/claude-help/';
function chOut($r){ return ['id' => (int)$r['id'], 'title' => $r['title'], 'body' => $r['body'], 'page' => $r['page_url'], 'priority' => $r['priority'],
  'status' => $r['status'], 'note' => (string)$r['claude_note'], 'files' => json_decode((string)$r['files'], true) ?: [],
  'created' => date('Y-m-d H:i', (int)$r['created_at']), 'createdAt' => (int)$r['created_at'], 'updated' => $r['updated_at'] ? date('Y-m-d H:i', (int)$r['updated_at']) : '']; }
// a 360 px JPEG of an attached picture (phone photos are 3-6 MB), made once and kept next to it
function chThumb($src){
  $dst = CH_DIR.'thumbs/'.pathinfo($src, PATHINFO_FILENAME).'.jpg';
  if(is_file($dst)) return $dst;
  if(!function_exists('imagecreatefromstring') || !function_exists('imagejpeg')) return '';
  $info = @getimagesize($src); if(!$info || $info[0] * $info[1] > 50000000) return '';
  $im = @imagecreatefromstring((string)file_get_contents($src)); if(!$im) return '';
  $o = function_exists('exif_read_data') && $info[2] === IMAGETYPE_JPEG ? (int)(@exif_read_data($src)['Orientation'] ?? 1) : 1;
  if($o === 3) $im = imagerotate($im, 180, 0); elseif($o === 6) $im = imagerotate($im, -90, 0); elseif($o === 8) $im = imagerotate($im, 90, 0);
  $w = imagesx($im); $h = imagesy($im); $k = min(1, 360 / max($w, $h));
  $t = imagecreatetruecolor(max(1, (int)round($w * $k)), max(1, (int)round($h * $k)));
  imagefill($t, 0, 0, imagecolorallocate($t, 255, 255, 255));
  imagecopyresampled($t, $im, 0, 0, 0, 0, imagesx($t), imagesy($t), $w, $h);
  if(!is_dir(CH_DIR.'thumbs')) @mkdir(CH_DIR.'thumbs', 0750, true);
  $ok = @imagejpeg($t, $dst, 78);
  return $ok ? $dst : '';
}
// pictures / PDFs attached to a Claude Help query (kept outside the website folder's public paths)
function chFiles(){
  $out = [];
  if(empty($_FILES['files']['name']) || !is_array($_FILES['files']['name'])) return $out;
  if(!is_dir(CH_DIR)) mkdir(CH_DIR, 0750, true);
  foreach($_FILES['files']['name'] as $i => $name){
    if(count($out) >= 6 || $_FILES['files']['error'][$i] !== UPLOAD_ERR_OK) continue;
    if($_FILES['files']['size'][$i] > 8 * 1024 * 1024) fail('A file is bigger than 8 MB.');
    $ext = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'application/pdf' => 'pdf'][mime_content_type($_FILES['files']['tmp_name'][$i])] ?? '';
    if(!$ext) fail('Only pictures (JPG, PNG, WEBP) and PDF files can be attached.');
    $f = bin2hex(random_bytes(10)).'.'.$ext;
    move_uploaded_file($_FILES['files']['tmp_name'][$i], CH_DIR.$f);
    $out[] = ['file' => $f, 'name' => mb_substr(basename((string)$name), 0, 80)];
  }
  return $out;
}
// card the owner opens from the private link admin shared (only while it is not live yet)
function inviteCard($token){
  if(!preg_match('/^[a-f0-9]{32}$/', (string)$token)) fail('This link is not valid', 404);
  $q = db()->prepare('SELECT * FROM cards WHERE invite=?'); $q->execute([$token]);
  return $q->fetch() ?: fail('This link is not valid any more', 404);
}
// limiter: max $n actions of $key per hour from one visitor IP (stored in the DB, so dropping the cookie does not reset it)
function throttle($key, $n, $win = 3600){
  $ip = @inet_pton($_SERVER['REMOTE_ADDR'] ?? '') ?: "\0";
  $db = db();
  if(random_int(1, 50) === 1) $db->prepare('DELETE FROM hits WHERE t < ?')->execute([time() - 86400]);
  $q = $db->prepare('SELECT COUNT(*) FROM hits WHERE k=? AND ip=? AND t>?'); $q->execute([$key, $ip, time() - $win]);
  if($q->fetchColumn() >= $n) fail('Too many attempts, please try again later', 429);
  $db->prepare('INSERT INTO hits(k, ip, t) VALUES(?,?,?)')->execute([$key, $ip, time()]);
}

function cleanData($in){
  $d = [];
  foreach(STR_FIELDS as $k){
    $v = trim(mb_substr((string)($in[$k] ?? ''), 0, $k === 'about' ? 2000 : 300));
    if(in_array($k, URL_FIELDS) && $v !== '' && !preg_match('#^https?://#i', $v)) $v = 'https://'.$v;
    $d[$k] = $v;
  }
  if(!preg_match('/^#[0-9a-f]{6}$/i', $d['primary'])) $d['primary'] = '';
  if(!in_array($d['theme'], ['legal','blood','dental','tech','gym','salon','food','jewel','green','edu','custom'])) $d['theme'] = 'tech';
  if(!in_array($d['ctaType'], ['contact','call','email','link'])) $d['ctaType'] = 'contact'; // 'contact' = opens the booking / enquiry form
  $d['verified'] = !empty($in['verified']);
  $d['sample'] = !empty($in['sample']); // sample card: only in the Card Designs slider, hidden from Google
  $d['actions'] = array_values(array_slice(array_filter((array)($in['actions'] ?? []), fn($a) => in_array($a, ACTIONS, true)), 0, 4));
  $d['services'] = [];
  // business type: what the card lists - services (clinic, lawyer...) or products (shop...)
  if($d['offerType'] !== 'products') $d['offerType'] = 'services';
  $str = fn($v, $n) => trim(mb_substr((string)$v, 0, $n));
  foreach(array_slice((array)($in['services'] ?? []), 0, 20) as $s){
    if(!is_array($s) || ($t = $str($s['title'] ?? '', 80)) === '') continue;
    $d['services'][] = ['icon' => preg_replace('/[^a-z0-9-]/', '', (string)($s['icon'] ?? '')), 'title' => $t,
      'desc' => $str($s['desc'] ?? '', 300), 'price' => $str($s['price'] ?? '', 40), 'unit' => $str($s['unit'] ?? '', 40),
      'duration' => $str($s['duration'] ?? '', 40),
      'mrp' => $str($s['mrp'] ?? '', 40), 'category' => $str($s['category'] ?? '', 40), 'stock' => ($s['stock'] ?? '') === 'out' ? 'out' : '',
      'helps' => array_values(array_slice(array_filter(array_map(fn($p) => $str($p, 160), (array)($s['helps'] ?? [])), 'strlen'), 0, 6)),
      'points' => array_values(array_slice(array_filter(array_map(fn($p) => $str($p, 120), (array)($s['points'] ?? [])), 'strlen'), 0, 8)),
      'action' => in_array($s['action'] ?? '', ['book', 'whatsapp', 'call', 'enquire']) ? $s['action'] : '', // '' = default for the business type
      'img' => preg_match('/^[a-f0-9]+\.(jpg|png|webp)$/', (string)($s['img'] ?? '')) ? $s['img'] : ''];
  }
  return $d;
}

// one uploaded image (JPG / PNG / WEBP, max 4MB) saved into uploads/; returns its file name
function uploadOne($f){
  if($f['error'] !== UPLOAD_ERR_OK || $f['size'] > 4e6) fail('Upload failed or file is larger than 4MB');
  $ext = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'][(new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name'])] ?? fail('Use a JPG, PNG or WEBP image');
  $name = bin2hex(random_bytes(10)).'.'.$ext;
  if(!move_uploaded_file($f['tmp_name'], UPLOADS.$name)) fail('Could not save upload', 500);
  return $name;
}
function delFile($f){ if($f && preg_match('/^[a-f0-9]+\.(jpg|png|webp)$/', $f)) @unlink(UPLOADS.$f); }

// validates every uploaded image first, then moves them into uploads/ (keeps old files unless replaced/removed)
function saveUploads(&$d, $old){
  $types = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
  $ok = [];
  foreach(IMG_FIELDS as $k){
    $f = $_FILES[$k] ?? null;
    if(!$f || $f['error'] === UPLOAD_ERR_NO_FILE) continue;
    if($f['error'] !== UPLOAD_ERR_OK || $f['size'] > 4e6) fail(ucfirst($k).': upload failed or file is larger than 4MB');
    $ext = $types[(new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name'])] ?? null;
    if(!$ext) fail(ucfirst($k).' must be a JPG, PNG or WEBP image');
    $ok[$k] = [$f['tmp_name'], $ext];
  }
  foreach(IMG_FIELDS as $k){
    $d[$k] = $old[$k] ?? '';
    if(!empty($_POST["remove_$k"])){ delFile($d[$k]); $d[$k] = ''; }
    if(isset($ok[$k])){
      $name = bin2hex(random_bytes(10)).'.'.$ok[$k][1];
      if(!move_uploaded_file($ok[$k][0], UPLOADS.$name)) fail('Could not save upload', 500);
      delFile($d[$k]);
      $d[$k] = $name;
    }
  }
  // photo per service/product: new file "svcimg_<index>", or keep one the card already had
  $had = array_filter(array_column($old['services'] ?? [], 'img'));
  $d['services'] ??= [];
  foreach($d['services'] as $i => &$s){
    if($s['img'] && !in_array($s['img'], $had, true)) $s['img'] = '';
    $f = $_FILES["svcimg_$i"] ?? null;
    if(!$f || $f['error'] === UPLOAD_ERR_NO_FILE) continue;
    if($f['error'] !== UPLOAD_ERR_OK || $f['size'] > 4e6) fail('Item photo upload failed or file is larger than 4MB');
    $ext = $types[(new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name'])] ?? fail('Item photos must be JPG, PNG or WEBP');
    $name = bin2hex(random_bytes(10)).'.'.$ext;
    if(!move_uploaded_file($f['tmp_name'], UPLOADS.$name)) fail('Could not save upload', 500);
    $s['img'] = $name;
  }
  unset($s);
  foreach(array_diff($had, array_column($d['services'] ?? [], 'img')) as $gone) delFile($gone); // photos no longer used
}

// review photos sent as photos[] (max 4): all validated first, then saved; returns the new file names
function saveReviewPhotos(){
  $f = $_FILES['photos'] ?? null;
  if(!$f || !is_array($f['name'])) return [];
  $types = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
  $ok = [];
  foreach($f['name'] as $i => $_){
    if($f['error'][$i] === UPLOAD_ERR_NO_FILE) continue;
    if(count($ok) >= 4) fail('You can add up to 4 photos');
    if($f['error'][$i] !== UPLOAD_ERR_OK || $f['size'][$i] > 4e6) fail('Photo upload failed or file is larger than 4MB');
    $ext = $types[(new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name'][$i])] ?? null;
    if(!$ext) fail('Photos must be JPG, PNG or WEBP images');
    $ok[] = [$f['tmp_name'][$i], $ext];
  }
  $names = [];
  foreach($ok as [$tmp, $ext]){
    $n = bin2hex(random_bytes(10)).'.'.$ext;
    if(!move_uploaded_file($tmp, UPLOADS.$n)) fail('Could not save photo', 500);
    $names[] = $n;
  }
  return $names;
}
function reviewOut($r){
  return ['id' => (int)$r['id'], 'name' => $r['name'], 'business' => $r['business'], 'rating' => (int)$r['rating'], 'title' => $r['title'] ?? '',
    'text' => $r['text'], 'photo' => $r['photo'], 'photos' => json_decode($r['photos'] ?? '[]', true) ?: [], 'helpful' => (int)$r['helpful'],
    'created' => $r['created']];
}

const ENQ_TYPES = ['booking', 'message', 'callback', 'order'];
const ENQ_STATUSES = ['new', 'confirmed', 'done', 'cancelled']; // received -> confirmed -> completed / delivered, or cancelled
function enqOut($r){
  return ['id' => (int)$r['id'], 'type' => $r['type'], 'name' => $r['name'], 'phone' => $r['phone'], 'email' => $r['email'],
    'details' => json_decode($r['details'] ?? '{}', true) ?: [], 'status' => $r['status'], 'created' => $r['created'], 'slug' => $r['slug'] ?? ''];
}

// adds a line to the admin's activity log (never breaks the request it belongs to)
function logAct($type, $text, $cardId = null, $ref = null){
  try { db()->prepare('INSERT INTO activity(type,text,card_id,ref) VALUES(?,?,?,?)')->execute([$type, mb_substr($text, 0, 500), $cardId, $ref]); } catch(Exception $x) {}
}
// private key for signed links in emails (made once)
function appSecret(){
  if(!($s = setting('secret'))){ $s = bin2hex(random_bytes(32)); db()->prepare("REPLACE INTO settings VALUES('secret', ?)")->execute([$s]); }
  return $s;
}
// link in the owner's email that sets the status of a customer's request (the customer sees it on the card)
function enqLink($id, $status){ return origin().basePath().'api/?r=enqAct&id='.$id.'&s='.$status.'&k='.hash_hmac('sha256', "enq$id", appSecret()); }

// what was sent in a card form, as rows for an email
function enqRows($det, $type){
  return ['Service / product' => $det['service'] ?? '', 'Date' => !empty($det['date']) ? date('D, j M Y', strtotime($det['date'])) : '', 'Time' => $det['time'] ?? '',
    'Order' => $det['items'] ?? '', $type === 'order' ? 'Deliver to' : 'Message' => $det['message'] ?? ''];
}
const ENQ_MAIL = ['booking' => ['New booking request', '📅'], 'message' => ['New message', '💬'], 'callback' => ['Call back request', '📞'], 'order' => ['New order', '🛒']];

// emails a new form request to the card owner (the email on their card), with buttons to reply and to set the status
// who gets a card's bookings / messages: the business email on the card. The owner's login email gets them only when the
// card has no email (a login keeps its own mails - password etc. - and one login can own many businesses with their own emails).
// A card with no Admin login also sends them to our team (Super Admin) - so a form is never lost
function enquiryRecipients($c, $d){
  $to = [];
  if(filter_var($d['email'] ?? '', FILTER_VALIDATE_EMAIL)) $to[] = $d['email'];
  if(!empty($c['owner'])){ if($to) return array_map('strtolower', $to);
    $q = db()->prepare('SELECT email FROM admins WHERE id=? AND active=1'); $q->execute([(int)$c['owner']]);
    if(($e = $q->fetchColumn()) && filter_var($e, FILTER_VALIDATE_EMAIL)) $to[] = $e;
  } elseif(filter_var(teamEmail(), FILTER_VALIDATE_EMAIL)) $to[] = teamEmail();
  return array_values(array_unique(array_map('strtolower', $to)));
}

function notifyOwner($c, $id, $type, $name, $phone, $email, $det){
  $d = json_decode($c['data'], true) ?: [];
  $to = enquiryRecipients($c, $d);
  if(!$to) return;
  [$label, $icon] = ENQ_MAIL[$type] ?? ['New enquiry', '📩'];
  $wa = preg_replace('/\D/', '', $phone); if(strlen($wa) === 10) $wa = '91'.$wa;
  $first = trim(explode(' ', preg_replace('/^(dr|adv|mr|mrs|ms)\.?\s+/i', '', $d['name'] ?? ''))[0] ?? '');
  $btn = fn($t, $s, $col) => '<a href="'.enqLink($id, $s).'" style="display:inline-block;margin:8px 6px 0 0;padding:8px 14px;border-radius:8px;background:'.$col.';color:#fff;text-decoration:none;font-weight:bold;font-size:13px">'.$t.'</a>';
  $html = mailLayout(['color' => ($d['primary'] ?? '') ?: '#a57d18', 'sub' => ($d['business'] ?? '') ?: ($d['name'] ?? ''), 'title' => "$icon $label",
    'hello' => 'Hello'.($first ? " $first" : '').',', 'intro' => "$name sent you a ".strtolower($label)." from your digital visiting card. Here are the details:",
    'rows' => ['Name' => $name, 'Mobile' => $phone, 'Email' => $email] + enqRows($det, $type),
    'buttons' => [['Call '.explode(' ', $name)[0], 'tel:'.$phone, ''], ['Reply on WhatsApp', "https://wa.me/$wa", '#25d366']],
    'note' => '<b>Update the status</b> - your customer sees it on your card:<br>'.$btn('Confirmed', 'confirmed', '#16a34a').$btn('Done', 'done', '#475569').$btn('Cancelled', 'cancelled', '#b91c1c'),
    'foot' => 'Sent from your '.SITE_NAME.' digital visiting card']);
  foreach($to as $t) sendMail($t, "$icon $label from $name", $html, filter_var($email, FILTER_VALIDATE_EMAIL) ? $email : '');
}

// emails the customer a copy of what they sent (when they gave an email address)
function notifyCustomer($c, $type, $name, $email, $det){
  if(!filter_var($email, FILTER_VALIDATE_EMAIL)) return;
  $d = json_decode($c['data'], true) ?: [];
  $biz = ($d['business'] ?? '') ?: ($d['name'] ?? '');
  $what = ['booking' => 'booking request', 'message' => 'message', 'callback' => 'call back request', 'order' => 'order'][$type] ?? 'request';
  $html = mailLayout(['color' => ($d['primary'] ?? '') ?: '#a57d18', 'sub' => $biz, 'title' => 'Thank you, '.explode(' ', $name)[0].'! ✅',
    'intro' => "$biz has received your $what and will contact you soon.", 'rows' => enqRows($det, $type),
    'buttons' => [['See the status on the card', cardUrl($c['slug']), '']],
    'foot' => "Sent from the digital visiting card of $biz"]);
  sendMail($email, "Your $what to $biz ✅", $html);
}

// a link name no other card uses or used before: "aggarwal-sweets", then "aggarwal-sweets-jaipur" (city), then "-2", "-3"...
function uniqueSlug($base, $exceptId = 0, $city = ''){
  $base = substr(slugify($base) ?: 'card', 0, 60);
  $taken = function($s) use ($exceptId){
    $q = db()->prepare('SELECT 1 FROM cards WHERE slug=? AND id<>? UNION SELECT 1 FROM slug_history WHERE slug=? AND (card_id<>? OR card_id=0)');
    $q->execute([$s, $exceptId, $s, $exceptId]);
    return (bool)$q->fetch();
  };
  if(!$taken($base)) return $base;
  if(($c = slugify($city)) && !str_ends_with($base, "-$c") && !$taken("$base-$c")) return "$base-$c";
  for($i = 2; ; $i++) if(!$taken("$base-$i")) return "$base-$i";
}
// remembers a card's previous link so printed cards with it still open this card
function keepOldSlug($old, $new, $cardId){
  db()->prepare('DELETE FROM slug_history WHERE slug=? AND card_id=?')->execute([$new, $cardId]); // back to an old link: it is the current one again
  if($old && $old !== $new) db()->prepare('REPLACE INTO slug_history(slug, card_id) VALUES(?, ?)')->execute([$old, $cardId]);
}

function cardOut($row){
  return array_merge(json_decode($row['data'], true) ?: [], ['id' => (int)$row['id'], 'slug' => $row['slug'], 'status' => $row['status'],
    'views' => (int)$row['views'], 'url' => cardUrl($row['slug']), 'created' => $row['created'], 'owner' => (int)($row['owner'] ?? 0)]);
}
function postedData(){ return cleanData(json_decode($_POST['data'] ?? '', true) ?: []); }

// how much a Contact message looks like sales spam (SEO / marketing / link offers, crypto...): 3 or more = spam
function spamScore($name, $email, $message){
  $t = mb_strtolower("$name $email $message"); $score = 0;
  foreach(['backlink', 'guest post', 'link building', 'domain authority', 'first page of google', 'top of google', 'rank your website', 'ranking on google',
    'google ranking', 'seo services', 'seo expert', 'seo package', 'local seo', 'ai search optimization', 'organic traffic', 'organic inquiries', 'organic leads',
    'increase your traffic', 'white label', 'lead generation', 'crypto', 'bitcoin', 'forex', 'casino', 'betting', 'loan offer', 'viagra', 'cialis', 'work report',
    'closing the loop', 'reply "stop"', 'reply stop', 'unsubscribe', 'opt out', 'website redesign', 'redesign your website', 'mobile app development',
    'virtual assistant', 'social media marketing', 'digital marketing agency', 'ppc campaign'] as $w) if(str_contains($t, $w)) $score += 2;
  foreach(['pricing, information', 'share you pricing', 'our agency', 'our team of experts', 'boost your', 'marketing', 'portfolio', 'can i send you',
    'following up', 'one last time', 'affordable price'] as $w) if(str_contains($t, $w)) $score += 1;
  if(preg_match('/\bseo\b/', $t)) $score += 1;
  if(preg_match('/\b(aeo|geo)\b.{0,40}\b(aeo|geo|seo)\b/', $t)) $score += 2;
  if(preg_match('~^\s*(hi|hello|dear|hey)\s+(https?://|www\.)~i', $message)) $score += 3; // "Hi http://site.com," - written to a web address, not a person
  if(($links = preg_match_all('~https?://|www\.~i', $message)) >= 2) $score += $links;
  if(preg_match('/[\x{0400}-\x{04FF}\x{4E00}-\x{9FFF}]/u', $message)) $score += 3; // Cyrillic / Chinese text
  // "include / submit your site in Google's search index" offers, link-only addresses, and emails copying our name on another domain
  if(preg_match('/search index|search results|search engines?\b|submit (your|[a-z0-9.-]+\.[a-z]{2,}) (site |website )?(here|to)|indexing|domainindex/', $t)) $score += 3;
  if(preg_match('/\b[a-z0-9-]+\.(live|xyz|top|click|online|site|icu|buzz|shop|store|info)\b/', mb_strtolower($message))) $score += 1;
  if(preg_match('/@[^@\s]*(primebzr|tiptop)[^@\s]*$/', mb_strtolower(trim($email))) && !preg_match('/@primebzr\.com$/', mb_strtolower(trim($email)))) $score += 3;
  return $score;
}

// ---------- "Create My Card" -> payment -> emails ----------
// the request a payment / email link belongs to (its private token, made on the first save of the form)
function requestByToken($t){
  if(!preg_match('/^[a-f0-9]{32}$/', (string)$t)) return null;
  $q = db()->prepare('SELECT * FROM cards WHERE invite=?'); $q->execute([$t]);
  return $q->fetch() ?: null;
}
function firstName($n){ return trim(explode(' ', trim((string)$n))[0] ?? ''); }
function rs($n){ return 'Rs '.number_format((int)$n); }
function payLink($t = ''){ return origin().basePath().'payment'.($t ? '?t='.$t : ''); }
function finishLink($t){ return origin().basePath().'create-my-card?t='.$t; }
function waOf($phone){ $wa = preg_replace('/\D/', '', (string)$phone); return strlen($wa) === 10 ? '91'.$wa : $wa; }
function siteWa($text){ return 'https://wa.me/'.waOf(SITE_WHATSAPP).'?text='.rawurlencode($text); }
// email to the customer of a payment (the email they typed, or the one on their request)
function payMailCustomer($p, $title, $intro, $buttons = []){
  if(!filter_var($p['email'] ?? '', FILTER_VALIDATE_EMAIL)) return;
  sendMail($p['email'], $title.' - '.SITE_NAME, mailLayout(['sub' => SITE_NAME, 'title' => $title, 'hello' => 'Hello'.(firstName($p['name'] ?? '') ? ' '.firstName($p['name']) : '').',',
    'intro' => $intro, 'rows' => ['Amount' => rs($p['amount']), 'Paid by' => ['razorpay' => 'Online', 'upi' => 'UPI', 'bank' => 'Bank transfer', 'cash' => 'Cash'][$p['method']] ?? $p['method'],
      'Reference' => $p['utr'] ?: $p['payment_id'], 'Business' => $p['business']],
    'buttons' => $buttons ?: [['Message us on WhatsApp', siteWa('Hi '.SITE_NAME.', about my payment of '.rs($p['amount'])), '#25d366']]]));
}
function payMailTeam($p, $title, $intro){
  sendMail(teamEmail(), $title.' - '.rs($p['amount']), mailLayout(['sub' => SITE_NAME.' Admin', 'title' => $title, 'intro' => $intro,
    'rows' => ['Amount' => rs($p['amount']), 'Method' => $p['method'], 'Reference' => $p['utr'] ?: $p['payment_id'], 'Name' => $p['name'], 'Business' => $p['business'],
      'Mobile' => $p['phone'], 'Email' => $p['email']],
    'buttons' => [['Open payments', origin().basePath().'admin/payments', '']]]), $p['email'] ?? '');
}
// fills a payment row with who it is from (their "Create My Card" request), so admin and the emails know the customer
function payWho($t, $email){
  $c = requestByToken($t); $d = $c ? (json_decode($c['data'], true) ?: []) : [];
  return ['card_id' => $c ? (int)$c['id'] : null, 'name' => mb_substr($d['name'] ?? '', 0, 80), 'phone' => mb_substr($d['phone'] ?? '', 0, 30),
    'business' => mb_substr($d['business'] ?? '', 0, 120), 'email' => $email];
}

// Reminder emails - no cron needed: any visit to the API runs this at most once an hour (after the answer is sent).
//  1. "Create My Card" left half-filled for 24 hours -> one email with a link to finish it
//  2. form sent but nothing paid after 24 hours -> one "payment pending" email with the payment link
// Only requests from the last 14 days, and only when the customer gave an email address.
function runReminders($force = false){
  $stamp = __DIR__.'/../private/remind-at';
  if(!$force && is_file($stamp) && filemtime($stamp) > time() - 3600) return;
  @mkdir(dirname($stamp), 0755, true); @touch($stamp);
  $rows = db()->query("SELECT id, invite, data, remind FROM cards WHERE status='request' AND invite IS NOT NULL AND remind<3
    AND updated < NOW() - INTERVAL 24 HOUR AND updated > NOW() - INTERVAL 14 DAY ORDER BY id LIMIT 30")->fetchAll();
  $sent = 0;
  foreach($rows as $c){
    if($sent >= 10) break;
    $d = json_decode($c['data'], true) ?: [];
    $email = $d['email'] ?? ''; $r = (int)$c['remind'];
    $hello = 'Hello'.(firstName($d['name'] ?? '') ? ' '.firstName($d['name']) : '').',';
    if(($d['askStep'] ?? '') !== 'done'){
      if($r & 1) continue;
      $r |= 1;
      if(filter_var($email, FILTER_VALIDATE_EMAIL) && sendMail($email, 'Your digital card is waiting - finish your details', mailLayout(['sub' => SITE_NAME,
        'title' => 'Your card is almost ready', 'hello' => $hello,
        'intro' => 'You started making your digital visiting card'.(!empty($d['business']) ? ' for '.$d['business'] : '').' but did not finish the form. Your details are saved - tap below to finish it in about a minute.',
        'buttons' => [['Finish my card', finishLink($c['invite']), ''], ['Need help? WhatsApp us', siteWa('Hi '.SITE_NAME.', I need help with my card form.'), '#25d366']]]))) $sent++;
    } else {
      if($r & 2) continue;
      $r |= 2;
      $q = db()->prepare("SELECT 1 FROM payments WHERE card_id=? AND status IN ('paid','claimed','verified') LIMIT 1"); $q->execute([$c['id']]);
      $price = payPrice()['price'];
      if(!$q->fetch() && filter_var($email, FILTER_VALIDATE_EMAIL) && sendMail($email, 'Payment pending for your digital card', mailLayout(['sub' => SITE_NAME,
        'title' => 'Payment pending', 'hello' => $hello,
        'intro' => 'We got your details'.(!empty($d['business']) ? ' for '.$d['business'] : '').'. Pay '.rs($price).' so we can make your digital visiting card ready. If you have already paid, please ignore this email.',
        'buttons' => [['Pay '.rs($price).' now', payLink($c['invite']), ''], ['WhatsApp us', siteWa('Hi '.SITE_NAME.', about the payment for my card.'), '#25d366']]]))) $sent++;
    }
    db()->prepare('UPDATE cards SET remind=?, updated=updated WHERE id=?')->execute([$r, $c['id']]);
  }
}
register_shutdown_function(function(){
  if(PHP_SAPI === 'cli' || !empty($GLOBALS['noReminders'])) return;
  if(function_exists('fastcgi_finish_request')) fastcgi_finish_request(); // the visitor already has the answer
  try { runReminders(); } catch(Throwable $x) {}
});

// enqAct is a signed link from an email (its own key, no browser session)
if($_SERVER['REQUEST_METHOD'] === 'POST' && ($_GET['r'] ?? '') !== 'enqAct' && !hash_equals(csrf(), $_SERVER['HTTP_X_CSRF'] ?? '')) fail('Session expired, please reload the page', 419);
$in = json_decode(file_get_contents('php://input'), true) ?: [];

try {
// dashboard charts: the last 14 days, one number per day (views, enquiries, new cards, reviews) + enquiry types (30 days)
// a payment as the Cards list shows it
function payBrief($p){
  return ['id' => (int)$p['id'], 'status' => $p['status'], 'method' => $p['method'], 'amount' => (int)$p['amount'],
    'ref' => $p['method'] === 'razorpay' ? (string)$p['payment_id'] : (string)$p['utr'], 'created' => $p['created'], 'email' => (string)$p['email']];
}

// the invoice of a received payment as a full HTML page ($mail: for an email - no Print button)
// $mail: the copy sent by email (no buttons). $send: [csrf, default address, fixed?] adds an "Email invoice" button on the page
function invoiceHtml($p, $c, $mail = false, $send = null){
  $d = $c ? (json_decode($c['data'], true) ?: []) : [];
  $I = invCfg();
  $e = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES);
  $amt = (float)$p['amount']; $tax = $I['gstin'] !== '' && $I['gstPct'] > 0;
  $base = $tax ? round($amt * 100 / (100 + $I['gstPct']), 2) : $amt; $gst = round($amt - $base, 2);
  $m = fn($v) => '₹'.number_format($v, 2);
  $how = ['upi' => 'UPI', 'bank' => 'Bank transfer', 'cash' => 'Cash', 'razorpay' => 'Online (Razorpay)'][$p['method']] ?? $p['method'];
  $ref = $p['method'] === 'razorpay' ? $p['payment_id'] : $p['utr'];
  $billName = $p['name'] ?: ($d['name'] ?? ''); $billBiz = $p['business'] ?: ($d['business'] ?? '');
  $item = 'NFC + QR Digital Visiting Card'.($c ? ' - '.($d['business'] ?: $d['name'] ?? '') : '');
  $from = array_filter([$I['address'] !== '' ? nl2br($e($I['address'])) : '', $I['phone'] !== '' ? 'Phone: '.$e($I['phone']) : '', $I['email'] !== '' ? $e($I['email']) : '', $tax ? 'GSTIN: '.$e($I['gstin']) : '']);
  $to = array_filter([$billBiz && $billBiz !== $billName ? $e($billBiz) : '', $e($p['phone']), $e($p['email'])]);
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Invoice '.$e(invNo($p)).'</title><style>'
    .'body{margin:0;background:#f5efe2;font:15px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#1f1a10}'
    .'.pg{max-width:780px;margin:24px auto;background:#fff;border-radius:14px;padding:36px 40px;box-shadow:0 10px 30px rgba(60,40,10,.08)}'
    .'.top{display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap;border-bottom:2px solid #a57d18;padding-bottom:18px}'
    .'h1{margin:0;font-size:26px;color:#a57d18;letter-spacing:.5px}.mut{color:#6b6150;font-size:13.5px}.r{text-align:right}'
    .'.two{display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap;margin:22px 0}'
    .'table{width:100%;border-collapse:collapse;margin-top:8px}th,td{padding:10px 8px;border-bottom:1px solid #eee3cc;text-align:left}th{background:#faf5ea;font-size:13px;color:#6b6150}'
    .'.tot td{border:0;padding:6px 8px}.grand td{font-size:17px;font-weight:700;border-top:2px solid #1f1a10}'
    .'.paid{display:inline-block;margin-top:6px;padding:3px 12px;border-radius:99px;background:#e6f4ea;color:#1e7a3c;font-weight:700;font-size:13px}'
    .'.foot{margin-top:28px;font-size:13px;color:#6b6150;border-top:1px solid #eee3cc;padding-top:14px}'
    .'.bar{max-width:780px;margin:16px auto 0;display:flex;gap:10px;justify-content:flex-end;padding:0 12px}.bar button{font:inherit;font-weight:600;padding:9px 18px;border-radius:10px;border:0;background:#a57d18;color:#fff;cursor:pointer}'
    .'.bar .alt{background:#fff;color:#a57d18;box-shadow:inset 0 0 0 1.5px #a57d18}'
    .'.mail{max-width:780px;margin:10px auto 0;padding:0 12px;box-sizing:border-box}.mail form{display:flex;flex-wrap:wrap;gap:8px;align-items:center;background:#fff;border-radius:12px;padding:12px 14px;box-shadow:0 6px 18px rgba(60,40,10,.08)}'
    .'.mail label{width:100%;font-size:13px;color:#6b6150}.mail input{flex:1;min-width:0;font:inherit;padding:9px 12px;border:1px solid #e0d3b4;border-radius:10px}.mail input[readonly]{background:#faf5ea}'
    .'.mail button{font:inherit;font-weight:600;padding:9px 18px;border-radius:10px;border:0;background:#a57d18;color:#fff;cursor:pointer}.mail button:disabled{opacity:.6}'
    .'.mail .msg{width:100%;font-size:13.5px;margin:0}.mail .ok{color:#1e7a3c}.mail .err{color:#b3261e}'
    .'@media (max-width:600px){.pg{margin:12px;padding:22px 18px}.r{text-align:left}table .r{text-align:right}.bar{justify-content:stretch}.bar button{flex:1;padding:10px 8px}}'
    .'@media print{body{background:#fff}.pg{box-shadow:none;margin:0;max-width:none;padding:0}.bar,.mail{display:none}}'
    .'</style></head><body>'.($mail ? '' : '<div class="bar"><button onclick="print()">Print / Save as PDF</button>'.($send ? '<button class="alt" id="em" type="button">Email invoice</button>' : '').'</div>'.($send ? invoiceMailBox($p, $send) : '')).'<div class="pg">'
    .'<div class="top"><div><h1>'.($tax ? 'TAX INVOICE' : 'INVOICE').'</h1><div class="mut">Invoice No: <b>'.$e(invNo($p)).'</b><br>Date: '.$e(date('d M Y', strtotime($p['created']))).'</div><span class="paid">PAID</span></div>'
    .'<div class="r"><b style="font-size:17px">'.$e($I['name']).'</b><br><span class="mut">'.implode('<br>', $from).'</span></div></div>'
    .'<div class="two"><div><span class="mut">Bill to</span><br><b>'.$e($billName ?: '-').'</b><br><span class="mut">'.implode('<br>', $to).'</span></div>'
    .'<div class="r"><span class="mut">Payment</span><br><b>'.$e($how).'</b>'.($ref ? '<br><span class="mut">Ref: '.$e($ref).'</span>' : '').'</div></div>'
    .'<table><tr><th>#</th><th>Description</th><th class="r">Amount</th></tr><tr><td>1</td><td>'.$e($item).'<br><span class="mut">Digital card with own link, QR code and NFC card</span></td><td class="r">'.$m($tax ? $base : $amt).'</td></tr></table>'
    .'<table class="tot">'.($tax ? '<tr><td class="r mut">Taxable value</td><td class="r" style="width:150px">'.$m($base).'</td></tr><tr><td class="r mut">GST '.$e(rtrim(rtrim(number_format($I['gstPct'], 2), '0'), '.')).'%</td><td class="r">'.$m($gst).'</td></tr>' : '')
    .'<tr class="grand"><td class="r">Total paid</td><td class="r" style="width:150px">'.$m($amt).'</td></tr></table>'
    .'<div class="foot">'.($I['note'] !== '' ? nl2br($e($I['note'])).'<br>' : '').'Thank you for choosing '.$e($I['name']).'. This is a computer-generated invoice.</div>'
    .'</div></body></html>';
}
// the "Email invoice" box on the invoice page (same rules as the Invoices page: a customer only to their own login email)
function invoiceMailBox($p, $send){
  [$csrf, $to, $fixed] = $send;
  $e = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES);
  $j = fn($v) => json_encode($v, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT);
  return '<div class="mail" id="mb" hidden><form id="mf"><label for="mt">'.($fixed ? 'The invoice will be sent to your login email' : 'Send this invoice to').'</label>'
    .'<input type="email" id="mt" required maxlength="190" value="'.$e($to).'"'.($fixed ? ' readonly' : '').' placeholder="name@example.com">'
    .'<button id="ms">Send</button><p class="msg" id="mm" role="status"></p></form></div>'
    .'<script>(function(){var b=document.getElementById("mb"),f=document.getElementById("mf"),t=document.getElementById("mt"),s=document.getElementById("ms"),m=document.getElementById("mm");'
    .'document.getElementById("em").onclick=function(){b.hidden=!b.hidden;if(!b.hidden)t.focus()};'
    .'f.onsubmit=function(ev){ev.preventDefault();s.disabled=true;m.className="msg";m.textContent="Sending...";'
    .'fetch("?r=invMail",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json","X-CSRF":'.$j($csrf).'},body:JSON.stringify({id:'.(int)$p['id'].',to:t.value})})'
    .'.then(function(r){return r.json().catch(function(){return{}}).then(function(d){if(!r.ok)throw new Error(d.error||"Could not send the email. Please try again.");m.className="msg ok";m.textContent="Invoice sent to "+d.to})})'
    .'.catch(function(x){m.className="msg err";m.textContent=x.message}).then(function(){s.disabled=false})}})()</script>';
}
// a received payment + its card, if this login may see it (Super Admin: any; a customer: only for their own card)
function invoiceFor($id){
  $q = db()->prepare("SELECT * FROM payments WHERE id=? AND status IN ('verified','paid')"); $q->execute([(int)$id]);
  $p = $q->fetch(); $c = null;
  if($p && $p['card_id']){ $g = db()->prepare('SELECT * FROM cards WHERE id=?'); $g->execute([(int)$p['card_id']]); $c = $g->fetch() ?: null; }
  if(!$p || (!isSuper() && (!$c || (int)$c['owner'] !== (int)$_SESSION['admin']))) return [null, null];
  return [$p, $c];
}
function dashChart($O, $sup){
  $days = []; for($i = 13; $i >= 0; $i--) $days[] = date('Y-m-d', strtotime("-$i day"));
  $series = function($sql) use ($days){ $m = db()->query($sql)->fetchAll(PDO::FETCH_KEY_PAIR); return array_map(fn($d) => (int)($m[$d] ?? 0), $days); };
  $since = "'".$days[0]."'";
  $rv = $sup ? 'testimonials t WHERE 1=1' : "testimonials t JOIN cards c ON c.id=t.card_id WHERE $O";
  return ['days' => $days,
    'views' => $series("SELECT v.day, SUM(v.n) FROM views_daily v JOIN cards c ON c.id=v.card_id WHERE $O AND v.day >= $since GROUP BY v.day"),
    'enquiries' => $series("SELECT DATE(e.created) d, COUNT(*) FROM enquiries e JOIN cards c ON c.id=e.card_id WHERE $O AND e.created >= $since GROUP BY d"),
    'cards' => $series("SELECT DATE(c.created) d, COUNT(*) FROM cards c WHERE $O AND c.created >= $since GROUP BY d"),
    'reviews' => $series("SELECT DATE(t.created) d, COUNT(*) FROM $rv AND t.created >= $since GROUP BY d"),
    'viewsFrom' => (string)(db()->query('SELECT MIN(day) FROM views_daily')->fetchColumn() ?: ''),
    'enqTypes' => array_map('intval', db()->query("SELECT e.type, COUNT(*) FROM enquiries e JOIN cards c ON c.id=e.card_id WHERE $O AND e.created > NOW() - INTERVAL 30 DAY GROUP BY e.type")->fetchAll(PDO::FETCH_KEY_PAIR)),
  ];
}

switch($_GET['r'] ?? ''){

// ---------- public ----------
case 'config':
  out(['siteName' => SITE_NAME, 'csrf' => csrf(), 'admin' => !empty($_SESSION['admin']) && !empty($_SESSION['role']), 'baseDomain' => BASE_DOMAIN,
    'role' => $_SESSION['role'] ?? '', 'me' => ['name' => $_SESSION['name'] ?? '', 'email' => $_SESSION['email'] ?? '']]);

// ---------- admin login ----------
case 'login':
  throttle('login', 10);
  $email = strtolower(trim((string)($in['login'] ?? ''))); $pw = (string)($in['password'] ?? '');
  $q = db()->prepare('SELECT * FROM admins WHERE email=? AND active=1'); $q->execute([$email]);
  $u = $q->fetch(); $ok = false;
  if($u && $pw !== '') $ok = $u['pass_hash'] !== '' && password_verify($pw, $u['pass_hash']);
  if(!$ok){ logAct('login', 'Failed login for '.mb_substr($email, 0, 80).' from '.($_SERVER['REMOTE_ADDR'] ?? 'unknown')); fail('Wrong email or password', 401); }
  session_regenerate_id(true);
  $_SESSION['admin'] = (int)$u['id']; $_SESSION['role'] = $u['role']; $_SESSION['name'] = $u['name']; $_SESSION['email'] = $u['email'];
  db()->prepare('UPDATE admins SET last_login=NOW() WHERE id=?')->execute([$u['id']]);
  $_SESSION['rem'] = remIssue((int)$u['id']);
  logAct('login', ($u['role'] === 'superadmin' ? 'Super Admin ' : 'Admin ').$u['email'].' logged in from '.($_SERVER['REMOTE_ADDR'] ?? 'unknown'));
  out(['ok' => 1, 'role' => $u['role']]);

// a customer makes their own account (role Admin = sees only their own cards); they are logged in at once
case 'signup':
  throttle('signup', 5);
  $name = mb_substr(trim((string)($in['name'] ?? '')), 0, 80);
  $email = strtolower(trim((string)($in['email'] ?? '')));
  $pw = (string)($in['password'] ?? '');
  if($name === '') fail('Please enter your name.');
  if(!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 120) fail('Please enter a valid email.');
  if(strlen($pw) < 8) fail('Password must be at least 8 characters.');
  $q = db()->prepare('SELECT 1 FROM admins WHERE email=?'); $q->execute([$email]);
  if($q->fetchColumn()) fail('This email already has an account. Please login.', 409);
  db()->prepare("INSERT INTO admins(email, name, role, active, pass_hash) VALUES(?,?,'admin',1,?)")->execute([$email, $name, password_hash($pw, PASSWORD_DEFAULT)]);
  $id = (int)db()->lastInsertId();
  session_regenerate_id(true);
  $_SESSION['admin'] = $id; $_SESSION['role'] = 'admin'; $_SESSION['name'] = $name; $_SESSION['email'] = $email;
  db()->prepare('UPDATE admins SET last_login=NOW() WHERE id=?')->execute([$id]);
  $_SESSION['rem'] = remIssue($id);
  logAct('login', 'New account: '.$email.' from '.($_SERVER['REMOTE_ADDR'] ?? 'unknown'));
  sendMail(teamEmail(), '👤 New account - '.$name, mailLayout(['sub' => SITE_NAME.' Admin', 'title' => '👤 New customer account',
    'intro' => $name.' made an account on the website. Their cards will show under their name in Admin -> Team.',
    'rows' => ['Name' => $name, 'Email' => $email], 'buttons' => [['Open Team', origin().basePath().'admin/team', '']]]), $email);
  out(['ok' => 1, 'role' => 'admin']);

// Contact page form: name, email, phone, message -> our inbox (Reply goes straight to the visitor)
case 'contact':
  throttle('contact', 5);
  $f = []; foreach(['name' => 80, 'email' => 120, 'phone' => 30, 'message' => 2000] as $k => $max) $f[$k] = mb_substr(trim((string)($in[$k] ?? '')), 0, $max);
  if($f['name'] === '') fail('Please enter your name.');
  if(!filter_var($f['email'], FILTER_VALIDATE_EMAIL)) fail('Please enter a valid email.');
  if(strlen(preg_replace('/\D/', '', $f['phone'])) < 10) fail('Please enter a valid phone number.');
  if(mb_strlen($f['message']) < 2) fail('Please write your message.');
  // bots fill the hidden "website" box or send within 3 seconds; sales spam (SEO / marketing offers) is caught by its words.
  // Both get the same "sent" answer (so they do not try another way), but no email - spam is kept in the Activity log only.
  if(trim((string)($in['website'] ?? '')) !== '' || (isset($in['secs']) && (int)$in['secs'] < 3)) out(['ok' => 1]);
  if(spamScore($f['name'], $f['email'], $f['message']) >= 3){
    logAct('contact', 'Spam blocked (not mailed): '.$f['name'].' ('.$f['email'].') - '.mb_substr(preg_replace('/\s+/', ' ', $f['message']), 0, 300));
    out(['ok' => 1]);
  }
  $wa = preg_replace('/\D/', '', $f['phone']); if(strlen($wa) === 10) $wa = '91'.$wa;
  logAct('contact', 'Contact form: '.$f['name'].' ('.$f['email'].')');
  $ok = sendMail(teamEmail(), '✉️ Contact form - '.$f['name'], mailLayout(['sub' => SITE_NAME.' website', 'title' => '✉️ New message from the Contact page',
    'intro' => 'Press Reply to answer '.explode(' ', $f['name'])[0].' by email.',
    'rows' => ['Name' => $f['name'], 'Email' => $f['email'], 'Phone' => $f['phone'], 'Message' => $f['message']],
    'buttons' => [['WhatsApp '.explode(' ', $f['name'])[0], "https://wa.me/$wa", '#25d366'], ['Call', 'tel:+'.$wa, '']]]), $f['email']);
  if(!$ok) fail('Could not send right now. Please message us on WhatsApp.', 503);
  out(['ok' => 1]);

// ---------- owner fills in their card from the private link ----------
case 'request': // "Create My Card": the owner's details become a card request - admin picks the business type, checks it and approves
  // saved at every step (even with only the name), so admin sees half-filled forms too. The first save creates the card
  // and returns a private token `t`; later saves update that card while it is still a request. `final` = the last step.
  $d = postedData();
  // a logged-in customer: the card goes into their account (owner = their login, below) whatever business email they type,
  // so one login can have many businesses; with no email typed, their login email is used
  $me = (!empty($_SESSION['admin']) && ($_SESSION['role'] ?? '') === 'admin') ? strtolower((string)($_SESSION['email'] ?? '')) : '';
  if($me !== '' && !filter_var($d['email'], FILTER_VALIDATE_EMAIL)) $d['email'] = $me;
  // whose account the card is for: the login when logged in, else the account email they typed (or their business email)
  $acct = strtolower(trim(mb_substr((string)($_POST['accountEmail'] ?? ''), 0, 190)));
  if($me !== '') $acct = $me;
  elseif(!filter_var($acct, FILTER_VALIDATE_EMAIL)) $acct = filter_var($d['email'], FILTER_VALIDATE_EMAIL) ? strtolower($d['email']) : '';
  $final = !empty($_POST['final']);
  if($d['name'] === '') fail('Please fill your name');
  if($final){
    foreach(['business' => 'your business name', 'askType' => 'the type of business', 'phone' => 'your mobile number', 'address' => 'your city / address'] as $k => $l)
      if($d[$k] === '') fail("Please fill $l");
    if(strlen(preg_replace('/\D/', '', $d['phone'])) < 10) fail('Please enter a valid mobile number');
  }
  $t = (string)($_POST['t'] ?? '');
  $row = null;
  if($t !== ''){
    $q = db()->prepare('SELECT * FROM cards WHERE invite=?'); $q->execute([$t]);
    $row = $q->fetch() ?: null;
    if($row && $row['status'] !== 'request') fail('We already have your details - our team will contact you soon.', 409);
  }
  $row ? throttle('requestSave', 300) : throttle('request', 5);
  $old = $row ? (json_decode($row['data'], true) ?: []) : [];
  foreach(array_keys($_FILES) as $k) if(!in_array($k, ['photo', 'logo', 'icon'])) unset($_FILES[$k]); // item photos and the printed card are added by admin
  foreach($d['services'] as &$sv){ $sv['img'] = ''; $sv['action'] = ''; } unset($sv);
  $d['askStep'] = $final ? 'done' : (string)max(1, min(4, (int)($_POST['step'] ?? 1))); // how far the owner got
  saveUploads($d, $old);
  $slug = uniqueSlug($d['business'] ?: $d['name'], $row['id'] ?? 0, cityOf($d['address']));
  $json = json_encode($d, JSON_UNESCAPED_UNICODE);
  // the account the card goes into: the login, or else an existing customer account with the account email typed
  // (so a card sent without logging in still shows in that account's "My cards")
  $owner = (!empty($_SESSION['admin']) && ($_SESSION['role'] ?? '') === 'admin') ? (int)$_SESSION['admin'] : 0;
  if(!$owner && $acct !== ''){ $q = db()->prepare("SELECT id FROM admins WHERE role='admin' AND LOWER(email)=? LIMIT 1"); $q->execute([$acct]); $owner = (int)$q->fetchColumn(); }
  if($row) db()->prepare('UPDATE cards SET slug=?, data=?, account_email=?, owner=IF(owner=0, ?, owner) WHERE id=?')->execute([$slug, $json, $acct, $owner, $row['id']]);
  else { $t = bin2hex(random_bytes(16));
    db()->prepare("INSERT INTO cards(slug,status,data,invite,owner,account_email) VALUES(?,'request',?,?,?,?)")->execute([$slug, $json, $t, $owner, $acct]);
    logAct('request', 'Started the "Create My Card" form', (int)db()->lastInsertId()); }
  if($final) logAct('request', 'Sent the "Create My Card" form', $row['id'] ?? (int)db()->query("SELECT id FROM cards WHERE invite=".db()->quote($t))->fetchColumn());
  if(!$final) out(['ok' => 1, 't' => $t]);
  $wa = waOf($d['phone']);
  sendMail(teamEmail(), '🆕 New card request - '.$d['business'], mailLayout(['sub' => SITE_NAME.' Admin', 'title' => '🆕 New card request',
    'intro' => $d['name'].' from '.$d['business'].' filled in "Create My Card". Pick the design, add photos and make the card live.',
    'rows' => ['Name' => $d['name'], 'Business' => $d['business'], 'Type' => $d['askType'], 'Mobile' => $d['phone'], 'Address' => $d['address'], 'Business email' => $d['email'], 'Account (login) email' => $acct, 'Note' => $d['askNote']],
    'buttons' => [['Open in admin', origin().basePath().'admin/cards?f=request', ''], ['WhatsApp '.explode(' ', $d['name'])[0], "https://wa.me/$wa", '#25d366']]]), $d['email']);
  // the customer: a copy of what they sent + the payment link (the website opens the Payment page next)
  if(filter_var($d['email'], FILTER_VALIDATE_EMAIL)){ $price = payPrice()['price'];
    sendMail($d['email'], 'We got your details ✅ - '.SITE_NAME, mailLayout(['sub' => SITE_NAME, 'title' => 'Thank you, '.firstName($d['name']).'! ✅',
      'intro' => 'We got your details for your digital visiting card. Pay '.rs($price).' and we will make your card ready and send you its link.',
      'rows' => ['Name' => $d['name'], 'Business' => $d['business'], 'Type' => $d['askType'], 'Mobile' => $d['phone'], 'City / area' => $d['address']],
      'buttons' => [['Pay '.rs($price).' now', payLink($t), ''], ['WhatsApp us', siteWa('Hi '.SITE_NAME.', I sent my card details.'), '#25d366']],
      'foot' => 'Already paid? Please ignore the button - we will write to you soon.'])); }
  out(['ok' => 1, 't' => $t]);

case 'requestGet': // the "Finish my card" link in the reminder email: the details saved so far (only while it is still a request)
  throttle('requestGet', 30);
  $c = requestByToken($_GET['t'] ?? '');
  if(!$c) fail('This link is not valid any more.', 404);
  if($c['status'] !== 'request') fail('We already have your details - our team will contact you soon.', 409);
  $d = json_decode($c['data'], true) ?: [];
  $keep = ['name','title','business','businessType','askType','phone','whatsapp','email','website','address','mapUrl','about','instagram','facebook','youtube','askNote','askStep'];
  $o = array_intersect_key($d, array_flip($keep));
  $o['items'] = implode("\n", array_map(function($sv){ return trim(($sv['title'] ?? '').(($sv['price'] ?? '') !== '' ? ' - '.$sv['price'] : '')); }, $d['services'] ?? []));
  out($o);

case 'inviteGet':
  $c = inviteCard($_GET['t'] ?? '');
  out(['card' => cardOut($c), 'live' => $c['status'] === 'approved']);

case 'inviteSave':
  $row = inviteCard($_POST['t'] ?? '');
  if($row['status'] === 'approved') fail('This card is already live. Please contact us to change it.', 409);
  $old = json_decode($row['data'], true) ?: [];
  $in2 = postedData();
  if($in2['name'] === '' || $in2['phone'] === '') fail('Please fill your name and mobile number');
  throttle('inviteSave', 20);
  $d = $old;
  foreach(OWNER_FIELDS as $k) if(array_key_exists($k, $in2)) $d[$k] = $in2[$k];
  // buttons and item photos are admin's: keep them (matched by item name), ignore item photos sent from the link
  $byTitle = array_column($old['services'] ?? [], null, 'title');
  foreach($d['services'] as $i => $sv){
    $d['services'][$i]['action'] = $byTitle[$sv['title']]['action'] ?? '';
    $d['services'][$i]['img'] = $byTitle[$sv['title']]['img'] ?? '';
  }
  foreach(array_keys($_FILES) as $k) if(str_starts_with($k, 'svcimg_')) unset($_FILES[$k]);
  saveUploads($d, $old);
  $slug = preg_match('/^card(-\d+)?$/', $row['slug']) ? uniqueSlug($d['business'] ?: $d['name'], $row['id'], cityOf($d['address'])) : $row['slug'];
  db()->prepare("UPDATE cards SET slug=?, status='pending', data=? WHERE id=?")->execute([$slug, json_encode($d, JSON_UNESCAPED_UNICODE), $row['id']]);
  logAct('owner', 'Owner sent their details from the owner link', $row['id']);
  out(['ok' => 1]);

// ---------- reviews: of the website (landing page) and of each customer card ----------
case 'testimonials': // one page of approved reviews (sorted/filtered in SQL) + rating summary; ?card=slug for a card's reviews
  $per = 5; $pg = max(1, (int)($_GET['p'] ?? 1));
  $order = ['recent' => 'id DESC', 'helpful' => 'helpful DESC, id DESC', 'high' => 'rating DESC, id DESC', 'low' => 'rating ASC, id DESC'][$_GET['sort'] ?? ''] ?? 'id DESC';
  $base = "status='approved' AND ".(!empty($_GET['card']) ? 'card_id='.(int)((approvedCard((string)$_GET['card']) ?: fail('Card not found', 404))['id']) : 'card_id IS NULL');
  $where = $base.(!empty($_GET['photos']) ? ' AND photo_count > 0' : '');
  $rows = db()->query("SELECT * FROM testimonials WHERE $where ORDER BY $order LIMIT ".($per + 1)." OFFSET ".(($pg - 1) * $per))->fetchAll();
  $res = ['items' => array_map('reviewOut', array_slice($rows, 0, $per)), 'more' => count($rows) > $per];
  if($pg === 1){ // summary only with the first page
    $s = db()->query("SELECT COUNT(*) n, AVG(rating) a, COALESCE(SUM(photo_count),0) ph FROM testimonials WHERE $base")->fetch();
    $dist = [5 => 0, 4 => 0, 3 => 0, 2 => 0, 1 => 0];
    foreach(db()->query("SELECT rating, COUNT(*) n FROM testimonials WHERE $base GROUP BY rating") as $r) $dist[(int)$r['rating']] = (int)$r['n'];
    $gallery = [];
    foreach(db()->query("SELECT photos FROM testimonials WHERE $base AND photo_count > 0 ORDER BY id DESC LIMIT 12") as $r)
      $gallery = array_merge($gallery, json_decode($r['photos'], true) ?: []);
    $res += ['count' => (int)$s['n'], 'avg' => round((float)$s['a'], 1), 'dist' => $dist, 'photoCount' => (int)$s['ph'],
             'gallery' => array_slice($gallery, 0, 12), 'voted' => array_keys($_SESSION['helpful'] ?? [])];
  }
  out($res);

case 'testimonial':
  $name = trim(mb_substr((string)($_POST['name'] ?? ''), 0, 80));
  $text = trim(mb_substr((string)($_POST['text'] ?? ''), 0, 1000));
  $rating = (int)($_POST['rating'] ?? 0);
  if($rating < 1 || $rating > 5) fail('Please choose a star rating');
  if($name === '' || $text === '') fail('Please enter your name and review');
  $cardId = !empty($_POST['slug']) ? (approvedCard((string)$_POST['slug']) ?: fail('Card not found', 404))['id'] : null;
  throttle('testimonial', 3);
  $photos = saveReviewPhotos();
  // reviews go live straight away; admin can still hide or delete them under Admin -> Testimonials
  db()->prepare("INSERT INTO testimonials(card_id,name,business,rating,title,text,photos,photo_count,status) VALUES(?,?,?,?,?,?,?,?,'approved')")
    ->execute([$cardId, $name, trim(mb_substr((string)($_POST['business'] ?? ''), 0, 120)), $rating, trim(mb_substr((string)($_POST['title'] ?? ''), 0, 120)),
               $text, json_encode($photos), count($photos)]);
  logAct('review', "$rating star review by $name", $cardId, (int)db()->lastInsertId());
  out(['ok' => 1]);

case 'helpful': // one "helpful" vote per review per visitor session
  $id = (int)($in['id'] ?? 0);
  if(empty($_SESSION['helpful'][$id])){
    throttle('helpful', 60);
    db()->prepare("UPDATE testimonials SET helpful=helpful+1 WHERE id=? AND status='approved'")->execute([$id]);
    $_SESSION['helpful'][$id] = 1;
  }
  $q = db()->prepare('SELECT helpful FROM testimonials WHERE id=?'); $q->execute([$id]);
  out(['ok' => 1, 'helpful' => (int)$q->fetchColumn()]);

case 'tList': // admin: 20 per page, filter by status
  needAdmin();
  $per = 20; $pg = max(1, (int)($_GET['p'] ?? 1)); $f = in_array($_GET['f'] ?? '', STATUSES) ? $_GET['f'] : '';
  $J = isSuper() ? 'LEFT JOIN cards c ON c.id=t.card_id WHERE 1=1' : 'JOIN cards c ON c.id=t.card_id WHERE '.own('c.owner'); // website reviews: Super Admin only
  $q = db()->prepare('SELECT t.*, c.slug card FROM testimonials t '.$J.($f ? ' AND t.status=?' : '').' ORDER BY t.id DESC LIMIT '.$per.' OFFSET '.(($pg - 1) * $per));
  $q->execute($f ? [$f] : []);
  $counts = db()->query('SELECT t.status, COUNT(*) FROM testimonials t '.$J.' GROUP BY t.status')->fetchAll(PDO::FETCH_KEY_PAIR);
  out(['items' => array_map(fn($r) => reviewOut($r) + ['status' => $r['status'], 'card' => $r['card']], $q->fetchAll()), 'counts' => $counts,
       'pages' => max(1, (int)ceil(($f ? ($counts[$f] ?? 0) : array_sum($counts)) / $per))]);

case 'tSet':
  needAdmin();
  $id = (int)($in['id'] ?? 0); $act = $in['action'] ?? '';
  if($act === 'delete') needSuper();
  if(!isSuper()){ $q = db()->prepare('SELECT 1 FROM testimonials t JOIN cards c ON c.id=t.card_id WHERE t.id=? AND '.own('c.owner')); $q->execute([$id]); if(!$q->fetchColumn()) fail('Not found', 404); }
  if($act === 'delete'){
    $q = db()->prepare('SELECT photo,photos FROM testimonials WHERE id=?'); $q->execute([$id]);
    if($r = $q->fetch()) foreach(array_merge([$r['photo']], json_decode($r['photos'] ?? '[]', true) ?: []) as $f) delFile($f);
    db()->prepare('DELETE FROM testimonials WHERE id=?')->execute([$id]);
  } elseif(in_array($act, STATUSES)) db()->prepare('UPDATE testimonials SET status=? WHERE id=?')->execute([$act, $id]);
  out(['ok' => 1]);

case 'card':
  $slug = (string)($_GET['slug'] ?? '');
  $c = approvedCard($slug);
  if(!$c && !empty($_SESSION['admin'])){ $q = db()->prepare('SELECT * FROM cards WHERE slug=? AND '.own()); $q->execute([$slug]); $c = $q->fetch() ?: null; }
  if(!$c) fail('Card not found or not approved yet', 404);
  if(empty($_SESSION['admin']) && empty($_SESSION['seen'][$c['id']])){
    db()->prepare('UPDATE cards SET views=views+1 WHERE id=?')->execute([$c['id']]);
    try { db()->prepare('INSERT INTO views_daily(card_id, day, n) VALUES(?, CURDATE(), 1) ON DUPLICATE KEY UPDATE n=n+1')->execute([$c['id']]); } catch(PDOException $x) {}
    $_SESSION['seen'][$c['id']] = 1;
  }
  $q = db()->prepare("SELECT COUNT(*) n, AVG(rating) a FROM testimonials WHERE card_id=? AND status='approved'"); $q->execute([$c['id']]);
  $r = $q->fetch();
  out(['card' => cardOut($c), 'stats' => ['count' => (int)$r['n'], 'avg' => round((float)$r['a'], 1)]]);

case 'showcase': // approved customer cards for the landing page slider, 8 per page (newest first)
  $per = max(1, min(24, (int)($_GET['n'] ?? 8))); $pg = max(1, (int)($_GET['p'] ?? 1)); // n: cards per page (Card Designs page uses 12)
  $rows = db()->query("SELECT * FROM cards WHERE status='approved' ORDER BY (data LIKE '%\"sample\":true%'), id DESC LIMIT ".($per + 1)." OFFSET ".(($pg - 1) * $per))->fetchAll();
  out(['cards' => array_map(fn($r) => array_diff_key(cardOut($r), ['views' => 1, 'status' => 1, 'id' => 1]), array_slice($rows, 0, $per)),
       'more' => count($rows) > $per, 'total' => (int)db()->query('SELECT COUNT(*) FROM cards WHERE '.REAL_CARDS)->fetchColumn(), // real customers only
       'designs' => (int)db()->query("SELECT COUNT(*) FROM cards WHERE status='approved'")->fetchColumn()]); // every design shown, samples too

case 'enquiry': // public form on a card: booking / message / call back
  $c = approvedCard((string)($_POST['slug'] ?? '')) ?: fail('Card not found', 404);
  $type = in_array($_POST['type'] ?? '', ENQ_TYPES) ? $_POST['type'] : 'booking';
  $name = trim(mb_substr((string)($_POST['name'] ?? ''), 0, 80)); $phone = trim(mb_substr((string)($_POST['phone'] ?? ''), 0, 30));
  $email = trim(mb_substr((string)($_POST['email'] ?? ''), 0, 190));
  if($name === '') fail('Please enter your name');
  if(strlen(preg_replace('/\D/', '', $phone)) < 10) fail('Please enter a valid mobile number');
  if($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) fail('Please enter a valid email');
  $det = [];
  foreach(['service', 'date', 'time', 'message', 'items'] as $k) if(($v = trim(mb_substr((string)($_POST[$k] ?? ''), 0, in_array($k, ['message', 'items']) ? 2000 : 120))) !== '') $det[$k] = $v;
  if($type === 'booking' && empty($det['date'])) fail('Please choose a date');
  if($type === 'message' && empty($det['message'])) fail('Please write your message');
  if($type === 'order' && empty($det['items'])) fail('Your cart is empty - add products first');
  if($type === 'order' && empty($det['message'])) fail('Please add your delivery address');
  throttle('enquiry', 6);
  $token = bin2hex(random_bytes(16));
  db()->prepare('INSERT INTO enquiries(card_id,type,name,phone,email,details,token) VALUES(?,?,?,?,?,?,?)')
    ->execute([$c['id'], $type, $name, $phone, $email, json_encode($det, JSON_UNESCAPED_UNICODE), $token]);
  $id = (int)db()->lastInsertId();
  notifyOwner($c, $id, $type, $name, $phone, $email, $det);
  logAct('enquiry', $type, $c['id'], $id);
  notifyCustomer($c, $type, $name, $email, $det);
  out(['ok' => 1, 'id' => $id, 'token' => $token]);

case 'enqAct': // from the owner's email: Confirmed / Done / Cancelled
  $id = (int)($_GET['id'] ?? 0); $st = (string)($_GET['s'] ?? '');
  $ok = in_array($st, ['confirmed', 'done', 'cancelled']) && hash_equals(hash_hmac('sha256', "enq$id", appSecret()), (string)($_GET['k'] ?? ''));
  $row = null;
  if($ok){ $q = db()->prepare('SELECT card_id, name, status FROM enquiries WHERE id=?'); $q->execute([$id]); $row = $q->fetch() ?: null; $ok = (bool)$row; }
  $done = false;
  if($ok && $_SERVER['REQUEST_METHOD'] === 'POST'){
    db()->prepare('UPDATE enquiries SET status=? WHERE id=?')->execute([$st, $id]);
    logAct('enquiry', "Owner marked the request from {$row['name']} as $st", $row['card_id'], $id);
    $done = true;
  }
  if(!$ok) http_response_code(403);
  header('Content-Type: text/html; charset=utf-8');
  header('Cache-Control: no-store');
  header('X-Robots-Tag: noindex');
  $h = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES);
  $col = ['confirmed' => '#16a34a', 'done' => '#475569', 'cancelled' => '#b91c1c'][$st] ?? '#475569';
  echo '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>'.$h(SITE_NAME).'</title><body style="font-family:Arial,sans-serif;display:grid;place-items:center;min-height:90vh;background:#f6f2ea;margin:0">'
    .'<div style="background:#fff;padding:28px 24px;border-radius:16px;text-align:center;max-width:360px;box-shadow:0 10px 30px rgba(0,0,0,.08)">'
    .(!$ok ? '<h2>Link not valid</h2><p style="color:#555">This link is old or broken.</p>'
      : ($done ? '<div style="font-size:44px">&#9989;</div><h2>Marked as '.ucfirst($st).'</h2><p style="color:#555">Your customer can see this on your card.</p>'
        : '<h2>Request from '.$h($row['name']).'</h2><p style="color:#555">Now: <b>'.$h(ucfirst($row['status'])).'</b>. Your customer sees the status on your card.</p>'
          .'<form method="post"><button style="margin-top:8px;padding:12px 20px;border:0;border-radius:10px;background:'.$col.';color:#fff;font-weight:bold;font-size:15px;cursor:pointer">Mark as '.ucfirst($st).'</button></form>')).'</div>';
  exit;

case 'track': // a customer's own requests on one card: ?slug=..&keys=id.token,id.token (keys saved on their phone)
  $c = approvedCard((string)($_GET['slug'] ?? '')) ?: fail('Card not found', 404);
  $keys = [];
  foreach(array_slice(explode(',', (string)($_GET['keys'] ?? '')), 0, 50) as $k)
    if(preg_match('/^(\d+)\.([a-f0-9]{32})$/', $k, $m)) $keys[(int)$m[1]] = $m[2];
  if(!$keys) out(['items' => []]);
  $q = db()->prepare('SELECT * FROM enquiries WHERE card_id=? AND id IN ('.implode(',', array_keys($keys)).') ORDER BY id DESC');
  $q->execute([$c['id']]);
  $items = array_filter($q->fetchAll(), fn($r) => $r['token'] !== '' && hash_equals($r['token'], $keys[(int)$r['id']]));
  out(['items' => array_values(array_map('enqOut', $items))]);

case 'dash': // admin home: counts for the badges + what needs attention (an Admin sees only their own cards)
  needAdmin();
  $O = own('c.owner'); $sup = isSuper();
  $one = fn($sql) => (int)db()->query($sql)->fetchColumn();
  $cards = db()->query("SELECT status, COUNT(*) FROM cards c WHERE $O GROUP BY status")->fetchAll(PDO::FETCH_KEY_PAIR);
  $enq = db()->query("SELECT e.status, COUNT(*) FROM enquiries e JOIN cards c ON c.id=e.card_id WHERE $O GROUP BY e.status")->fetchAll(PDO::FETCH_KEY_PAIR);
  $brief = fn($r) => array_intersect_key(cardOut($r), array_flip(['id', 'slug', 'status', 'name', 'business', 'phone', 'photo', 'primary', 'askType', 'askStep', 'views', 'created', 'url']));
  out([
    'cards' => array_map('intval', $cards),
    'unfinished' => $one("SELECT COUNT(*) FROM cards c WHERE $O AND status='request' AND COALESCE(JSON_UNQUOTE(JSON_EXTRACT(data, '$.askStep')), '') <> 'done'"),
    'enquiries' => array_map('intval', $enq),
    'views' => $one("SELECT COALESCE(SUM(views), 0) FROM cards c WHERE $O"),
    'reviews' => $one("SELECT COUNT(*) FROM testimonials t ".($sup ? 'WHERE 1=1' : "JOIN cards c ON c.id=t.card_id WHERE $O")." AND t.status='approved'"),
    'reviewsWeek' => $one("SELECT COUNT(*) FROM testimonials t ".($sup ? 'WHERE 1=1' : "JOIN cards c ON c.id=t.card_id WHERE $O")." AND t.created > NOW() - INTERVAL 7 DAY"),
    'enqWeek' => $one("SELECT COUNT(*) FROM enquiries e JOIN cards c ON c.id=e.card_id WHERE $O AND e.created > NOW() - INTERVAL 7 DAY"),
    'cardsMonth' => $one("SELECT COUNT(*) FROM cards c WHERE $O AND status='approved' AND created > NOW() - INTERVAL 30 DAY"),
    'requests' => $sup ? array_map($brief, db()->query("SELECT * FROM cards WHERE status IN ('request','pending') ORDER BY id DESC LIMIT 6")->fetchAll()) : [],
    'latestEnq' => array_map('enqOut', db()->query("SELECT e.*, c.slug FROM enquiries e JOIN cards c ON c.id=e.card_id WHERE $O ORDER BY e.id DESC LIMIT 6")->fetchAll()),
    'today' => $one('SELECT COUNT(*) FROM activity WHERE created > CURDATE()'),
    'activity' => array_map(fn($r) => ['type' => $r['type'], 'text' => $r['text'], 'created' => $r['created'], 'card' => (($c = json_decode($r['data'] ?? '{}', true) ?: [])['business'] ?? '') ?: ($c['name'] ?? '')],
      db()->query("SELECT a.*, c.data FROM activity a ".($sup ? 'LEFT JOIN cards c ON c.id=a.card_id WHERE 1=1' : "JOIN cards c ON c.id=a.card_id WHERE $O")." AND a.type NOT IN ('login','payment','blog','claude') ORDER BY a.id DESC LIMIT 6")->fetchAll()), // logins are in Team
    'chart' => dashChart($O, $sup),
    'top' => array_map($brief, db()->query("SELECT * FROM cards c WHERE $O AND status='approved' ORDER BY views DESC LIMIT 5")->fetchAll()),
  ] + (isSuper() ? ['super' => [
    'team' => array_map(fn($r) => ['email' => $r['email'], 'name' => $r['name'], 'role' => $r['role'], 'active' => (int)$r['active'], 'lastLogin' => $r['last_login']],
      db()->query('SELECT email, name, role, active, last_login FROM admins ORDER BY role DESC, id')->fetchAll()),
    'claudeOpen' => $one("SELECT COUNT(*) FROM claude_help WHERE status IN ('open','working')"),
    'claudeFixed' => $one("SELECT COUNT(*) FROM claude_help WHERE status='fixed'"),
    'failedLogins' => $one("SELECT COUNT(*) FROM activity WHERE type='login' AND text LIKE 'Failed login%' AND created > NOW() - INTERVAL 1 DAY"),
    'posts' => $one("SELECT COUNT(*) FROM posts WHERE status='published'"),
    'cardsTotal' => $one('SELECT COUNT(*) FROM cards'),
    'payPending' => $one("SELECT COUNT(*) FROM payments WHERE status='claimed'"),
    'paidMonth' => $one("SELECT COALESCE(SUM(amount), 0) FROM payments WHERE status IN ('paid','verified') AND created > NOW() - INTERVAL 30 DAY"),
  ]] : []));

case 'activity': // Super Admin: the activity log, 30 per page, newest first; ?f=type
  needSuper();
  $types = ['enquiry', 'review', 'request', 'owner', 'card', 'blog', 'login', 'claude', 'payment'];
  $f = in_array($_GET['f'] ?? '', $types) ? $_GET['f'] : '';
  $per = 30; $pg = max(1, (int)($_GET['p'] ?? 1));
  $q = db()->prepare("SELECT a.*, c.slug, c.data cdata, e.type etype, e.name ename, e.phone ephone, e.email eemail, e.details edet, e.status estatus
    FROM activity a LEFT JOIN cards c ON c.id=a.card_id LEFT JOIN enquiries e ON a.type='enquiry' AND e.id=a.ref"
    .($f ? ' WHERE a.type=?' : '')." ORDER BY a.id DESC LIMIT $per OFFSET ".(($pg - 1) * $per));
  $q->execute($f ? [$f] : []);
  $counts = array_map('intval', db()->query('SELECT type, COUNT(*) FROM activity GROUP BY type')->fetchAll(PDO::FETCH_KEY_PAIR));
  $items = array_map(function($r){ $c = json_decode($r['cdata'] ?? '{}', true) ?: [];
    return ['id' => (int)$r['id'], 'type' => $r['type'], 'text' => $r['text'], 'created' => $r['created'], 'cardId' => $r['card_id'] ? (int)$r['card_id'] : null,
      'slug' => $r['slug'] ?? '', 'card' => ($c['business'] ?? '') ?: ($c['name'] ?? ''),
      'enq' => $r['etype'] ? ['type' => $r['etype'], 'name' => $r['ename'], 'phone' => $r['ephone'], 'email' => $r['eemail'],
        'details' => json_decode($r['edet'] ?? '{}', true) ?: [], 'status' => $r['estatus']] : null]; }, $q->fetchAll());
  out(['items' => $items, 'counts' => $counts, 'pages' => max(1, (int)ceil(($f ? ($counts[$f] ?? 0) : array_sum($counts)) / $per))]);

case 'enqList': // admin: 20 per page
  needAdmin();
  $per = 20; $pg = max(1, (int)($_GET['p'] ?? 1)); $f = in_array($_GET['f'] ?? '', ENQ_STATUSES) ? $_GET['f'] : '';
  $J = (isSuper() ? 'LEFT ' : '').'JOIN cards c ON c.id=e.card_id WHERE '.own('c.owner');
  $q = db()->prepare('SELECT e.*, c.slug FROM enquiries e '.$J.($f ? ' AND e.status=?' : '').' ORDER BY e.id DESC LIMIT '.$per.' OFFSET '.(($pg - 1) * $per));
  $q->execute($f ? [$f] : []);
  $counts = db()->query('SELECT e.status, COUNT(*) FROM enquiries e '.$J.' GROUP BY e.status')->fetchAll(PDO::FETCH_KEY_PAIR);
  out(['items' => array_map('enqOut', $q->fetchAll()), 'counts' => $counts,
       'pages' => max(1, (int)ceil(($f ? ($counts[$f] ?? 0) : array_sum($counts)) / $per))]);

case 'enqSet':
  needAdmin();
  $id = (int)($in['id'] ?? 0);
  if(($in['status'] ?? '') === 'delete') needSuper();
  if(!isSuper()){ $q = db()->prepare('SELECT 1 FROM enquiries e JOIN cards c ON c.id=e.card_id WHERE e.id=? AND '.own('c.owner')); $q->execute([$id]); if(!$q->fetchColumn()) fail('Not found', 404); }
  if(($in['status'] ?? '') === 'delete') db()->prepare('DELETE FROM enquiries WHERE id=?')->execute([$id]);
  elseif(in_array($in['status'] ?? '', ENQ_STATUSES)) db()->prepare('UPDATE enquiries SET status=? WHERE id=?')->execute([$in['status'], $id]);
  out(['ok' => 1]);

case 'vcf':
  $c = approvedCard((string)($_GET['slug'] ?? '')) ?: fail('Card not found', 404);
  $d = json_decode($c['data'], true);
  $esc = fn($s) => str_replace(["\\", "\n", ',', ';'], ['\\\\', '\\n', '\\,', '\\;'], (string)$s);
  $v = ["BEGIN:VCARD", "VERSION:3.0", "FN:".$esc($d['name']), "ORG:".$esc($d['business']), "TITLE:".$esc($d['title']),
        "TEL;TYPE=CELL:".preg_replace('/[^0-9+]/', '', $d['phone'])];
  if($d['email'])   $v[] = "EMAIL:".$esc($d['email']);
  if($d['address']) $v[] = "ADR;TYPE=WORK:;;".$esc($d['address']).";;;;";
  $v[] = "URL:".cardUrl($c['slug']);
  $v[] = "END:VCARD";
  header('Content-Type: text/vcard; charset=utf-8');
  header('Content-Disposition: attachment; filename="'.$c['slug'].'.vcf"');
  echo implode("\r\n", $v); exit;

case 'manifest': // a card (?slug=), the admin panel (?app=admin) or the website
  $base = basePath(); $c = approvedCard((string)($_GET['slug'] ?? ''));
  $d = $c ? json_decode($c['data'], true) : [];
  $apps = ['admin' => [SITE_NAME.' Admin', 'Manage all cards, reviews and requests', 'TipTop Admin']]; // name, description, home-screen name
  $app = !$c && isset($apps[$_GET['app'] ?? '']) ? $_GET['app'] : '';
  $name = $c ? ($d['business'] ?: $d['name']) : ($app ? $apps[$app][0] : SITE_NAME);
  if($app) $d['tagline'] = $apps[$app][1];
  $start = $c ? (subdomainSlug() ? '/' : $base.'c/'.$c['slug']) : $base.$app;
  $icons = !empty($d['icon'])
    ? [['src' => $base.'uploads/'.$d['icon'], 'sizes' => '512x512', 'type' => 'image/png', 'purpose' => 'any']]
    : [['src' => $base.'dist/brand/app-icon-192.png', 'sizes' => '192x192', 'type' => 'image/png', 'purpose' => 'any'],
       ['src' => $base.'dist/brand/app-icon.png', 'sizes' => '512x512', 'type' => 'image/png', 'purpose' => 'any']];
  $man = ['id' => $start, 'name' => $name, 'short_name' => $app ? $apps[$app][2] : mb_substr($name, 0, 14), 'description' => $d['tagline'] ?? 'Digital visiting cards',
    'start_url' => $start, 'scope' => $c ? $start : $base, 'display' => 'standalone', 'orientation' => $app ? 'any' : 'portrait',
    'background_color' => $app ? '#f6f2ea' : ($c ? '#ffffff' : '#fffdf8'), 'theme_color' => ($d['primary'] ?? '') ?: ($app ? '#f6f2ea' : '#f5ecd9'), 'icons' => $icons,
    'lang' => 'en-IN', 'dir' => 'ltr', 'categories' => ['business', 'productivity']];
  // long-press menu on the installed website's icon
  if(!$c && !$app) $man['shortcuts'] = array_map(fn($s) => ['name' => $s[0], 'url' => $base.$s[1], 'icons' => [$icons[0]]],
    [['Create My Card', 'create-my-card'], ['Browse cards', 'cards'], ['Blog', 'blog'], ['Contact us', 'contact-us']]);
  // long-press menu on the installed admin app's icon
  if($app === 'admin') $man['shortcuts'] = array_map(fn($s) => ['name' => $s[0], 'url' => $base.'admin/'.$s[1], 'icons' => $icons], [['New card', 'new'], ['New requests', 'cards?f=request'], ['Enquiries', 'enquiries']]);
  header('Content-Type: application/manifest+json');
  echo json_encode($man, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
  exit;

// ---------- admin ----------
case 'logout':
  if($_SERVER['REQUEST_METHOD'] !== 'POST') fail('Use POST', 405);
  remForget();
  $_SESSION = []; session_regenerate_id(true);
  out(['ok' => 1, 'csrf' => csrf()]);

case 'list':
  needAdmin();
  $w = [own()]; $a = [];
  if(isSuper() && ($_GET['o'] ?? '') !== ''){ $w[] = 'owner=?'; $a[] = (int)$_GET['o']; } // Super Admin: one customer's cards
  if(in_array($_GET['f'] ?? '', CARD_STATUSES)){ $w[] = 'status=?'; $a[] = $_GET['f']; }
  // customers only (default), sample cards only, or both
  if(!isSuper()){} // an Admin's own cards: samples too (they never get one)
  elseif(($_GET['s'] ?? 'real') === 'real') $w[] = 'data NOT LIKE '.db()->quote('%"sample":true%');
  elseif(($_GET['s'] ?? '') === 'sample') $w[] = 'data LIKE '.db()->quote('%"sample":true%');
  if(($q = trim($_GET['q'] ?? '')) !== ''){ $w[] = '(slug LIKE ? OR data LIKE ?)'; array_push($a, "%$q%", "%$q%"); }
  $W = $w ? 'WHERE '.implode(' AND ', $w) : '';
  $pp = 20; $pg = max(1, (int)($_GET['p'] ?? 1));
  $t = db()->prepare("SELECT COUNT(*) FROM cards $W"); $t->execute($a); $total = (int)$t->fetchColumn();
  $L = db()->prepare("SELECT * FROM cards $W ORDER BY id DESC LIMIT $pp OFFSET ".(($pg - 1) * $pp)); $L->execute($a);
  $items = array_map(function($r){ $c = cardOut($r);
    return array_intersect_key($c, array_flip(['id','slug','status','views','created','url','name','business','phone','theme','photo','primary','askStep','sample','owner']))
      + (isSuper() ? ['account' => $r['account_email'] ?? ''] : []); }, $L->fetchAll());
  if($items){ // the latest payment of each card: Super Admin sees and changes it on the Cards list; everyone gets the invoice of a paid card
    $ids = array_map(fn($c) => (int)$c['id'], $items);
    $pq = db()->query("SELECT * FROM payments WHERE status<>'created' AND card_id IN (".implode(',', $ids).") ORDER BY id DESC")->fetchAll();
    $pays = []; $inv = [];
    foreach($pq as $p){ $k = (int)$p['card_id'];
      if(!isset($pays[$k])) $pays[$k] = payBrief($p);
      if(!isset($inv[$k]) && in_array($p['status'], ['verified', 'paid'], true)) $inv[$k] = (int)$p['id']; }
    foreach($items as &$it){ if(isSuper()) $it['pay'] = $pays[$it['id']] ?? null; $it['inv'] = $inv[$it['id']] ?? 0; } unset($it);
  }
  $stats = db()->query('SELECT status, COUNT(*) FROM cards WHERE '.own().' GROUP BY status')->fetchAll(PDO::FETCH_KEY_PAIR);
  $stats['views'] = (int)db()->query('SELECT SUM(views) FROM cards WHERE '.own())->fetchColumn();
  out(['items' => $items, 'total' => $total, 'pages' => max(1, (int)ceil($total / $pp)), 'stats' => $stats] + (isSuper() ? ['owners' => owners()] : []));

case 'get':
  needAdmin();
  $c = ownCard($_GET['id'] ?? 0);
  $r = db()->prepare('SELECT * FROM testimonials WHERE card_id=? ORDER BY id DESC LIMIT 100'); $r->execute([$c['id']]);
  out(['card' => cardOut($c), 'reviews' => array_map(fn($x) => reviewOut($x) + ['status' => $x['status']], $r->fetchAll())] + (isSuper() ? ['owners' => owners(), 'account' => $c['account_email'] ?? ''] : []));

case 'save':
  needAdmin();
  $id = (int)($_POST['id'] ?? 0);
  $old = [];
  if(!$id && !isSuper()) fail('Only the Super Admin can make a new card.', 403);
  if($id){ $row = ownCard($id); $old = json_decode($row['data'], true) ?: []; }
  $d = postedData();
  $status = in_array($_POST['status'] ?? '', CARD_STATUSES) ? $_POST['status'] : 'draft';
  $owner = isSuper() ? (int)($_POST['owner'] ?? 0) : (int)$row['owner'];
  if(isSuper() && $owner && !in_array($owner, array_column(owners(), 'id'), true)) fail('Pick a customer from the list.');
  if(!isSuper()){ // a customer edits the details; going live, the link and "sample" stay with the Super Admin
    $status = $row['status']; $_POST['slug'] = $row['slug']; $d['sample'] = !empty($old['sample']);
  }
  // a draft can be saved empty - the owner fills the details in from the link
  if($status !== 'draft' && ($d['name'] === '' || $d['phone'] === '')) fail('Name and phone are required (or keep it as Draft and send the owner the link)');
  $slug = slugify($_POST['slug'] ?? '');
  $slug = $slug ? uniqueSlug($slug, $id) : uniqueSlug($d['business'] ?: $d['name'] ?: 'card', $id, cityOf($d['address']));
  saveUploads($d, $old);
  if($id) keepOldSlug($row['slug'], $slug, $id); // old printed NFC / QR cards keep opening this card
  $json = json_encode($d, JSON_UNESCAPED_UNICODE);
  if($id){ db()->prepare('UPDATE cards SET slug=?, status=?, data=?, owner=? WHERE id=?')->execute([$slug, $status, $json, $owner, $id]); logAct('card', 'Card saved ('.$status.')'.(isSuper() ? '' : ' by '.($_SESSION['email'] ?? '')), $id); }
  else { db()->prepare('INSERT INTO cards(slug,status,data,owner) VALUES(?,?,?,?)')->execute([$slug, $status, $json, $owner]); $id = (int)db()->lastInsertId(); logAct('card', 'Card created', $id); }
  out(['ok' => 1, 'id' => $id, 'slug' => $slug, 'url' => cardUrl($slug)]);

case 'bulk':
  needSuper();
  $ids = array_map('intval', (array)($in['ids'] ?? [])); $act = $in['action'] ?? '';
  if($act === 'delete') needSuper();
  foreach($ids as $id){
    if($act === 'delete'){
      $q = db()->prepare('SELECT data FROM cards WHERE id=?'); $q->execute([$id]);
      $old = json_decode($q->fetchColumn() ?: '{}', true) ?: [];
      logAct('card', 'Card deleted: '.(($old['business'] ?? '') ?: ($old['name'] ?? '')), null);
      foreach(IMG_FIELDS as $k) delFile($old[$k] ?? '');
      foreach($old['services'] ?? [] as $s) delFile($s['img'] ?? '');
      $sq = db()->prepare('SELECT slug FROM cards WHERE id=?'); $sq->execute([$id]);
      if($gone = $sq->fetchColumn()) db()->prepare('REPLACE INTO slug_history(slug, card_id) VALUES(?, 0)')->execute([$gone]); // never given to another card
      db()->prepare('UPDATE slug_history SET card_id=0 WHERE card_id=?')->execute([$id]);
      db()->prepare('DELETE FROM cards WHERE id=?')->execute([$id]);
      db()->prepare('DELETE FROM views_daily WHERE card_id=?')->execute([$id]);
      $r = db()->prepare('SELECT photos FROM testimonials WHERE card_id=?'); $r->execute([$id]);
      foreach($r->fetchAll(PDO::FETCH_COLUMN) as $p) foreach(json_decode($p ?? '[]', true) ?: [] as $f) delFile($f);
      db()->prepare('DELETE FROM testimonials WHERE card_id=?')->execute([$id]);
      db()->prepare('DELETE FROM enquiries WHERE card_id=?')->execute([$id]); // customers' details go with the card
    } elseif(in_array($act, CARD_STATUSES)){ db()->prepare('UPDATE cards SET status=? WHERE id=?')->execute([$act, $id]); logAct('card', $act === 'approved' ? 'Card made live' : "Status set to $act", $id); }
  }
  out(['ok' => 1, 'count' => count($ids)]);

// ---------- blog ----------
case 'posts': // public: latest published posts (home page section), ?n = how many
  out(['items' => latestPosts(min(12, max(1, (int)($_GET['n'] ?? 3))))]);

case 'postList': // admin: all posts, 20 per page, ?f=status ?q=search
  needSuper();
  $w = []; $a = [];
  if(in_array($_GET['f'] ?? '', ['draft', 'published'])){ $w[] = 'status=?'; $a[] = $_GET['f']; }
  if(($qq = trim($_GET['q'] ?? '')) !== ''){ $w[] = '(title LIKE ? OR category LIKE ?)'; array_push($a, "%$qq%", "%$qq%"); }
  $W = $w ? 'WHERE '.implode(' AND ', $w) : '';
  $per = 20; $pg = max(1, (int)($_GET['p'] ?? 1));
  $t = db()->prepare("SELECT COUNT(*) FROM posts $W"); $t->execute($a);
  $q = db()->prepare("SELECT id, slug, title, cover, category, status, views, published, updated FROM posts $W ORDER BY COALESCE(published, created) DESC, id DESC LIMIT $per OFFSET ".(($pg - 1) * $per)); $q->execute($a);
  out(['items' => array_map(fn($p) => $p + ['url' => postUrl($p['slug']), 'scheduled' => $p['status'] === 'published' && strtotime($p['published']) > time()], $q->fetchAll()), 'pages' => max(1, (int)ceil($t->fetchColumn() / $per)),
       'counts' => db()->query('SELECT status, COUNT(*) FROM posts GROUP BY status')->fetchAll(PDO::FETCH_KEY_PAIR),
       'categories' => db()->query("SELECT DISTINCT category FROM posts WHERE category<>'' ORDER BY category")->fetchAll(PDO::FETCH_COLUMN)]);

case 'postGet':
  needSuper();
  $q = db()->prepare('SELECT * FROM posts WHERE id=?'); $q->execute([(int)($_GET['id'] ?? 0)]);
  $p = $q->fetch() ?: fail('Not found', 404);
  out(['post' => $p + ['url' => postUrl($p['slug'])]]);

case 'postSave': // multipart: post = JSON fields, cover = image file, removeCover = 1
  needSuper();
  $in2 = json_decode($_POST['post'] ?? '', true) ?: [];
  $str = fn($k, $n) => trim(mb_substr((string)($in2[$k] ?? ''), 0, $n));
  $id = (int)($in2['id'] ?? 0);
  $old = null;
  if($id){ $q = db()->prepare('SELECT * FROM posts WHERE id=?'); $q->execute([$id]); $old = $q->fetch() ?: fail('Not found', 404); }
  $title = $str('title', 200);
  if($title === '') fail('Please write a title');
  $status = ($in2['status'] ?? '') === 'published' ? 'published' : 'draft';
  $body = cleanHtml((string)($in2['body'] ?? ''));
  if($status === 'published' && trim(strip_tags($body)) === '') fail('Please write the post before publishing');
  $slug = slugify($str('slug', 190) ?: $title) ?: 'post';
  for($n = 2, $base = $slug; ; $n++){ $q = db()->prepare('SELECT id FROM posts WHERE slug=? AND id<>?'); $q->execute([$slug, $id]); if(!$q->fetchColumn()) break; $slug = "$base-$n"; }
  $cover = $old['cover'] ?? '';
  if(!empty($_POST['removeCover'])){ delFile($cover); $cover = ''; }
  if(!empty($_FILES['cover']) && $_FILES['cover']['error'] !== UPLOAD_ERR_NO_FILE){ $new = uploadOne($_FILES['cover']); delFile($cover); $cover = $new; }
  // publish date: chosen by admin (a future date = scheduled), else the first time it was published, else now
  $at = preg_match('/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/', (string)($in2['publishAt'] ?? '')) ? date('Y-m-d H:i:s', strtotime($in2['publishAt'])) : null;
  $published = $status === 'published' ? ($at ?: (($old['published'] ?? null) ?: date('Y-m-d H:i:s'))) : ($at ?: ($old['published'] ?? null));
  $vals = [$slug, $title, $str('excerpt', 400), $body, $cover, $str('category', 60), $str('tags', 300), $str('seoTitle', 120), $str('seoDesc', 320), $status, $published];
  if($id) db()->prepare('UPDATE posts SET slug=?, title=?, excerpt=?, body=?, cover=?, category=?, tags=?, seoTitle=?, seoDesc=?, status=?, published=? WHERE id=?')->execute([...$vals, $id]);
  else { db()->prepare('INSERT INTO posts(slug,title,excerpt,body,cover,category,tags,seoTitle,seoDesc,status,published) VALUES(?,?,?,?,?,?,?,?,?,?,?)')->execute($vals); $id = (int)db()->lastInsertId(); }
  if($status === 'published' && ($old['status'] ?? '') !== 'published') logAct('blog', strtotime($published) > time() ? "Blog post scheduled for ".date('j M Y', strtotime($published)).": $title" : "Blog post published: $title", null, $id);
  out(['ok' => 1, 'id' => $id, 'slug' => $slug, 'url' => postUrl($slug)]);

case 'postDelete':
  needSuper();
  $q = db()->prepare('SELECT * FROM posts WHERE id=?'); $q->execute([(int)($in['id'] ?? 0)]);
  if($p = $q->fetch()){
    delFile($p['cover']);
    preg_match_all('#uploads/([a-f0-9]+\.(?:jpg|png|webp))#', $p['body'], $m); // pictures inside the post
    foreach($m[1] as $img) delFile($img);
    db()->prepare('DELETE FROM posts WHERE id=?')->execute([$p['id']]);
    logAct('blog', 'Blog post deleted: '.$p['title']);
  }
  out(['ok' => 1]);

case 'blogImg': // a picture inside a post (from the editor)
  needSuper();
  $name = uploadOne($_FILES['img'] ?? fail('No picture'));
  out(['url' => basePath().'uploads/'.$name]);

// ---------- Payment page: one price for a card, paid online (Razorpay) or by UPI ----------
case 'payInfo': // public: what the Payment page shows (never the Razorpay secret)
  $c = payCfg(); $pp = payPrice();
  $rq = requestByToken($_GET['t'] ?? ''); $rd = $rq ? (json_decode($rq['data'], true) ?: []) : [];
  $paid = false;
  if($rq){ $q = db()->prepare("SELECT 1 FROM payments WHERE card_id=? AND status IN ('paid','verified') LIMIT 1"); $q->execute([$rq['id']]); $paid = (bool)$q->fetch(); }
  out(['who' => $rq ? ['name' => $rd['name'] ?? '', 'business' => $rd['business'] ?? '', 'email' => $rd['email'] ?? '', 'paid' => $paid] : null,
    'price' => $pp['price'], 'mrp' => $pp['mrp'], 'offer' => $pp['offer'], 'upi' => $c['upi'], 'bank' => $c['bank'], 'payee' => $c['payee'] ?: SITE_NAME, 'online' => $c['rzpKey'] !== '' && $c['rzpSecret'] !== '', 'whatsapp' => SITE_WHATSAPP]);

case 'payOrder': // public: starts an online payment - makes a Razorpay order for the price set by admin (not by the browser)
  throttle('pay', 20);
  $c = payCfg();
  if($c['rzpKey'] === '' || $c['rzpSecret'] === '') fail('Online payment is not set up yet. Please pay by UPI or message us on WhatsApp.');
  $email = mb_strtolower(trim(mb_substr((string)($in['email'] ?? ''), 0, 120)));
  if(!filter_var($email, FILTER_VALIDATE_EMAIL)) fail('Please enter your email address');
  $price = payPrice()['price']; // festival offer included, worked out here (never taken from the browser)
  $w = payWho($in['t'] ?? '', $email); $phone = $w['phone'];
  $ch = curl_init('https://api.razorpay.com/v1/orders');
  curl_setopt_array($ch, [CURLOPT_POST => 1, CURLOPT_RETURNTRANSFER => 1, CURLOPT_TIMEOUT => 20, CURLOPT_USERPWD => $c['rzpKey'].':'.$c['rzpSecret'],
    CURLOPT_HTTPHEADER => ['Content-Type: application/json'], CURLOPT_POSTFIELDS => json_encode(['amount' => $price * 100, 'currency' => 'INR', 'receipt' => 'card-'.time(), 'notes' => ['email' => $email, 'phone' => $phone]])]);
  $res = json_decode((string)curl_exec($ch), true); curl_close($ch);
  if(empty($res['id'])) fail('Could not start the payment. Please try again or pay by UPI.', 502);
  db()->prepare("INSERT INTO payments(name,email,phone,business,amount,method,order_id,status,card_id) VALUES(?,?,?,?,?, 'razorpay', ?, 'created', ?)")->execute([$w['name'], $email, $w['phone'], $w['business'], $price, $res['id'], $w['card_id']]);
  out(['order' => $res['id'], 'key' => $c['rzpKey'], 'amount' => $price * 100, 'name' => SITE_NAME]);

case 'payVerify': // public: Razorpay sends back order + payment id + signature; only a valid signature marks it paid
  $c = payCfg();
  $o = (string)($in['razorpay_order_id'] ?? ''); $p = (string)($in['razorpay_payment_id'] ?? ''); $sig = (string)($in['razorpay_signature'] ?? '');
  if($c['rzpSecret'] === '' || !preg_match('/^order_\w+$/', $o) || !preg_match('/^pay_\w+$/', $p) || !hash_equals(hash_hmac('sha256', "$o|$p", $c['rzpSecret']), $sig)) fail('Payment could not be checked. If money was taken, message us on WhatsApp.');
  $q = db()->prepare("SELECT * FROM payments WHERE order_id=? AND method='razorpay'"); $q->execute([$o]);
  if(!($row = $q->fetch())) fail('Payment not found', 404);
  if($row['status'] !== 'paid'){
    db()->prepare("UPDATE payments SET status='paid', payment_id=? WHERE id=?")->execute([$p, $row['id']]);
    logAct('payment', 'Paid online Rs '.$row['amount'].' - '.($row['email'] ?: $row['name'].' ('.$row['phone'].')'), $row['card_id'] ?: null, (int)$row['id']);
    $row['payment_id'] = $p;
    payMailCustomer($row, 'Payment received ✅', 'Thank you! We got your payment. We will now make your digital visiting card ready and send you its link.');
    payMailTeam($row, '💰 Payment received online', ($row['name'] ?: $row['email']).' paid online. Make their card ready.');
  }
  out(['ok' => 1, 'id' => (int)$row['id']]);

case 'payUpi': // public: buyer paid by UPI or bank transfer and types the transaction ID (UTR); admin checks it in the bank / UPI app
  throttle('payupi', 10);
  $c = payCfg();
  $how = ($in['method'] ?? '') === 'bank' ? 'bank' : 'upi';
  $email = mb_strtolower(trim(mb_substr((string)($in['email'] ?? ''), 0, 120)));
  $utr = preg_replace('/[^A-Za-z0-9]/', '', (string)($in['utr'] ?? ''));
  if(!filter_var($email, FILTER_VALIDATE_EMAIL)) fail('Please enter your email address');
  if(strlen($utr) < 6 || strlen($utr) > 30) fail($how === 'bank' ? 'Please enter the transaction / reference number (UTR) from your bank app' : 'Please enter the UPI transaction ID (UTR / reference number) from your UPI app');
  $w = payWho($in['t'] ?? '', $email);
  db()->prepare("INSERT INTO payments(name,email,phone,business,amount,method,utr,status,card_id) VALUES(?,?,?,?,?,?,?, 'claimed', ?)")->execute([$w['name'], $email, $w['phone'], $w['business'], $price = payPrice()['price'], $how, $utr, $w['card_id']]);
  $id = (int)db()->lastInsertId();
  logAct('payment', ($how === 'bank' ? 'Bank transfer' : 'UPI payment').' to check: Rs '.$price.' - '.$email.', UTR '.$utr, $w['card_id'], $id);
  $p = $w + ['amount' => $price, 'method' => $how, 'utr' => $utr, 'payment_id' => ''];
  payMailCustomer($p, 'We are checking your payment', 'Thank you! We got your payment details. We will match the reference number in our bank and confirm by email, usually within a few hours.');
  payMailTeam($p, '💰 Payment to check', ($w['name'] ?: $email).' says they paid by '.($how === 'bank' ? 'bank transfer' : 'UPI').'. Match the reference number in the bank, then mark it Verified or Not received.');
  out(['ok' => 1, 'id' => $id]);

case 'payList': // admin: 30 per page, newest first
  needSuper();
  $pg = max(1, (int)($_GET['p'] ?? 1));
  $q = db()->prepare('SELECT * FROM payments WHERE status<>? ORDER BY id DESC LIMIT 31 OFFSET '.(($pg - 1) * 30)); $q->execute(['created']);
  $rows = $q->fetchAll();
  out(['items' => array_slice($rows, 0, 30), 'more' => count($rows) > 30, 'toCheck' => (int)db()->query("SELECT COUNT(*) FROM payments WHERE status='claimed'")->fetchColumn()]);

case 'payEdit': // Super Admin, from the Cards list: change a payment's reference (UTR / payment ID) and status, or add one by hand
  needSuper();
  $id = (int)($in['id'] ?? 0); $cid = (int)($in['cardId'] ?? 0);
  $st = (string)($in['status'] ?? '');
  if(!in_array($st, ['claimed', 'verified', 'failed', 'paid'], true)) fail('Pick a status');
  $ref = preg_replace('/[^A-Za-z0-9_\-]/', '', (string)($in['ref'] ?? '')); // as typed (Razorpay IDs are case-sensitive)
  if(strlen($ref) > 40) fail('Reference is too long');
  if($id){
    $q = db()->prepare('SELECT * FROM payments WHERE id=?'); $q->execute([$id]); $p = $q->fetch();
    if(!$p) fail('Payment not found', 404);
    if($p['method'] === 'razorpay') db()->prepare('UPDATE payments SET payment_id=?, status=? WHERE id=?')->execute([$ref ?: $p['payment_id'], $st, $id]);
    else db()->prepare('UPDATE payments SET utr=?, status=? WHERE id=?')->execute([$ref, $st, $id]);
    logAct('payment', 'Payment #'.$id.' changed by '.($_SESSION['email'] ?? 'Super Admin').': '.$st.($ref ? ', ref '.$ref : ''), $p['card_id'] ? (int)$p['card_id'] : null, $id);
  } else { // no payment yet: add one (paid by UPI / bank / cash outside the website)
    $q = db()->prepare('SELECT * FROM cards WHERE id=?'); $q->execute([$cid]); $c = $q->fetch();
    if(!$c) fail('Card not found', 404);
    $d = json_decode($c['data'], true) ?: [];
    $how = in_array($in['method'] ?? '', ['upi', 'bank', 'cash'], true) ? $in['method'] : 'upi';
    $amt = max(1, min(100000, (int)($in['amount'] ?? 0) ?: payPrice()['price']));
    if($st === 'paid') $st = 'verified';
    db()->prepare('INSERT INTO payments(name,email,phone,business,amount,method,utr,status,card_id) VALUES(?,?,?,?,?,?,?,?,?)')
      ->execute([mb_substr($d['name'] ?? '', 0, 80), mb_substr($d['email'] ?? '', 0, 190), mb_substr($d['phone'] ?? '', 0, 30), mb_substr($d['business'] ?? '', 0, 120), $amt, $how, $ref, $st, $cid]);
    $id = (int)db()->lastInsertId();
    logAct('payment', 'Payment added by '.($_SESSION['email'] ?? 'Super Admin').': Rs '.$amt.' ('.$how.', '.$st.')'.($ref ? ', ref '.$ref : ''), $cid, $id);
  }
  $q = db()->prepare('SELECT * FROM payments WHERE id=?'); $q->execute([$id]);
  out(['ok' => 1, 'pay' => payBrief($q->fetch())]);

case 'paySet': // admin: a UPI payment checked in the bank -> verified, or not received -> failed
  needSuper();
  $s = (string)($in['status'] ?? '');
  if(!in_array($s, ['verified', 'failed', 'claimed'], true)) fail('Bad status');
  $q = db()->prepare("UPDATE payments SET status=? WHERE id=? AND method IN ('upi','bank')"); $q->execute([$s, (int)($in['id'] ?? 0)]);
  if($q->rowCount()){
    logAct('payment', 'Payment #'.(int)$in['id'].' marked '.$s.' by '.($_SESSION['email'] ?? 'admin'), null, (int)$in['id']);
    $g = db()->prepare('SELECT * FROM payments WHERE id=?'); $g->execute([(int)$in['id']]); $p = $g->fetch();
    if($s === 'verified') payMailCustomer($p, 'Payment confirmed ✅', 'We have checked and received your payment. We will now make your digital visiting card ready and send you its link.');
    if($s === 'failed') payMailCustomer($p, 'Payment not received', 'We could not find this payment in our bank. Please check the reference number, or message us on WhatsApp and we will help.',
      [['Pay again', payLink(), ''], ['WhatsApp us', siteWa('Hi '.SITE_NAME.', about my payment of '.rs($p['amount']).' (ref '.$p['utr'].')'), '#25d366']]);
  }
  out(['ok' => 1]);

case 'invCfgGet': // Super Admin: the invoice details
  needSuper();
  out(invCfg());

case 'invCfgSave':
  needSuper();
  $t = fn($k, $n) => trim(mb_substr(str_replace("\r", '', strip_tags((string)($in[$k] ?? ''))), 0, $n));
  $g = strtoupper(preg_replace('/\s+/', '', $t('gstin', 20)));
  if($g !== '' && !preg_match('/^\d{2}[A-Z0-9]{13}$/', $g)) fail('GSTIN looks wrong - it has 15 letters and numbers, like 07ABCDE1234F1Z5');
  $em = $t('email', 190);
  if($em !== '' && !filter_var($em, FILTER_VALIDATE_EMAIL)) fail('Email looks wrong');
  $n = ['name' => $t('name', 100), 'address' => $t('address', 400), 'phone' => $t('phone', 40), 'email' => $em, 'gstin' => $g,
        'gstPct' => $g === '' ? 0 : max(0, min(28, (float)($in['gstPct'] ?? 18))), 'note' => $t('note', 300)];
  db()->prepare("REPLACE INTO settings VALUES('invoice', ?)")->execute([json_encode($n, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)]);
  logAct('login', 'Invoice details changed by '.($_SESSION['email'] ?? 'Super Admin'));
  out(['ok' => 1]);

case 'invoice': // a printable invoice of a received payment: Super Admin any, a customer only for their own card
  needAdmin();
  [$p, $c] = invoiceFor($_GET['id'] ?? 0);
  header('Content-Type: text/html; charset=utf-8'); header('X-Robots-Tag: noindex'); header('Cache-Control: no-store');
  if(!$p){ http_response_code(404); exit('Invoice not found'); }
  $d = $c ? (json_decode($c['data'], true) ?: []) : [];
  echo invoiceHtml($p, $c, false, [csrf(), isSuper() ? ($p['email'] ?: ($d['email'] ?? '')) : (string)($_SESSION['email'] ?? ''), !isSuper()]);
  exit;

case 'invList': // the Invoices page: every received payment (Super Admin) or those of the customer's own cards, 30 a page
  needAdmin();
  $pg = max(1, (int)($_GET['p'] ?? 1));
  $W = "p.status IN ('verified','paid')".(isSuper() ? '' : ' AND c.owner='.(int)$_SESSION['admin']);
  $q = db()->query("SELECT p.*, c.slug, c.data cdata FROM payments p LEFT JOIN cards c ON c.id=p.card_id WHERE $W ORDER BY p.id DESC LIMIT 31 OFFSET ".(($pg - 1) * 30));
  $rows = $q->fetchAll();
  $items = array_map(function($p){ $d = json_decode($p['cdata'] ?? '', true) ?: [];
    return ['id' => (int)$p['id'], 'no' => invNo($p), 'date' => $p['created'], 'name' => $p['name'] ?: ($d['name'] ?? ''), 'business' => $p['business'] ?: ($d['business'] ?? ''),
      'email' => $p['email'] ?: ($d['email'] ?? ''), 'amount' => (int)$p['amount'], 'method' => $p['method'], 'slug' => (string)($p['slug'] ?? '')]; }, array_slice($rows, 0, 30));
  out(['items' => $items, 'more' => count($rows) > 30, 'me' => (string)($_SESSION['email'] ?? '')]);

case 'invMail': // email an invoice: Super Admin to any address (default the customer's), a customer only to their own login email
  needAdmin();
  throttle('invMail', 30);
  [$p, $c] = invoiceFor($in['id'] ?? 0);
  if(!$p) fail('Invoice not found', 404);
  $d = $c ? (json_decode($c['data'], true) ?: []) : [];
  $to = strtolower(trim((string)($in['to'] ?? '')));
  if(!isSuper()) $to = strtolower((string)($_SESSION['email'] ?? ''));
  elseif($to === '') $to = strtolower($p['email'] ?: ($d['email'] ?? ''));
  if(!filter_var($to, FILTER_VALIDATE_EMAIL)) fail('Please enter a valid email address');
  if(!sendMail($to, 'Invoice '.invNo($p).' - '.invCfg()['name'], invoiceHtml($p, $c, true))) fail('Could not send the email right now. Please try again later.', 503);
  logAct('payment', 'Invoice '.invNo($p).' emailed to '.$to.' by '.($_SESSION['email'] ?? 'admin'), $p['card_id'] ? (int)$p['card_id'] : null, (int)$p['id']);
  out(['ok' => 1, 'to' => $to]);

case 'payCfgGet': // Super Admin: settings, the secret only as "saved"
  needSuper();
  $c = payCfg();
  out(['price' => $c['price'], 'upi' => $c['upi'], 'payee' => $c['payee'], 'bank' => $c['bank'], 'rzpKey' => $c['rzpKey'], 'hasSecret' => $c['rzpSecret'] !== '', 'festOffer' => !$c['noFestOffer']]);

case 'payCfgSave':
  needSuper();
  $c = payCfg();
  $upi = trim((string)($in['upi'] ?? ''));
  if($upi !== '' && !preg_match('/^[\w.\-]{2,64}@[A-Za-z][\w.\-]{1,40}$/', $upi)) fail('UPI ID looks wrong (example: yourname@okhdfcbank)');
  $key = trim((string)($in['rzpKey'] ?? ''));
  if($key !== '' && !preg_match('/^rzp_(live|test)_\w{6,40}$/', $key)) fail('Razorpay Key ID starts with rzp_live_ or rzp_test_');
  $sec = trim((string)($in['rzpSecret'] ?? ''));
  $n = ['price' => max(1, min(100000, (int)($in['price'] ?? 899))), 'upi' => $upi, 'payee' => trim(mb_substr((string)($in['payee'] ?? ''), 0, 60)),
        'bank' => trim(mb_substr(str_replace("\r", '', strip_tags((string)($in['bank'] ?? ''))), 0, 400)),
        'rzpKey' => $key, 'rzpSecret' => $key === '' ? '' : ($sec !== '' ? mb_substr($sec, 0, 80) : $c['rzpSecret']), 'noFestOffer' => empty($in['festOffer'])];
  db()->prepare("REPLACE INTO settings VALUES('pay', ?)")->execute([json_encode($n, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)]);
  logAct('login', 'Payment settings changed by '.($_SESSION['email'] ?? 'Super Admin'));
  out(['ok' => 1]);

case 'seoGet': // Admin -> SEO: the settings in use + the defaults (shown as placeholders)
  needSuper();
  $paths = array_map(fn($p) => origin().basePath().$p[0], SEO_PAGES);
  out(['seo' => seoSettings(), 'defaults' => seoDefaults(), 'urls' => $paths, 'site' => origin().basePath(), 'ogUrl' => seoSettings()['ogImage'] ? origin().basePath().'uploads/'.seoSettings()['ogImage'] : '']);

case 'seoSave':
  needSuper();
  $o = seoClean(json_decode($_POST['seo'] ?? '', true) ?: []);
  $old = seoSettings()['ogImage'];
  if(!empty($_FILES['ogImage']) && $_FILES['ogImage']['error'] !== UPLOAD_ERR_NO_FILE) $o['ogImage'] = uploadOne($_FILES['ogImage']);
  if($old && $old !== $o['ogImage']) delFile($old);
  db()->prepare("REPLACE INTO settings VALUES('seo', ?)")->execute([json_encode($o, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)]);
  out(['ok' => 1]);

case 'password': // own password
  needAdmin();
  throttle('password', 10);
  $q = db()->prepare('SELECT pass_hash FROM admins WHERE id=?'); $q->execute([$_SESSION['admin']]);
  if(!password_verify((string)($in['cp'] ?? ''), (string)$q->fetchColumn())) fail('Your current password is not right');
  if(strlen((string)($in['np'] ?? '')) < 8) fail('Password must be at least 8 characters');
  db()->prepare('UPDATE admins SET pass_hash=? WHERE id=?')->execute([password_hash($in['np'], PASSWORD_DEFAULT), $_SESSION['admin']]);
  db()->prepare('DELETE FROM admin_tokens WHERE admin_id=? AND sel<>?')->execute([$_SESSION['admin'], (string)($_SESSION['rem'] ?? '')]); // other devices log out
  out(['ok' => 1]);

// ---------- Super Admin: team ----------
case 'team':
  needSuper();
  $rows = db()->query('SELECT a.id, email, name, role, active, last_login, a.created, pass_hash <> \'\' has_pw, (SELECT COUNT(*) FROM cards c WHERE c.owner=a.id) cards FROM admins a ORDER BY role DESC, a.id')->fetchAll();
  foreach($rows as &$r){ $r['id'] = (int)$r['id']; $r['active'] = (int)$r['active']; $r['cards'] = (int)$r['cards']; $r['hasPw'] = (bool)$r['has_pw']; unset($r['has_pw']); }
  out(['items' => $rows, 'me' => (int)$_SESSION['admin']]);

case 'teamSave': // add / edit a login: email, name, role, active, password (needed for a new login; empty = keep)
  needSuper();
  $id = (int)($in['id'] ?? 0);
  $email = strtolower(trim((string)($in['email'] ?? '')));
  if(!filter_var($email, FILTER_VALIDATE_EMAIL)) fail('Enter a valid email.');
  $role = ($in['role'] ?? '') === 'superadmin' ? 'superadmin' : 'admin';
  $active = empty($in['active']) ? 0 : 1;
  if($id === (int)$_SESSION['admin'] && ($role !== 'superadmin' || !$active)) fail('You cannot remove your own Super Admin access.');
  $name = mb_substr(trim((string)($in['name'] ?? '')), 0, 80);
  $pw = (string)($in['password'] ?? '');
  if($pw !== '' && strlen($pw) < 8) fail('Password must be at least 8 characters.');
  if($id){
    db()->prepare('UPDATE admins SET email=?, name=?, role=?, active=? WHERE id=?')->execute([$email, $name, $role, $active, $id]);
  } else {
    if($pw === '') fail('Set a password for the new login.');
    db()->prepare('INSERT INTO admins(email, name, role, active) VALUES(?,?,?,?)')->execute([$email, $name, $role, $active]);
    $id = (int)db()->lastInsertId();
  }
  if($pw !== '') db()->prepare('UPDATE admins SET pass_hash=? WHERE id=?')->execute([password_hash($pw, PASSWORD_DEFAULT), $id]);
  if(($pw !== '' || !$active) && $id !== (int)$_SESSION['admin']) db()->prepare('DELETE FROM admin_tokens WHERE admin_id=?')->execute([$id]);
  logAct('login', 'Team: '.$email.' saved as '.$role.($active ? '' : ' (blocked)').' by '.($_SESSION['email'] ?? ''));
  out(['ok' => 1, 'id' => $id]);

case 'teamDelete':
  needSuper();
  $id = (int)($in['id'] ?? 0);
  if($id === (int)$_SESSION['admin']) fail('You cannot delete yourself.');
  $q = db()->prepare('SELECT email FROM admins WHERE id=?'); $q->execute([$id]);
  if($em = $q->fetchColumn()){ db()->prepare('DELETE FROM admins WHERE id=?')->execute([$id]); db()->prepare('DELETE FROM admin_tokens WHERE admin_id=?')->execute([$id]); db()->prepare('UPDATE cards SET owner=0 WHERE owner=?')->execute([$id]); logAct('login', 'Team: '.$em.' removed by '.($_SESSION['email'] ?? '')); }
  out(['ok' => 1]);

// ---------- Super Admin: Claude Help ----------
case 'chList':
  needSuper();
  // newest first, 10 a page: a long list of old queries with screenshots made the page slow
  $per = 10; $page = max(1, (int)($_GET['p'] ?? 1));
  $total = (int)db()->query('SELECT COUNT(*) FROM claude_help')->fetchColumn();
  $page = min($page, max(1, (int)ceil($total / $per)));
  $rows = db()->query('SELECT * FROM claude_help ORDER BY id DESC LIMIT '.$per.' OFFSET '.(($page - 1) * $per))->fetchAll();
  $counts = array_map('intval', db()->query('SELECT status, COUNT(*) FROM claude_help GROUP BY status')->fetchAll(PDO::FETCH_KEY_PAIR));
  out(['items' => array_map('chOut', $rows), 'counts' => $counts, 'total' => $total, 'page' => $page, 'pages' => max(1, (int)ceil($total / $per))]);

case 'chAdd': // multipart: title, body, priority, page, files[]
  needSuper();
  throttle('chAdd', 60);
  $title = mb_substr(trim((string)($_POST['title'] ?? '')), 0, 160);
  $body = mb_substr(trim((string)($_POST['body'] ?? '')), 0, 8000);
  if($body === '') fail('Please write what you want.');
  if($title === '') { $first = trim(strtok($body, "\n")); $title = mb_strlen($first) > 70 ? rtrim(mb_substr($first, 0, 67)).'...' : $first; } // no title given: use the first line
  $pri = in_array($_POST['priority'] ?? '', ['urgent', 'normal', 'low']) ? $_POST['priority'] : 'normal';
  $files = chFiles();
  db()->prepare('INSERT INTO claude_help(title, body, page_url, priority, files, claude_note, created_by, created_at) VALUES(?,?,?,?,?,\'\',?,?)')
    ->execute([$title, $body, mb_substr(trim((string)($_POST['page'] ?? '')), 0, 255), $pri, json_encode($files), (int)$_SESSION['admin'], time()]);
  $id = (int)db()->lastInsertId();
  logAct('claude', '#'.$id.' '.$title);
  out(['ok' => 1, 'id' => $id]);

case 'chReply': // a follow-up on a query: added under it and the query opens again
  needSuper();
  $id = (int)($_POST['id'] ?? 0);
  $text = mb_substr(trim((string)($_POST['text'] ?? '')), 0, 4000);
  if($text === '') fail('Write your reply.');
  $q = db()->prepare('SELECT * FROM claude_help WHERE id=?'); $q->execute([$id]);
  $r = $q->fetch() ?: fail('Not found', 404);
  $files = array_merge(json_decode((string)$r['files'], true) ?: [], chFiles());
  // keep the talk in order: Claude's last answer moves into the thread, then the reply
  $note = trim((string)$r['claude_note']); $noteAt = date('d M Y, h:i A', (int)($r['updated_at'] ?: time()));
  if(preg_match('/^\[([^\]\n]{5,40})\]\s*/', $note, $m)){ $noteAt = $m[1]; $note = trim(substr($note, strlen($m[0]))); }
  $add = ($note !== '' ? "\n\n--- Claude ".$noteAt." ---\n".$note : '')."\n\n--- Reply ".date('d M Y, h:i A')." ---\n".$text;
  db()->prepare("UPDATE claude_help SET body=CONCAT(body, ?), files=?, claude_note='', status='open', updated_at=? WHERE id=?")
    ->execute([$add, json_encode($files), time(), $id]);
  logAct('claude', '#'.$id.' reply: '.mb_substr($text, 0, 80));
  out(['ok' => 1]);

case 'chStatus': // the Super Admin closes a query (or opens it again)
  needSuper();
  $st = in_array($in['status'] ?? '', ['open', 'closed']) ? $in['status'] : fail('Bad status');
  db()->prepare('UPDATE claude_help SET status=?, updated_at=? WHERE id=?')->execute([$st, time(), (int)($in['id'] ?? 0)]);
  out(['ok' => 1]);

case 'chDelete': // the Super Admin removes a query and its files
  needSuper();
  $q = db()->prepare('SELECT files FROM claude_help WHERE id=?'); $q->execute([(int)($in['id'] ?? 0)]);
  if(($fl = $q->fetchColumn()) !== false) foreach(json_decode((string)$fl, true) ?: [] as $x)
    if(preg_match('/^[a-f0-9]{20}\.(jpg|png|webp|pdf)$/', $x['file'] ?? '')) { @unlink(CH_DIR.$x['file']); @unlink(CH_DIR.'thumbs/'.pathinfo($x['file'], PATHINFO_FILENAME).'.jpg'); }
  db()->prepare('DELETE FROM claude_help WHERE id=?')->execute([(int)($in['id'] ?? 0)]);
  out(['ok' => 1]);

case 'chFile': // an attached file, only for the Super Admin
  needSuper();
  $f = (string)($_GET['f'] ?? '');
  if(!preg_match('/^[a-f0-9]{20}\.(jpg|png|webp|pdf)$/', $f, $m) || !is_file(CH_DIR.$f)) fail('Not found', 404);
  session_write_close(); // let the other pictures load at the same time
  $path = CH_DIR.$f; $type = ['jpg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp', 'pdf' => 'application/pdf'][$m[1]];
  if(!empty($_GET['t']) && $m[1] !== 'pdf' && ($th = chThumb($path))){ $path = $th; $type = 'image/jpeg'; } // small picture for the list
  header('Content-Type: '.$type);
  header('Cache-Control: private, max-age=86400');
  header('Content-Length: '.filesize($path));
  readfile($path);
  exit;

case 'invite': // admin: the private link the owner uses to fill in their card (made once per card)
  needAdmin();
  $c = ownCard($in['id'] ?? 0);
  $t = $c['invite'] ?: bin2hex(random_bytes(16));
  if(!$c['invite']) db()->prepare('UPDATE cards SET invite=? WHERE id=?')->execute([$t, $c['id']]);
  $d = json_decode($c['data'], true) ?: [];
  out(['link' => origin().basePath().'fill/'.$t, 'phone' => preg_replace('/\D/', '', ($d['whatsapp'] ?? '') ?: ($d['phone'] ?? ''))]);

case 'csv':
  needSuper();
  $cols = ['name','title','business','phone','whatsapp','email','website','address','theme'];
  header('Content-Type: text/csv; charset=utf-8');
  header('Content-Disposition: attachment; filename=cards.csv');
  $o = fopen('php://output', 'w');
  fputcsv($o, array_merge(['id','slug','status','views','created','url'], $cols));
  foreach(db()->query('SELECT * FROM cards ORDER BY id') as $r){
    $c = cardOut($r);
    fputcsv($o, array_merge([$c['id'], $c['slug'], $c['status'], $c['views'], $c['created'], $c['url']], array_map(fn($k) => $c[$k] ?? '', $cols)));
  }
  exit;

default:
  fail('Unknown request', 404);
}
} catch(Throwable $e){
  error_log('[visiting api] '.$e->getMessage().' in '.$e->getFile().':'.$e->getLine());
  if($e instanceof PDOException && ($e->errorInfo[0] ?? '') === '23000') fail('Someone else just saved this at the same moment. Please try again.', 409);
  fail('Something went wrong on our side. Please try again.', 500);
}
