<?php
$q = trim((string) ($_GET['q'] ?? ''));
$levelFilter = trim((string) ($_GET['level'] ?? ''));
$counts = [];
foreach (courses_all() as $row) {
    $counts[$row['programme_code']] = ($counts[$row['programme_code']] ?? 0) + 1;
}
$byLevel = [];
foreach (programmes_all() as $item) {
    if (isset($counts[$item['code']])) {
        $byLevel[$item['level']][] = $item + ['course_count' => $counts[$item['code']]];
    }
}
if ($levelFilter !== '' && !isset($byLevel[$levelFilter])) {
    $levelFilter = '';
}
$needle = mb_strtolower($q, 'UTF-8');
$selected = $levelFilter === '' ? $byLevel : [$levelFilter => $byLevel[$levelFilter]];
$filtered = [];
$matchCount = 0;
foreach ($selected as $level => $items) {
    $hits = $items;
    if ($needle !== '') {
        $hits = array_values(array_filter($items, static function (array $item) use ($needle): bool {
            return str_contains(mb_strtolower($item['name'], 'UTF-8'), $needle)
                || str_contains(mb_strtolower($item['code'], 'UTF-8'), $needle);
        }));
    }
    if ($hits !== []) {
        $filtered[$level] = $hits;
        $matchCount += count($hits);
    }
}
$programmeTotal = array_sum(array_map('count', $byLevel));
$hasFilter = $q !== '' || $levelFilter !== '';
$chip = static function (string $level) use ($q): string {
    $params = [];
    if ($q !== '') {
        $params['q'] = $q;
    }
    if ($level !== '') {
        $params['level'] = $level;
    }
    return '/courses' . ($params === [] ? '' : '?' . http_build_query($params));
};
?>
<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <span aria-current="page">Course lists</span></nav>
<h1>AIOU course lists</h1>
<p>These lists come from the official AIOU Autumn 2026 prospectuses. Each list shows the course code, title and the official SoftBooks link where the prospectus or SoftBooks list has one.</p>
<?php if ($hasFilter): ?>
<p><strong>Showing:</strong> <?= $matchCount ?> of <?= $programmeTotal ?> programmes<?= $levelFilter !== '' ? ' in ' . e($levelFilter) : '' ?><?= $q !== '' ? ' matching “' . e($q) . '”' : '' ?>.</p>
<?php else: ?>
<p><strong>Total:</strong> <?= count(courses_all()) ?> courses across <?= $programmeTotal ?> programmes.</p>
<?php endif ?>
<form class="filters" method="get" action="/courses" role="search">
  <label class="field"><span>Search programmes</span><input type="search" name="q" value="<?= e($q) ?>" placeholder="Code or name, e.g. 4019 or Commerce"></label>
  <?php if ($levelFilter !== ''): ?><input type="hidden" name="level" value="<?= e($levelFilter) ?>"><?php endif ?>
  <button class="btn" type="submit">Search</button>
  <?php if ($hasFilter): ?><a class="back" href="/courses">Clear</a><?php endif ?>
</form>
<nav aria-label="Level filters">
  <ul class="chips">
    <li><a href="<?= e($chip('')) ?>"<?= $levelFilter === '' ? ' aria-current="true"' : '' ?>>All levels</a></li>
    <?php foreach (array_keys($byLevel) as $level): ?>
    <li><a href="<?= e($chip($level)) ?>"<?= $levelFilter === $level ? ' aria-current="true"' : '' ?>><?= e($level) ?></a></li>
    <?php endforeach ?>
  </ul>
</nav>
<?php if ($filtered === []): ?>
  <p class="eligibility">No programme matches your search. Try another code or name, or clear the filters.</p>
<?php endif ?>
<?php foreach ($filtered as $level => $items): ?>
  <h2><?= e($level) ?></h2>
  <ul class="grid">
  <?php foreach ($items as $item): ?>
    <li><a href="<?= e(programme_url($item) . '/courses') ?>"><?= e($item['code'] . ' · ' . $item['name']) ?></a><span class="count"><?= (int) $item['course_count'] ?> courses</span></li>
  <?php endforeach ?>
  </ul>
<?php endforeach ?>
