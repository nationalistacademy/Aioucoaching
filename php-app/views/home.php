<?php
function e(string $v): string { return htmlspecialchars($v, ENT_QUOTES, 'UTF-8'); }
$programmes = ['Matric', 'FA / F.Sc', 'BA / B.Sc', 'B.Ed', 'BS', 'MA / M.Sc', 'M.Ed', 'MPhil'];
require __DIR__ . '/partials/header.php';
?>
<?php if (http_response_code() === 404): ?>
  <section class="hero"><h1>Page not found</h1><a class="btn" href="/">Go to home</a></section>
<?php else: ?>
  <section class="hero">
    <h1>AIOU coaching online for assignment guidance, exams and admission.</h1>
    <p>Allama Iqbal Open University ke students ke liye clear study plans aur exam preparation.</p>
    <a class="btn" href="https://wa.me/923702388998?text=Assalam-o-Alaikum!%20AIOU%20coaching%20chahiye">Start with WhatsApp</a>
  </section>
  <section>
    <h2>Programmes</h2>
    <div id="programmes" data-items="<?= e(json_encode($programmes)) ?>">
      <ul class="grid"><?php foreach ($programmes as $p): ?><li><?= e($p) ?></li><?php endforeach ?></ul>
    </div>
  </section>
<?php endif ?>
<?php require __DIR__ . '/partials/footer.php'; ?>
