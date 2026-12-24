<?php
// Blog helpers shared by the API (admin editor), blog.php (public pages) and index.php (sitemap, home page).

function postUrl($slug){ return origin().basePath().'blog/'.$slug; }

// minutes to read (about 200 words a minute)
function readMinutes($html){ return max(1, (int)round(str_word_count(strip_tags($html)) / 200)); }

// keeps only simple formatting from the editor: headings, paragraphs, lists, bold/italic, links, images, quotes
function cleanHtml($html){
  $allow = ['p' => [], 'h2' => [], 'h3' => [], 'h4' => [], 'strong' => [], 'b' => [], 'em' => [], 'i' => [], 'u' => [], 'ul' => [], 'ol' => [], 'li' => [],
            'a' => ['href'], 'img' => ['src', 'alt'], 'blockquote' => [], 'br' => [], 'hr' => [], 'figure' => [], 'figcaption' => []];
  $doc = new DOMDocument();
  libxml_use_internal_errors(true);
  $doc->loadHTML('<?xml encoding="utf-8"?><div id="x">'.$html.'</div>', LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD);
  libxml_clear_errors();
  $root = $doc->getElementById('x');
  if(!$root) return '';
  $walk = function($node) use (&$walk, $allow, $doc){
    foreach(iterator_to_array($node->childNodes) as $n){
      if($n->nodeType === XML_COMMENT_NODE){ $node->removeChild($n); continue; }
      if($n->nodeType !== XML_ELEMENT_NODE) continue;
      $tag = strtolower($n->nodeName);
      if(in_array($tag, ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'svg', 'math'])){ $node->removeChild($n); continue; }
      if($tag === 'div' || $tag === 'span' || $tag === 'font' || !isset($allow[$tag])){ // unknown wrapper: keep its content
        $walk($n);
        while($n->firstChild) $node->insertBefore($n->firstChild, $n);
        $node->removeChild($n);
        continue;
      }
      foreach(iterator_to_array($n->attributes) as $a) if(!in_array($a->name, $allow[$tag])) $n->removeAttribute($a->name);
      if($tag === 'a'){
        $h = trim($n->getAttribute('href'));
        if(!preg_match('#^(https?://|/|\.\./|\#|mailto:|tel:)#i', $h)) $n->removeAttribute('href');
        // links to other websites: no referrer details sent
        elseif(preg_match('#^https?://#i', $h) && (!($host = $_SERVER['HTTP_HOST'] ?? '') || stripos($h, $host) === false)){ $n->setAttribute('rel', 'noopener'); }
      }
      if($tag === 'img'){
        if(!preg_match('#^(https://|/)#i', trim($n->getAttribute('src')))){ $node->removeChild($n); continue; }
        $n->setAttribute('loading', 'lazy');
      }
      $walk($n);
    }
  };
  $walk($root);
  $out = '';
  foreach($root->childNodes as $n) $out .= $doc->saveHTML($n);
  return trim(preg_replace('#(<p>(\s|&nbsp;|<br>)*</p>)+#', '', $out));
}

// published posts for lists: newest first
function latestPosts($limit, $offset = 0, $cat = ''){
  $q = db()->prepare("SELECT id, slug, title, excerpt, cover, category, published, body FROM posts WHERE status='published' AND published <= NOW()".($cat !== '' ? ' AND category=?' : '')
    ." ORDER BY published DESC, id DESC LIMIT ".(int)$limit." OFFSET ".(int)$offset);
  $q->execute($cat !== '' ? [$cat] : []);
  return array_map(fn($p) => ['slug' => $p['slug'], 'title' => $p['title'], 'excerpt' => $p['excerpt'] ?: mb_substr(trim(preg_replace('/\s+/', ' ', strip_tags($p['body']))), 0, 160),
    'cover' => $p['cover'], 'category' => $p['category'], 'published' => $p['published'], 'minutes' => readMinutes($p['body'])], $q->fetchAll());
}
