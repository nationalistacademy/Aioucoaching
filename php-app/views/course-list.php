<?php
$groups = course_rows_by_semester($courses);
$sources = course_source_urls($courses);
$checked = course_checked_on($courses);
?>
<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/programmes">Programmes</a> / <a href="<?= e(programme_url($programme)) ?>"><?= e($programme['name']) ?></a> / <span aria-current="page">Courses</span></nav>
<article class="detail">
  <p class="eyebrow"><?= e($programme['level']) ?></p>
  <h1><?= e($programme['name']) ?> — course list</h1>
  <dl class="facts">
    <div><dt>Programme code</dt><dd><?= e($programme['code']) ?></dd></div>
    <div><dt>Courses</dt><dd><?= count($courses) ?></dd></div>
    <div><dt>Checked on</dt><dd><?php foreach ($checked as $i => $date): ?><?= $i > 0 ? ', ' : '' ?><time datetime="<?= e($date) ?>"><?= e((new DateTimeImmutable($date))->format('j F Y')) ?></time><?php endforeach ?></dd></div>
  </dl>
  <?php if ($courses === []): ?>
    <p class="eligibility">No course list has been added for this programme yet.</p>
  <?php else: ?>
  <?php foreach ($groups as $key => $list): ?>
    <h2><?= e(semester_label($key === 'none' ? null : (int) $key)) ?></h2>
    <table class="courses">
      <thead><tr><th scope="col">Code</th><th scope="col">Course title</th><th scope="col">Book</th></tr></thead>
      <tbody>
      <?php foreach ($list as $row): ?>
        <tr>
          <td class="code" data-label="Code"><?= $row['course_code'] !== '' ? e($row['course_code']) : 'Not printed' ?></td>
          <td class="title"><?= e($row['title']) ?></td>
          <td class="book" data-label="Book"><?php if ($row['book_url'] !== ''): ?><a href="<?= e($row['book_url']) ?>" target="_blank" rel="noopener noreferrer">SoftBooks PDF</a><?php else: ?>—<?php endif ?></td>
        </tr>
      <?php endforeach ?>
      </tbody>
    </table>
  <?php endforeach ?>
  <p class="note"><strong>Not printed</strong> means the prospectus does not print a numeric code for that course. <strong>—</strong> means no SoftBooks link is listed for that course yet. <strong>Semester not printed</strong> rows are cluster or specialisation pool courses; the prospectus lists them without a semester.</p>
  <?php endif ?>
  <h2>Official source</h2>
  <ul class="links">
    <?php foreach ($sources as $url): ?><li><a href="<?= e($url) ?>" target="_blank" rel="noopener noreferrer"><?= e($url) ?></a></li><?php endforeach ?>
  </ul>
  <p class="note"><strong>Checked on:</strong> <?php foreach ($checked as $i => $date): ?><?= $i > 0 ? ', ' : '' ?><time datetime="<?= e($date) ?>"><?= e((new DateTimeImmutable($date))->format('j F Y')) ?></time><?php endforeach ?>. Ye details official PDF se li gayi hain. Fee aur dakhla AIOU se confirm karein. AIOU Coaching AIOU se affiliated nahi hai.</p>
  <p class="actions"><a class="btn" href="<?= e($site['whatsapp']) ?>">WhatsApp par poochein</a> <a class="back" href="/programmes">Sab programmes dekhein</a></p>
</article>
