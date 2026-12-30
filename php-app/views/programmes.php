<?php
$levels = programme_data()['levels'];
$source = programme_source();
$flat = [];
foreach ($levels as $level => $rows) {
    foreach ($rows as $programme) {
        $flat[] = [
            'label' => $programme['code'] . ' · ' . $programme['name'] . " ($level)",
            'url' => programme_url($programme + ['level' => $level]),
        ];
    }
}
?>
<h1>AIOU programmes</h1>
<p>Autumn 2026 ki official list se. <strong>Checked on:</strong> <time datetime="<?= e($source['checked_on']) ?>"><?= e(programme_checked_on_label()) ?></time>. Eligibility, fee aur dakhla khula hai ya nahi, AIOU se confirm karein:
  <a href="<?= e($source['url']) ?>" target="_blank" rel="noopener noreferrer"><?= e($source['label']) ?></a>.</p>
<div id="programmes" data-items="<?= e((string) json_encode($flat, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)) ?>">
  <?php foreach ($levels as $level => $rows): ?>
    <h2><?= e($level) ?></h2>
    <ul class="grid"><?php foreach ($rows as $programme): $row = $programme + ['level' => $level]; ?><li><a href="<?= e(programme_url($row)) ?>"><?= e($programme['code'] . ' · ' . $programme['name']) ?></a><?php if (programme_has_courses($programme['code'])): ?><a class="more" href="<?= e(programme_url($row) . '/courses') ?>">Course list</a><?php endif ?></li><?php endforeach ?></ul>
  <?php endforeach ?>
</div>
