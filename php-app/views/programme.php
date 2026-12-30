<?php
$source = programme_source();
$courseCount = count(courses_for_programme($programme['code']));
$mode = $programme['mode'] === 'F2F' ? 'Face to face (F2F)' : 'Open Distance Learning (ODL)';
?>
<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/programmes">Programmes</a> / <span aria-current="page"><?= e($programme['name']) ?></span></nav>
<article class="detail">
  <p class="eyebrow"><?= e($programme['level']) ?></p>
  <h1><?= e($programme['name']) ?></h1>
  <dl class="facts">
    <div><dt>Programme code</dt><dd><?= e($programme['code']) ?></dd></div>
    <div><dt>Level</dt><dd><?= e($programme['level']) ?></dd></div>
    <div><dt>Mode</dt><dd><?= e($mode) ?></dd></div>
    <div><dt>Degree</dt><dd><?= e($programme['degree']) ?></dd></div>
  </dl>
  <h2>Eligibility</h2>
  <p class="eligibility"><?= e($programme['eligibility']) ?></p>
  <h2>Official links</h2>
  <ul class="links">
    <li><a href="<?= e($source['url']) ?>" target="_blank" rel="noopener noreferrer"><?= e($source['label']) ?></a></li>
    <li><a href="https://aiou.edu.pk/" target="_blank" rel="noopener noreferrer">AIOU official website</a></li>
  </ul>
  <p class="note"><strong>Checked on:</strong> <time datetime="<?= e($source['checked_on']) ?>"><?= e(programme_checked_on_label()) ?></time>. Ye details official PDF se li gayi hain. Fee aur dakhla AIOU se confirm karein. AIOU Coaching AIOU se affiliated nahi hai.</p>
  <p class="actions"><a class="btn" href="<?= e($site['whatsapp']) ?>">WhatsApp par poochein</a><?php if ($courseCount > 0): ?> <a class="back" href="<?= e(programme_url($programme) . '/courses') ?>">Course list (<?= $courseCount ?> courses)</a><?php endif ?> <a class="back" href="/programmes">Sab programmes dekhein</a></p>
</article>
