<?php
/* Graphix Prompt Studio — PHP API (v1.6.1). Runs on the Hostinger site itself.
   API keys live ONLY in /home/<user>/.gps-secrets.php (outside public_html, never in git):
   <?php return ['gemini_key'=>'…','gemini_model'=>'gemini-3.6-flash','anthropic_key'=>'','anthropic_model'=>'claude-sonnet-5-5','allowed_origins'=>['https://prompt.graphixdesign.agency']]; */
if (basename($_SERVER['SCRIPT_FILENAME']) === '_lib.php') { http_response_code(404); exit; }

function gps_cfg() {
  static $c = null;
  if ($c !== null) return $c;
  $home = getenv('HOME') ?: dirname(__DIR__, 5);
  $paths = [$home . '/.gps-secrets.php', dirname(__DIR__, 5) . '/.gps-secrets.php'];
  foreach ($paths as $p) { if (is_file($p)) { $c = (array) include $p; return $c; } }
  return $c = [];
}
function gps_send($status, $data) {
  http_response_code($status);
  header('Content-Type: application/json; charset=utf-8');
  header('Cache-Control: no-store');
  header('X-Content-Type-Options: nosniff');
  echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  exit;
}
function gps_guard($maxBytes) {
  if ($_SERVER['REQUEST_METHOD'] !== 'POST') gps_send(405, ['error' => 'method_not_allowed']);
  $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
  $allowed = gps_cfg()['allowed_origins'] ?? ['https://prompt.graphixdesign.agency'];
  if ($origin === '' || !in_array($origin, $allowed, true)) gps_send(403, ['error' => 'origin_not_allowed']);
  // rate limit: 30 requests / 10 min per IP (file based)
  $ip = $_SERVER['REMOTE_ADDR'] ?? '0';
  $dir = (getenv('HOME') ?: sys_get_temp_dir()) . '/.gps-rl';
  if (!is_dir($dir)) @mkdir($dir, 0700, true);
  $f = $dir . '/' . hash('sha256', $ip);
  $now = time(); $list = [];
  if (is_file($f)) $list = array_filter(array_map('intval', explode(',', (string) @file_get_contents($f))), fn($t) => $now - $t < 600);
  if (count($list) >= 30) gps_send(429, ['error' => 'too_many_requests']);
  $list[] = $now; @file_put_contents($f, implode(',', $list), LOCK_EX);
  $raw = file_get_contents('php://input', false, null, 0, $maxBytes + 1);
  if ($raw === false || strlen($raw) > $maxBytes) gps_send(413, ['error' => 'too_large']);
  $body = json_decode($raw ?: '{}', true);
  if (!is_array($body)) gps_send(400, ['error' => 'bad_json']);
  return $body;
}
function gps_images($list) {
  $out = [];
  foreach (array_slice(is_array($list) ? $list : [], 0, 2) as $u) {
    if (!is_string($u) || !preg_match('#^data:(image/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/=]+)$#', $u, $m) || strlen($m[2]) * 0.75 > 5 * 1024 * 1024) gps_send(400, ['error' => 'bad_image']);
    $out[] = ['mime' => $m[1], 'data' => $m[2]];
  }
  return $out;
}
function gps_post($url, $headers, $payload) {
  $ch = curl_init($url);
  curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 90,
    CURLOPT_HTTPHEADER => array_merge(['Content-Type: application/json'], $headers), CURLOPT_POSTFIELDS => json_encode($payload)]);
  $res = curl_exec($ch); $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
  return [$code, json_decode((string) $res, true) ?: []];
}
function gps_gemini($text, $imgs = [], $system = '') {
  $c = gps_cfg(); if (empty($c['gemini_key'])) throw new Exception('gemini_not_configured');
  $parts = [];
  foreach ($imgs as $i) $parts[] = ['inline_data' => ['mime_type' => $i['mime'], 'data' => $i['data']]];
  $parts[] = ['text' => $text];
  $p = ['contents' => [['role' => 'user', 'parts' => $parts]], 'generationConfig' => ['temperature' => 0.8]];
  if ($system !== '') $p['systemInstruction'] = ['parts' => [['text' => $system]]];
  [$code, $d] = gps_post('https://generativelanguage.googleapis.com/v1beta/models/' . rawurlencode($c['gemini_model'] ?? 'gemini-3.6-flash') . ':generateContent', ['x-goog-api-key: ' . $c['gemini_key']], $p);
  if ($code === 429) gps_send(429, ['error' => 'too_many_requests']);
  if ($code !== 200) throw new Exception('gemini_' . $code);
  $t = '';
  foreach (($d['candidates'][0]['content']['parts'] ?? []) as $part) $t .= $part['text'] ?? '';
  if (trim($t) === '') throw new Exception('gemini_empty');
  return trim($t);
}
function gps_claude($text, $imgs = [], $system = '') {
  $c = gps_cfg(); if (empty($c['anthropic_key'])) throw new Exception('claude_not_configured');
  $content = [];
  foreach ($imgs as $i) $content[] = ['type' => 'image', 'source' => ['type' => 'base64', 'media_type' => $i['mime'], 'data' => $i['data']]];
  $content[] = ['type' => 'text', 'text' => $text];
  $p = ['model' => $c['anthropic_model'] ?? 'claude-sonnet-5-5', 'max_tokens' => 2000, 'messages' => [['role' => 'user', 'content' => $content]]];
  if ($system !== '') $p['system'] = $system;
  [$code, $d] = gps_post('https://api.anthropic.com/v1/messages', ['x-api-key: ' . $c['anthropic_key'], 'anthropic-version: 2023-06-01'], $p);
  if ($code !== 200) throw new Exception('claude_' . $code);
  $t = '';
  foreach (($d['content'] ?? []) as $b) if (($b['type'] ?? '') === 'text') $t .= $b['text'];
  if (trim($t) === '') throw new Exception('claude_empty');
  return trim($t);
}
function gps_run($text, $imgs = [], $system = '', $prefer = '') {
  $order = (stripos($prefer, 'gemini') !== false) ? ['gemini', 'claude'] : ['claude', 'gemini'];
  $last = 'no_provider_configured';
  foreach ($order as $name) {
    try { return ['text' => $name === 'claude' ? gps_claude($text, $imgs, $system) : gps_gemini($text, $imgs, $system), 'provider' => $name]; }
    catch (Exception $e) { $last = $e->getMessage(); }
  }
  gps_send(502, ['error' => $last]);
}
