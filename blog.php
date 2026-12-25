<?php
// Public blog: /blog (list; ?c=category, ?p=page), /blog/<slug> (one post) and /blog/feed.xml (RSS).
// Plain server pages: fast, and everything is in the HTML for Google. Posts are written in Admin -> Blog;
// a post with a future publish date stays hidden until that date (scheduled).
require __DIR__.'/api/config.php';
const BLOG_CSS = <<<'CSS'
.pc{display:flex;flex-direction:column;background:#fff;border:1px solid var(--line);border-radius:18px;overflow:hidden;text-decoration:none;color:inherit;transition:transform .25s,box-shadow .25s}
.pc:hover{transform:translateY(-4px);box-shadow:0 16px 34px rgba(60,40,10,.12)}
.pc>img,.pc-ph{width:100%;height:auto;aspect-ratio:16/9;object-fit:cover;display:grid;place-items:center;background:linear-gradient(135deg,#2a2318,#1c1710)}
.pc-ph img{width:34%;height:auto;filter:drop-shadow(0 6px 14px rgba(0,0,0,.4))}
.pc-in{display:flex;flex-direction:column;gap:6px;padding:16px 18px 18px}
.pc em{font-style:normal;font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--gold)}
.pc b{font-size:19px;line-height:1.35;color:var(--ink)}
.pc span>span{color:var(--muted);font-size:14.5px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.pc small{color:var(--muted);font-size:12.5px;margin-top:4px}
.pager{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;padding-bottom:40px}
.pager a,.pager span{padding:8px 14px;border-radius:10px;border:1px solid var(--line);background:#fff;text-decoration:none;color:var(--txt);font-weight:600}
.pager span{background:var(--ink);color:#fff}
article{max-width:760px;margin:0 auto;padding-bottom:20px}
.meta{color:var(--muted);font-size:14px;margin-bottom:18px}
.cover{width:100%;height:auto;border-radius:18px;margin:6px 0 22px;aspect-ratio:16/9;object-fit:cover}
.body{font-size:17px;line-height:1.8}
.body h2{font-size:26px;line-height:1.3;color:var(--ink);margin:34px 0 10px}
.body h3{font-size:21px;color:var(--ink);margin:26px 0 8px}
.body img{border-radius:14px;height:auto}
.body blockquote{margin:22px 0;padding:14px 18px;border-left:4px solid var(--gold);background:var(--soft);border-radius:0 12px 12px 0;font-style:italic}
.body li{margin:6px 0}
.draft{background:#fff1dc;color:#8a4b00;padding:10px 14px;border-radius:12px;font-size:14px;margin-top:16px}
.share{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:28px 0;padding-top:18px;border-top:1px solid var(--line)}
.share b{margin-right:4px;color:var(--ink)}
.share a,.share button{padding:8px 14px;border-radius:999px;border:1px solid var(--line);background:#fff;color:var(--txt);text-decoration:none;font:inherit;font-size:13.5px;font-weight:600;cursor:pointer}
@media (max-width:600px){.body{font-size:16.5px}}
.kicker{display:inline-block;font-size:12px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:var(--gold)}
.blog-hero{display:grid;gap:6px;margin:6px 0 18px}
.blog-hero h1{margin:0}
.blog-hero p{margin:0;color:var(--muted);font-size:17px;max-width:720px}
.feat{display:grid;grid-template-columns:1.15fr 1fr;margin:8px 0 26px;background:#fff;border:1px solid var(--line);border-radius:22px;overflow:hidden;text-decoration:none;color:inherit;box-shadow:0 14px 36px rgba(60,40,10,.08)}
.feat>img{width:100%;height:100%;aspect-ratio:16/9;object-fit:cover;display:block}
.feat-in{display:flex;flex-direction:column;justify-content:center;gap:10px;padding:26px 28px}
.feat-in em{font-style:normal;font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--gold)}
.feat-in b{font-family:Cinzel,Georgia,serif;font-size:clamp(22px,2.6vw,30px);line-height:1.25;color:var(--ink)}
.feat-in>span{color:var(--muted);font-size:15.5px;line-height:1.6}
.feat-in small{color:var(--muted);font-size:13px}
.feat-in .feat-go{align-self:flex-start;margin-top:6px;padding:10px 18px;border-radius:99px;background:var(--grad);color:#fff;font-weight:700;font-size:14px}
@media (max-width:820px){.feat{grid-template-columns:1fr}.feat-in{padding:18px 18px 22px}}
.toc{margin:4px 0 24px;padding:16px 20px;border-radius:16px;background:#fbf6ea;border:1px solid var(--line)}
.toc b{display:block;margin-bottom:6px;color:var(--ink);font-size:15px}
.toc ol{margin:0;padding-left:20px}
.toc li{margin:4px 0;font-size:15px}
.toc a{color:var(--txt);text-decoration:none}.toc a:hover{color:var(--gold);text-decoration:underline}
.body h2{scroll-margin-top:84px}
.author{display:flex;gap:14px;align-items:center;margin:26px 0 6px;padding:16px 18px;border-radius:16px;background:#fff;border:1px solid var(--line)}
.author img{width:54px;height:54px;border-radius:14px;object-fit:contain;background:#fbf6ea;flex:none}
.author b{display:block;color:var(--ink)}
.author p{margin:2px 0 0;color:var(--muted);font-size:14px;line-height:1.55}
CSS;
$base = basePath();
$site = origin().$base;
$seo = seoSettings();
$e = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES);
$path = trim(rawurldecode(substr(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH), strlen($base) - 1)), '/');
$date = fn($d) => $d ? date('j M Y', strtotime($d)) : '';
$img = fn($f) => $f ? $site.'uploads/'.$f : '';

if($path === 'blog/feed.xml'){
  header('Content-Type: application/rss+xml; charset=utf-8');
  echo '<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>'.$e(SITE_NAME.' Blog').'</title><link>'.$e($site.'blog').'</link>'
    .'<description>'.$e($seo['pages']['blog']['description']).'</description>';
  foreach(latestPosts(30) as $p) echo '<item><title>'.$e($p['title']).'</title><link>'.$e(postUrl($p['slug'])).'</link><guid>'.$e(postUrl($p['slug'])).'</guid>'
    .'<pubDate>'.date(DATE_RSS, strtotime($p['published'])).'</pubDate><description>'.$e($p['excerpt']).'</description></item>';
  echo '</channel></rss>';
  exit;
}

$admin = !empty($_SESSION['admin']) && ($_SESSION['role'] ?? '') === 'superadmin'; // drafts: only the Super Admin (the blog is theirs)
$slug = preg_match('#^blog/([a-z0-9-]+)$#', $path, $m) ? $m[1] : '';
$post = null;
$missing = $path !== 'blog' && !$slug;
if($slug){
  $q = db()->prepare('SELECT * FROM posts WHERE slug=?'.($admin ? '' : " AND status='published' AND published <= NOW()")); $q->execute([$slug]);
  $post = $q->fetch() ?: null;
  if(!$post) $missing = true;
  elseif(!$admin) db()->prepare('UPDATE posts SET views=views+1 WHERE id=?')->execute([$post['id']]);
}
if($missing) http_response_code(404);
$live = $post && $post['status'] === 'published' && strtotime($post['published']) <= time();

$crumbs = [['Home', $site], ['Blog', $site.'blog']];
$ld = [];
if($post){
  $title = $post['seoTitle'] ?: $post['title'].' | '.SITE_NAME;
  $desc = $post['seoDesc'] ?: ($post['excerpt'] ?: mb_substr(trim(preg_replace('/\s+/', ' ', strip_tags($post['body']))), 0, 158));
  $canon = postUrl($post['slug']);
  $share = $img($post['cover']) ?: ($seo['ogImage'] ? $img($seo['ogImage']) : $site.'dist/brand/app-icon.png');
  if($post['category']) $crumbs[] = [$post['category'], $site.'blog?c='.rawurlencode($post['category'])];
  $crumbs[] = [$post['title'], $canon];
  $ld[] = array_filter(['@context' => 'https://schema.org', '@type' => 'BlogPosting', 'headline' => $post['title'], 'description' => $desc, 'image' => $share ?: null,
    'datePublished' => $post['published'] ? date('c', strtotime($post['published'])) : null, 'dateModified' => date('c', strtotime($post['updated'])),
    'mainEntityOfPage' => $canon, 'keywords' => $post['tags'] ?: null, 'articleSection' => $post['category'] ?: null,
    'author' => ['@type' => 'Organization', 'name' => SITE_NAME.' team', 'url' => $site.'about-us'],
    'wordCount' => str_word_count(strip_tags($post['body'])), 'inLanguage' => 'en-IN',
    'publisher' => ['@type' => 'Organization', 'name' => SITE_NAME, 'logo' => ['@type' => 'ImageObject', 'url' => $site.'dist/brand/app-icon.png']]]);
  $rel = db()->prepare("SELECT slug FROM posts WHERE status='published' AND published <= NOW() AND id<>? ORDER BY (category=?) DESC, published DESC LIMIT 3");
  $rel->execute([$post['id'], $post['category']]);
  $relSlugs = $rel->fetchAll(PDO::FETCH_COLUMN);
  // ids on the section headings (for the table of contents and links to a section)
  $toc = []; $used = [];
  $body = preg_replace_callback('#<h2([^>]*)>(.*?)</h2>#is', function($m) use (&$toc, &$used){
    $text = trim(html_entity_decode(strip_tags($m[2]), ENT_QUOTES));
    $id = trim(preg_replace('/[^a-z0-9]+/', '-', strtolower($text)), '-') ?: 'section';
    for($i = 2, $b = $id; isset($used[$id]); $i++) $id = $b.'-'.$i;
    $used[$id] = 1; $toc[] = [$id, $text];
    return stripos($m[1], 'id=') !== false ? $m[0] : '<h2 id="'.$id.'"'.$m[1].'>'.$m[2].'</h2>';
  }, $post['body']);
  // questions under a "Frequently asked questions" heading (<h3>question</h3><p>answer</p>) -> FAQ rich result
  $faq = [];
  if(preg_match('#<h2[^>]*>[^<]*(frequently asked|faq)[^<]*</h2>(.*?)(?=<h2|$)#is', $body, $fm)){
    preg_match_all('#<h3[^>]*>(.*?)</h3>\s*<p>(.*?)</p>#is', $fm[2], $qa, PREG_SET_ORDER);
    foreach($qa as $x) $faq[] = ['@type' => 'Question', 'name' => trim(html_entity_decode(strip_tags($x[1]), ENT_QUOTES)),
      'acceptedAnswer' => ['@type' => 'Answer', 'text' => trim(html_entity_decode(strip_tags($x[2]), ENT_QUOTES))]];
  }
  if($faq) $ld[] = ['@context' => 'https://schema.org', '@type' => 'FAQPage', 'mainEntity' => $faq];
  $related = array_values(array_filter(latestPosts(60), fn($p) => in_array($p['slug'], $relSlugs)));
} else {
  $cat = trim((string)($_GET['c'] ?? ''));
  $per = 12;
  $cnt = db()->prepare("SELECT COUNT(*) FROM posts WHERE status='published' AND published <= NOW()".($cat !== '' ? ' AND category=?' : '')); $cnt->execute($cat !== '' ? [$cat] : []);
  $pages = max(1, (int)ceil($cnt->fetchColumn() / $per));
  $pg = min(max(1, (int)($_GET['p'] ?? 1)), $pages);
  $posts = latestPosts($per, ($pg - 1) * $per, $cat);
  $cats = db()->query("SELECT category, COUNT(*) n FROM posts WHERE status='published' AND published <= NOW() AND category<>'' GROUP BY category ORDER BY n DESC")->fetchAll(PDO::FETCH_KEY_PAIR);
  if($cat !== '' && !isset($cats[$cat])){ http_response_code(404); $missing = true; } // made-up ?c= values are not pages
  $pgSeo = $seo['pages']['blog'];
  $title = $missing ? 'Post not found | '.SITE_NAME : ($cat !== '' ? "$cat - ".$pgSeo['title'] : $pgSeo['title']).($pg > 1 ? " - Page $pg" : '');
  $desc = $pgSeo['description'];
  $canon = $site.'blog'.($cat !== '' ? '?c='.rawurlencode($cat).($pg > 1 ? "&p=$pg" : '') : ($pg > 1 ? "?p=$pg" : ''));
  $share = $seo['ogImage'] ? $img($seo['ogImage']) : $site.'dist/brand/app-icon.png';
  if($cat !== '') $crumbs[] = [$cat, $canon];
  $ld[] = ['@context' => 'https://schema.org', '@type' => 'Blog', 'name' => SITE_NAME.' Blog', 'url' => $site.'blog', 'description' => $desc];
}
$ld[] = crumbsLd($crumbs);
$card = fn($p) => '<a class="pc" href="'.$e(postUrl($p['slug'])).'">'
  .($p['cover'] ? '<img src="'.$e($img($p['cover'])).'" alt="'.$e($p['title']).'" width="1200" height="675" loading="lazy">' : '<span class="pc-ph"><img src="'.$e($base).'dist/brand/emblem-md.webp" alt="" loading="lazy"></span>')
  .'<span class="pc-in">'.($p['category'] ? '<em>'.$e($p['category']).'</em>' : '').'<b>'.$e($p['title']).'</b><span>'.$e($p['excerpt']).'</span>'
  .'<small>'.$e($date($p['published'])).' · '.$p['minutes'].' min read</small></span></a>';

siteHead(['title' => $title, 'desc' => $desc, 'canonical' => $missing ? '' : $canon, 'image' => $share, 'type' => $post ? 'article' : 'website',
  'ogTitle' => $post ? $post['title'] : $title, 'keywords' => $post['tags'] ?? '', 'noindex' => $missing || ($post && !$live), 'ld' => $ld,
  'extra' => '<link rel="alternate" type="application/rss+xml" title="'.$e(SITE_NAME).' Blog" href="'.$e($site).'blog/feed.xml">'
    .($post && $post['published'] ? '<meta property="article:published_time" content="'.$e(date('c', strtotime($post['published']))).'">' : '')
    .'<style>'.BLOG_CSS.'</style>']);
siteHeader();
?>
<main class="wrap">
<?php siteCrumbs($crumbs, (bool)$post) ?>
<?php if($post): ?>
  <article>
    <?php if(!$live): ?><p class="draft"><?= $post['status'] === 'published' ? 'Scheduled for '.$e($date($post['published'])).' - only you (admin) can see it until then.' : 'Draft preview - only you (admin) can see this. Publish it from Admin → Blog.' ?></p><?php endif ?>
    <h1><?= $e($post['title']) ?></h1>
    <?php $upd = $post['published'] && strtotime($post['updated']) > strtotime($post['published']) + 86400 ? $post['updated'] : '' ?>
    <p class="meta"><?= $e(implode(' · ', array_filter([$post['category'], 'By '.SITE_NAME.' team', $date($post['published'] ?: $post['created']), $upd ? 'Updated '.$date($upd) : '', readMinutes($post['body']).' min read']))) ?></p>
    <?php if($post['cover']): ?><img class="cover" src="<?= $e($img($post['cover'])) ?>" alt="<?= $e($post['title']) ?>" width="1200" height="675" fetchpriority="high"><?php endif ?>
    <?php if(count($toc) >= 3): ?><nav class="toc" aria-label="In this article"><b>In this article</b><ol><?php foreach($toc as [$id, $t]) echo '<li><a href="#'.$e($id).'">'.$e($t).'</a></li>' ?></ol></nav><?php endif ?>
    <div class="body"><?= $body ?></div>
    <div class="author"><img src="<?= $e($base) ?>dist/brand/app-icon.png" alt="" width="54" height="54" loading="lazy"><div><b>Written by the <?= $e(SITE_NAME) ?> team</b>
      <p>We make NFC and QR digital visiting cards for shops, clinics, professionals and service businesses in India. <a href="<?= $e($site) ?>about-us">About us</a> · <a href="<?= $e($site) ?>customers">See real cards</a></p></div></div>
    <div class="share"><b>Share:</b>
      <a href="https://wa.me/?text=<?= rawurlencode($post['title'].' '.$canon) ?>" target="_blank" rel="noopener">WhatsApp</a>
      <a href="https://www.facebook.com/sharer/sharer.php?u=<?= rawurlencode($canon) ?>" target="_blank" rel="noopener">Facebook</a>
      <a href="https://twitter.com/intent/tweet?url=<?= rawurlencode($canon) ?>&text=<?= rawurlencode($post['title']) ?>" target="_blank" rel="noopener">X</a>
      <a href="https://www.linkedin.com/sharing/share-offsite/?url=<?= rawurlencode($canon) ?>" target="_blank" rel="noopener">LinkedIn</a>
      <button type="button" onclick="navigator.clipboard&&navigator.clipboard.writeText('<?= $e($canon) ?>').then(()=>{this.textContent='Copied'})">Copy link</button>
    </div>
    <div class="cta"><div><b>Get your digital visiting card</b><p>NFC + QR card with your own link - customers tap and save your details.</p></div>
      <a class="btn" href="<?= $e($site) ?>create-my-card">Create My Card</a></div>
  </article>
  <?php if($related): ?><section class="more"><h2 class="sec">Read next</h2><div class="grid"><?php foreach($related as $p) echo $card($p) ?></div></section><?php endif ?>

<?php elseif($missing): ?>
  <div class="empty"><h1>Post not found</h1><p>It may have been moved or removed.</p><p><a class="btn" href="<?= $e($site) ?>blog">See all posts</a></p></div>

<?php else: ?>
  <section class="blog-hero">
    <span class="kicker"><?= $e(SITE_NAME) ?> blog</span>
    <h1><?= $cat !== '' ? $e($cat) : 'Grow your business with a digital visiting card' ?></h1>
    <p><?= $e($desc) ?></p>
  </section>
  <?php if($cats): ?><nav class="chips" aria-label="Categories"><a href="<?= $e($site) ?>blog" class="<?= $cat === '' ? 'on' : '' ?>">All</a>
    <?php foreach($cats as $c => $n): ?><a href="<?= $e($site.'blog?c='.rawurlencode($c)) ?>" class="<?= $c === $cat ? 'on' : '' ?>"><?= $e($c) ?> (<?= $n ?>)</a><?php endforeach ?></nav><?php endif ?>
  <?php if($posts && $pg === 1 && $cat === '' && ($f = array_shift($posts))): ?>
    <a class="feat" href="<?= $e(postUrl($f['slug'])) ?>"><?= $f['cover'] ? '<img src="'.$e($img($f['cover'])).'" alt="'.$e($f['title']).'" width="1200" height="675">' : '<span class="pc-ph"><img src="'.$e($base).'dist/brand/emblem-md.webp" alt=""></span>' ?>
      <span class="feat-in"><?= $f['category'] ? '<em>'.$e($f['category']).'</em>' : '' ?><b><?= $e($f['title']) ?></b><span><?= $e($f['excerpt']) ?></span>
        <small><?= $e($date($f['published'])).' · '.$f['minutes'] ?> min read</small><span class="feat-go">Read the article →</span></span></a>
  <?php endif ?>
  <?php if($posts): ?><div class="grid"><?php foreach($posts as $p) echo $card($p) ?></div>
  <?php else: ?><p class="empty">No posts yet - come back soon.</p><?php endif ?>
  <?php if($pages > 1): ?><nav class="pager"><?php for($i = 1; $i <= $pages; $i++): $u = $site.'blog?'.http_build_query(array_filter(['c' => $cat, 'p' => $i > 1 ? $i : ''])); ?>
    <?= $i === $pg ? "<span>$i</span>" : '<a href="'.$e(rtrim($u, '?')).'">'.$i.'</a>' ?><?php endfor ?></nav><?php endif ?>
<?php endif ?>
</main>
<?php siteFooter();

