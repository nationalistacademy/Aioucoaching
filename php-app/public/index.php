<?php

declare(strict_types=1);

use Aiou\Database;

require dirname(__DIR__) . '/src/Database.php';

header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: strict-origin-when-cross-origin');
header('X-Frame-Options: SAMEORIGIN');
header('Permissions-Policy: camera=(), microphone=(), geolocation=()');

$path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
if (PHP_SAPI === 'cli-server' && str_starts_with($path, '/assets/') && is_file(__DIR__ . $path)) {
    return false;
}

if ($path === '/health') {
    header('Content-Type: application/json; charset=utf-8');

    try {
        Database::connection()->query('SELECT 1');
        echo json_encode([
            'status' => 'ok',
            'application' => 'AIOU Coaching PHP',
            'database' => 'connected',
        ], JSON_THROW_ON_ERROR);
    } catch (Throwable $exception) {
        http_response_code(503);
        echo json_encode([
            'status' => 'degraded',
            'application' => 'AIOU Coaching PHP',
            'database' => 'unavailable',
        ], JSON_THROW_ON_ERROR);
    }
    exit;
}

$site = require dirname(__DIR__) . '/src/content.php';
$pages = ['/' => ['home', 'AIOU Coaching'], '/programmes' => ['programmes', 'Programmes | AIOU Coaching'], '/contact' => ['contact', 'Contact | AIOU Coaching']];
if (!isset($pages[$path])) {
    http_response_code(404);
}
[$view, $title] = $pages[$path] ?? ['missing', 'Page not found'];

function e(string $v): string { return htmlspecialchars($v, ENT_QUOTES, 'UTF-8'); }

require dirname(__DIR__) . '/views/partials/header.php';
require dirname(__DIR__) . "/views/$view.php";
require dirname(__DIR__) . '/views/partials/footer.php';
