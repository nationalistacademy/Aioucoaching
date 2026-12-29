<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title><?= e($title) ?></title>
  <link rel="stylesheet" href="/assets/app.css">
</head>
<body>
<header class="top"><a href="/">AIOU Coaching</a>
  <nav><?php foreach ($site['nav'] as $url => $label): $current = $url === $path || ($url === '/programmes' && str_starts_with($path, '/programmes/')); ?><a href="<?= e($url) ?>"<?= $current ? ' aria-current="page"' : '' ?>><?= e($label) ?></a><?php endforeach ?></nav>
</header>
<main>
