<?php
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
$programmeTotal = array_sum(array_map('count', $byLevel));
?>
<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <span aria-current="page">Course lists</span></nav>
<h1>AIOU course lists</h1>
<p>These lists come from the official AIOU Autumn 2026 prospectuses. Each list shows the course code, title and the official SoftBooks link where the prospectus or SoftBooks list has one.</p>
<p><strong>Total:</strong> <?= count(courses_all()) ?> courses across <?= $programmeTotal ?> programmes.</p>
<?php foreach ($byLevel as $level => $items): ?>
  <h2><?= e($level) ?></h2>
  <ul class="grid">
  <?php foreach ($items as $item): ?>
    <li><a href="<?= e(programme_url($item) . '/courses') ?>"><?= e($item['code'] . ' · ' . $item['name']) ?></a><span class="count"><?= (int) $item['course_count'] ?> courses</span></li>
  <?php endforeach ?>
  </ul>
<?php endforeach ?>
