<?php // router for PHP's built-in server (does the same job as .htaccess)
$p = rawurldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH));
$q = ($s = parse_url($_SERVER['REQUEST_URI'], PHP_URL_QUERY)) ? "?$s" : '';
if(preg_match('#^/(frontend|setup|private|\.runtime)/#', $p) || preg_match('#^/uploads/.*\.(php|html?|svg|js)$#i', $p)){ http_response_code(403); return true; }
if(preg_match('#^(.*?)(/index)?\.php$#', $p, $m) && $p !== '/router.php'){ header('Location: '.($m[2] ? $m[1].'/' : $m[1]).$q, true, 301); return true; }
if(preg_match('#^/customers/?$#', $p)){ $_SERVER['SCRIPT_NAME'] = '/customers.php'; require __DIR__.'/customers.php'; return true; }
if(preg_match('#^/(how-it-works|about-us|contact-us|faq|privacy-policy|terms-and-conditions|refund-policy)$#', $p)){ $_SERVER['SCRIPT_NAME'] = '/pages.php'; require __DIR__.'/pages.php'; return true; }
if(preg_match('#^/blog(/.*)?$#', $p)){ $_SERVER['SCRIPT_NAME'] = '/blog.php'; require __DIR__.'/blog.php'; return true; }
if(preg_match('#^/cards(/.*)?$#', $p)){ $_SERVER['SCRIPT_NAME'] = '/cards.php'; require __DIR__.'/cards.php'; return true; }
if($p !== '/' && is_file(__DIR__.$p)) return false;
if(str_starts_with($p, '/api/')){ $_SERVER['SCRIPT_NAME'] = '/api/index.php'; require __DIR__.'/api/index.php'; return true; }
$_SERVER['SCRIPT_NAME'] = '/index.php';
require __DIR__.'/index.php';
