<?php
/* POST /api/write { prompt, images?: [dataURL] } -> { text, provider }  (Realistic Studio) */
require __DIR__ . '/_lib.php';
$b = gps_guard(12 * 1024 * 1024);
$prompt = trim(mb_substr((string) ($b['prompt'] ?? ''), 0, 24000));
if ($prompt === '') gps_send(400, ['error' => 'prompt_required']);
gps_send(200, gps_run($prompt, gps_images($b['images'] ?? [])));
