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
$path = rtrim($path, '/');
if ($path === '') {
    $path = '/';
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
require dirname(__DIR__) . '/src/programmes.php';
require dirname(__DIR__) . '/src/courses.php';

if (preg_match('#^/api/courses/([0-9A-Za-z]+)$#', $path, $match)) {
    header('Content-Type: application/json; charset=utf-8');
    $jsonFlags = JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR;
    $matches = array_values(array_filter(
        programmes_all(),
        static fn (array $programme): bool => $programme['code'] === $match[1]
    ));
    if ($matches === []) {
        http_response_code(404);
        echo json_encode(['error' => 'programme_not_found', 'programme_code' => $match[1]], $jsonFlags);
        exit;
    }
    $rows = courses_for_programme($match[1]);
    echo json_encode([
        'programme_code' => $match[1],
        'programmes' => array_map(
            static fn (array $programme): array => [
                'name' => $programme['name'],
                'level' => $programme['level'],
                'mode' => $programme['mode'],
            ],
            $matches
        ),
        'count' => count($rows),
        'checked_on' => course_checked_on($rows),
        'source_urls' => course_source_urls($rows),
        'courses' => $rows,
    ], $jsonFlags);
    exit;
}

$view = null;
$title = '';
if (preg_match('#^/programmes/([a-z0-9-]+)/([0-9A-Za-z]+)/([a-z0-9-]+)/courses$#', $path, $match)) {
    $programme = find_programme($match[1], $match[2], $match[3]);
    if ($programme !== null) {
        $view = 'course-list';
        $courses = courses_for_programme($programme['code']);
        $title = $programme['name'] . ' (' . $programme['code'] . ') courses | AIOU Coaching';
    }
} elseif (preg_match('#^/programmes/([a-z0-9-]+)/([0-9A-Za-z]+)/([a-z0-9-]+)$#', $path, $match)) {
    $programme = find_programme($match[1], $match[2], $match[3]);
    if ($programme !== null) {
        $view = 'programme';
        $title = $programme['name'] . ' (' . $programme['code'] . ') | ' . $programme['level'] . ' | AIOU Coaching';
    }
} elseif (preg_match('#^/programmes/([a-z0-9-]+)/([0-9A-Za-z]+)$#', $path, $match)) {
    $hits = programmes_for($match[1], $match[2]);
    if (count($hits) === 1) {
        header('Location: ' . programme_url($hits[0]), true, 301);
        exit;
    }
}

if ($view === null) {
    $pages = ['/' => ['home', 'AIOU Coaching'], '/programmes' => ['programmes', 'Programmes | AIOU Coaching'], '/courses' => ['courses', 'Course lists | AIOU Coaching'], '/contact' => ['contact', 'Contact | AIOU Coaching']];
    if (!isset($pages[$path])) {
        http_response_code(404);
    }
    [$view, $title] = $pages[$path] ?? ['missing', 'Page not found'];
}

function e(string $v): string { return htmlspecialchars($v, ENT_QUOTES, 'UTF-8'); }

require dirname(__DIR__) . '/views/partials/header.php';
require dirname(__DIR__) . "/views/$view.php";
require dirname(__DIR__) . '/views/partials/footer.php';
