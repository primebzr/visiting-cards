<?php
/**
 * Claude Help - command line side (used by Claude over SSH). Not reachable from the web (setup/ is blocked).
 *
 *   php setup/claude-help.php count           number of open queries (0 = nothing to do)
 *   php setup/claude-help.php list            open + working queries, urgent first, with full details
 *   php setup/claude-help.php list all        every query
 *   php setup/claude-help.php show ID         one query in full
 *   php setup/claude-help.php status ID working|fixed|open|closed ["note for the Super Admin"]
 *   php setup/claude-help.php activity        what needs attention + important activity of the last 24 hours
 */
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
$_SERVER['SCRIPT_NAME'] = '/index.php';
require dirname(__DIR__) . '/api/config.php';

$args = array_slice($argv, 1);
$cmd = $args[0] ?? 'list';
$dir = realpath(dirname(__DIR__)) . '/private/claude-help';

function chPrint(array $r, $dir){
  echo str_repeat('=', 70), "\n";
  echo '#', $r['id'], '  [', strtoupper($r['status']), '] [', $r['priority'], ']  ', $r['title'], "\n";
  echo 'Added: ', date('Y-m-d H:i', (int)$r['created_at']), $r['page_url'] !== '' ? '   Page: ' . $r['page_url'] : '', "\n\n";
  echo $r['body'], "\n";
  $files = json_decode((string)$r['files'], true);
  if ($files) { echo "\nFiles:\n"; foreach ($files as $f) echo '  ', $dir, '/', $f['file'], '   (', $f['name'] ?? '', ")\n"; }
  if (trim((string)$r['claude_note']) !== '') echo "\nClaude note:\n", $r['claude_note'], "\n";
}

if ($cmd === 'count') {
  echo (int)db()->query("SELECT COUNT(*) FROM claude_help WHERE status IN ('open', 'working')")->fetchColumn(), "\n";
  exit;
}
if ($cmd === 'list') {
  $all = ($args[1] ?? '') === 'all';
  $rows = db()->query('SELECT * FROM claude_help ' . ($all ? '' : "WHERE status IN ('open', 'working') ") . "ORDER BY FIELD(priority, 'urgent', 'normal', 'low'), id")->fetchAll();
  if (!$rows) echo "No open queries.\n";
  foreach ($rows as $r) chPrint($r, $dir);
  exit;
}
if ($cmd === 'show') {
  $q = db()->prepare('SELECT * FROM claude_help WHERE id=?'); $q->execute([(int)($args[1] ?? 0)]);
  if (!$r = $q->fetch()) { fwrite(STDERR, "Not found.\n"); exit(1); }
  chPrint($r, $dir);
  exit;
}
if ($cmd === 'status') {
  $id = (int)($args[1] ?? 0); $st = (string)($args[2] ?? ''); $note = trim((string)($args[3] ?? ''));
  if ($id <= 0 || !in_array($st, ['open', 'working', 'fixed', 'closed'], true)) { fwrite(STDERR, "Usage: status ID working|fixed|open|closed [\"note\"]\n"); exit(1); }
  $q = db()->prepare('SELECT claude_note FROM claude_help WHERE id=?'); $q->execute([$id]);
  if (($old = $q->fetchColumn()) === false) { fwrite(STDERR, "Not found.\n"); exit(1); }
  $old = (string)$old;
  if ($note !== '') $old = ($old !== '' ? $old . "\n\n" : '') . '[' . date('d M Y, h:i A') . '] ' . $note;
  $now = time();
  db()->prepare('UPDATE claude_help SET status=?, claude_note=?, updated_at=?, fixed_at=IF(?=\'fixed\', ?, fixed_at) WHERE id=?')->execute([$st, $old, $now, $st, $now, $id]);
  echo "#$id -> $st\n";
  exit;
}
if ($cmd === 'activity') {
  $one = fn($sql) => (int)db()->query($sql)->fetchColumn();
  echo 'Open Claude Help queries: ', $one("SELECT COUNT(*) FROM claude_help WHERE status IN ('open', 'working')"), "\n";
  echo 'Card requests to handle:  ', $one("SELECT COUNT(*) FROM cards WHERE status IN ('request', 'pending')"), "\n";
  echo 'Reviews waiting:          ', $one("SELECT COUNT(*) FROM testimonials WHERE status='pending'"), "\n";
  echo 'Failed logins (24 h):     ', $one("SELECT COUNT(*) FROM activity WHERE type='login' AND text LIKE 'Failed login%' AND created > NOW() - INTERVAL 1 DAY"), "\n\n";
  foreach (db()->query("SELECT type, text, created FROM activity WHERE created > NOW() - INTERVAL 1 DAY AND type IN ('login', 'request', 'claude', 'review') ORDER BY id DESC LIMIT 30") as $a)
    echo substr($a['created'], 11, 5), '  ', str_pad($a['type'], 9), ' ', mb_substr($a['text'], 0, 110), "\n";
  exit;
}
fwrite(STDERR, "Unknown command. See the top of this file.\n");
exit(1);
