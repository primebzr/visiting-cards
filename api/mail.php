<?php
// Sends an HTML email through the SMTP account set in config.php (e.g. Gmail with an App Password).
// Returns true when sent; never throws, so a mail problem can't break a form submit (errors go to the PHP error log).
// $replyTo: where "Reply" goes (e.g. the visitor who wrote on the Contact form)
function sendMail($to, $subject, $html, $replyTo = ''){
  if(!filter_var($to, FILTER_VALIDATE_EMAIL)) return false;
  $subject = str_replace(["\r", "\n"], ' ', $subject);
  if(stripos($subject, SITE_NAME) === false) $subject = '['.SITE_NAME.'] '.$subject; // which site sent it
  if(SMTP_USER === '' || SMTP_PASS === ''){ error_log('Mail not sent: SMTP_USER / SMTP_PASS are empty in api/config.php'); return false; }
  if(!filter_var($replyTo, FILTER_VALIDATE_EMAIL)) $replyTo = '';
  try { smtpSend($to, $subject, $html, $replyTo); return true; }
  catch(Exception $e){ error_log('Mail to '.$to.' failed: '.$e->getMessage()); return false; }
}

// our own inbox (where new requests, new accounts and Contact form messages go)
function teamEmail(){ return TEAM_EMAIL ?: (MAIL_FROM ?: SMTP_USER); }

function smtpSend($to, $subject, $html, $replyTo = ''){
  $s = @stream_socket_client((SMTP_PORT == 465 ? 'ssl://' : 'tcp://').SMTP_HOST.':'.SMTP_PORT, $errNo, $errStr, 10);
  if(!$s) throw new Exception("connect: $errStr");
  stream_set_timeout($s, 10);
  $read = function() use ($s){ $out = ''; while(($l = fgets($s, 515)) !== false){ $out .= $l; if(isset($l[3]) && $l[3] === ' ') break; } return $out; };
  $cmd = function($line, $expect) use ($s, $read){
    if($line !== null) fwrite($s, $line."\r\n");
    $r = $read();
    if((int)substr($r, 0, 3) !== $expect) throw new Exception(trim($r) ?: 'no reply');
  };
  $from = MAIL_FROM ?: SMTP_USER;
  $cmd(null, 220);
  $cmd('EHLO localhost', 250);
  if(SMTP_PORT != 465){
    $cmd('STARTTLS', 220);
    if(!stream_socket_enable_crypto($s, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)) throw new Exception('TLS failed');
    $cmd('EHLO localhost', 250);
  }
  $cmd('AUTH LOGIN', 334);
  $cmd(base64_encode(SMTP_USER), 334);
  $cmd(base64_encode(SMTP_PASS), 235);
  $cmd("MAIL FROM:<$from>", 250);
  $cmd("RCPT TO:<$to>", 250);
  $cmd('DATA', 354);
  $msg = implode("\r\n", [
    'From: =?UTF-8?B?'.base64_encode(SITE_NAME.' Visiting Cards').'?= <'.$from.'>', // clearly not a PrimeBzr mail (same inbox)
    "To: <$to>",
    ...($replyTo ? ["Reply-To: <$replyTo>"] : []),
    'Subject: =?UTF-8?B?'.base64_encode($subject).'?=',
    'Date: '.date('r'),
    'MIME-Version: 1.0',
    'Content-Type: text/html; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '', chunk_split(base64_encode($html)),
  ]);
  $cmd($msg."\r\n.", 250);
  $cmd('QUIT', 221);
  fclose($s);
}

// A clean, phone-friendly email: coloured header, greeting, details table, big buttons, small footer.
// $o: color, sub (small line above the title), title, hello, intro, rows [label => value], buttons [[text, url, colour]],
//     note (HTML, e.g. extra buttons), foot
function mailLayout(array $o){
  $h = fn($s) => nl2br(htmlspecialchars((string)$s, ENT_QUOTES));
  $c = $o['color'] ?? '#a57d18';
  $rows = '';
  foreach($o['rows'] ?? [] as $k => $v) if((string)$v !== '')
    $rows .= '<tr><td style="padding:11px 14px;color:#8a8170;font-size:13px;width:36%;vertical-align:top;border-bottom:1px solid #f1ece2">'.$h($k).'</td>'
      .'<td style="padding:11px 14px;color:#222;font-size:15px;font-weight:bold;border-bottom:1px solid #f1ece2">'.$h($v).'</td></tr>';
  $btns = '';
  foreach($o['buttons'] ?? [] as [$t, $u, $bc])
    $btns .= '<a href="'.htmlspecialchars($u, ENT_QUOTES).'" style="display:inline-block;margin:0 8px 10px 0;padding:12px 22px;border-radius:10px;background:'.($bc ?: $c).';color:#ffffff;text-decoration:none;font-weight:bold;font-size:14px">'.$h($t).'</a>';
  return '<div style="background:#f6f2ea;padding:28px 12px;font-family:Arial,Helvetica,sans-serif">'
    .'<div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #ece3d1">'
    .'<div style="background:'.$c.';padding:24px 26px;color:#ffffff">'
      .(!empty($o['sub']) ? '<div style="font-size:12px;letter-spacing:1px;text-transform:uppercase;opacity:.85">'.$h($o['sub']).'</div>' : '')
      .'<div style="font-size:22px;font-weight:bold;margin-top:6px;line-height:1.3">'.$h($o['title']).'</div></div>'
    .'<div style="padding:24px 26px 6px;color:#333;font-size:15px;line-height:1.65">'
      .(!empty($o['hello']) ? '<p style="margin:0 0 12px">'.$h($o['hello']).'</p>' : '')
      .(!empty($o['intro']) ? '<p style="margin:0 0 18px">'.$h($o['intro']).'</p>' : '').'</div>'
    .($rows ? '<div style="padding:0 26px 20px"><table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background:#fcfaf5;border:1px solid #f1ece2;border-radius:12px">'.$rows.'</table></div>' : '')
    .($btns ? '<div style="padding:0 26px 12px">'.$btns.'</div>' : '')
    .(!empty($o['note']) ? '<div style="margin:4px 26px 22px;padding:16px 18px;border-radius:12px;background:#f8f5ee;color:#555;font-size:13.5px;line-height:1.6">'.$o['note'].'</div>' : '')
    .'<div style="padding:16px 26px;border-top:1px solid #f1ece2;color:#9a9184;font-size:12px;text-align:center">'.$h($o['foot'] ?? 'Sent by '.SITE_NAME).'</div>'
    .'</div></div>';
}
