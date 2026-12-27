<h1>Programmes</h1>
<div id="programmes" data-items="<?= e(json_encode($site['programmes'])) ?>">
  <ul class="grid"><?php foreach ($site['programmes'] as $p): ?><li><?= e($p) ?></li><?php endforeach ?></ul>
</div>
