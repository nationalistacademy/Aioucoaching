<?php
$levels = json_decode((string) file_get_contents(dirname(__DIR__) . '/src/programmes.json'), true);
$flat = [];
foreach ($levels as $level => $rows) {
    foreach ($rows as [$code, $name]) {
        $flat[] = "$code · $name ($level)";
    }
}
?>
<h1>AIOU programmes</h1>
<p>Autumn 2026 ki official list se. <strong>Checked on:</strong> <time datetime="2026-12-28">28 December 2026</time>. Eligibility, fee aur dakhla khula hai ya nahi, AIOU se confirm karein:
  <a href="https://aiou.edu.pk/sites/default/files/2026-07/Eligibility%20&amp;%20Fee%20Autumn%202026.pdf">official eligibility aur fee PDF</a>.</p>
<div id="programmes" data-items="<?= e((string) json_encode($flat)) ?>">
  <?php foreach ($levels as $level => $rows): ?>
    <h2><?= e($level) ?></h2>
    <ul class="grid"><?php foreach ($rows as [$code, $name]): ?><li><?= e("$code · $name") ?></li><?php endforeach ?></ul>
  <?php endforeach ?>
</div>
