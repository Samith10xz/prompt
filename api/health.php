<?php
require __DIR__ . '/_lib.php';
$c = gps_cfg();
gps_send(200, ['ok' => true, 'providers' => ['gemini' => !empty($c['gemini_key']), 'claude' => !empty($c['anthropic_key'])]]);
