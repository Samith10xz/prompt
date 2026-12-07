<?php
/* POST /api/refine { prompt, provider?, reference?, researchUrl?, researchText? } -> { text, provider }  (Builder) */
require __DIR__ . '/_lib.php';
$b = gps_guard(64 * 1024);
$SYSTEM = "You are a senior prompt engineer at a creative agency. Rewrite the user's prompt so it is clearer, more specific and ready to paste into the target tool.\nKeep every fact, name, product rule, language and constraint the user gave. Do not invent brands, people or claims.\nIf a reference block is given, the result must match the reference exactly: same person, product and location, no redesign, no added effects, people or actions.\nReturn only the improved prompt, as plain text with short labelled sections. No preamble.";
$prompt = trim(mb_substr((string) ($b['prompt'] ?? ''), 0, 20000));
if ($prompt === '') gps_send(400, ['error' => 'prompt_required']);
$user = "PROMPT TO IMPROVE:\n" . $prompt;
if (!empty($b['reference'])) $user .= "\n\nREFERENCE (must be matched exactly):\n" . mb_substr((string) $b['reference'], 0, 4000);
if (!empty($b['researchUrl']) || !empty($b['researchText'])) $user .= "\n\nRESEARCH CONTEXT" . (!empty($b['researchUrl']) ? ' from ' . mb_substr((string) $b['researchUrl'], 0, 500) : '') . ":\n" . mb_substr((string) ($b['researchText'] ?? ''), 0, 4000);
gps_send(200, gps_run($user, [], $SYSTEM, (string) ($b['provider'] ?? '')));
