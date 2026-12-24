<?php
// Database helper for run.bat (command line only)
//   php setup/setup.php start   waits for MySQL, creates the database from setup/database.sql when this PC does not have it yet,
//                               then upgrades the tables (same as the website does on its first visit)
//   php setup/setup.php backup  saves every table to setup/database.sql (so copying the folder to another PC carries all data)
if(PHP_SAPI !== 'cli') exit;
require __DIR__.'/../api/config.php';
const DUMP = __DIR__.'/database.sql';
$cmd = $argv[1] ?? 'start';

function connect(){
  for($i = 0; $i < 40; $i++){ // MySQL may still be starting
    try {
      $pdo = new PDO('mysql:host='.DB_HOST.';charset=utf8mb4', DB_USER, DB_PASS, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
      $pdo->exec("SET time_zone = '+05:30'");
      return $pdo;
    } catch(PDOException $x) {
      if($x->getCode() == 1045) { echo "  MySQL refused the login (user '".DB_USER."').\n  Put the right DB_USER / DB_PASS in api/config.php and run again.\n"; exit(1); }
      sleep(1);
    }
  }
  echo "  Could not reach MySQL on ".DB_HOST.". Is it running?\n"; exit(1);
}

if($cmd === 'start'){
  $pdo = connect();
  $have = $pdo->query('SHOW DATABASES LIKE '.$pdo->quote(DB_NAME))->fetch();
  if(!$have && is_file(DUMP)){
    echo "  First run on this PC: creating the database from setup/database.sql ...\n";
    $pdo->exec('CREATE DATABASE `'.DB_NAME.'` CHARACTER SET utf8mb4');
    $pdo->exec('USE `'.DB_NAME.'`');
    $n = 0;
    foreach(new SplFileObject(DUMP) as $line){ // one statement per line
      $line = trim($line);
      if($line === '' || str_starts_with($line, '--')) continue;
      $pdo->exec($line); $n++;
    }
    echo "  Database ready ($n statements).\n";
  }
  db(); // creates the tables on an empty database, or upgrades older ones
  $c = db()->query('SELECT COUNT(*) FROM cards')->fetchColumn();
  echo "  Database OK - $c cards.\n";
}

if($cmd === 'backup'){
  $pdo = connect();
  if(!$pdo->query('SHOW DATABASES LIKE '.$pdo->quote(DB_NAME))->fetch()) exit;
  $pdo->exec('USE `'.DB_NAME.'`');
  $tmp = DUMP.'.tmp';
  $out = fopen($tmp, 'w');
  fwrite($out, "-- ".SITE_NAME." database, saved ".date('Y-m-d H:i')." by run.bat - used to set up the site on another PC\n");
  foreach($pdo->query('SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN) as $t){
    $create = $pdo->query("SHOW CREATE TABLE `$t`")->fetch(PDO::FETCH_NUM)[1];
    fwrite($out, "DROP TABLE IF EXISTS `$t`;\n".preg_replace('/\s*\n\s*/', ' ', $create).";\n");
    $rows = $pdo->query("SELECT * FROM `$t`", PDO::FETCH_ASSOC);
    $batch = [];
    $flush = function() use (&$batch, $out, $t){
      if($batch) fwrite($out, "INSERT INTO `$t` VALUES ".implode(',', $batch).";\n");
      $batch = [];
    };
    foreach($rows as $r){
      $batch[] = '('.implode(',', array_map(fn($v) => $v === null ? 'NULL' : $pdo->quote((string)$v), $r)).')'; // quote() also escapes line breaks
      if(count($batch) >= 50) $flush();
    }
    $flush();
  }
  fclose($out);
  rename($tmp, DUMP);
  echo "  Data copy saved to setup/database.sql\n";
}
