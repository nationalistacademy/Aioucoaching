<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#f5f3ee">
    <title><?= htmlspecialchars($title, ENT_QUOTES, 'UTF-8') ?></title>
    <style>
        :root { color-scheme: light; font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #f5f3ee; color: #202b36; }
        * { box-sizing: border-box; }
        body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 24px; }
        main { width: min(100%, 720px); padding: clamp(28px, 6vw, 56px); background: #fff; border: 1px solid #e7e2d9; border-radius: 24px; box-shadow: 0 24px 70px rgba(35, 42, 50, .08); }
        .eyebrow { color: #b65b2a; font-size: .78rem; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; }
        h1 { margin: 14px 0; font-size: clamp(2rem, 6vw, 3.2rem); line-height: 1.08; letter-spacing: -.045em; }
        p { color: #5c6670; line-height: 1.7; }
        .status { display: inline-flex; align-items: center; gap: 9px; margin-top: 18px; padding: 10px 14px; border-radius: 999px; background: #f4f1eb; color: #39434d; font-size: .9rem; }
        .dot { width: 8px; height: 8px; border-radius: 50%; background: #d18a3b; }
        footer { margin-top: 36px; color: #87909a; font-size: .8rem; }
    </style>
</head>
<body>
<main>
    <div class="eyebrow">AIOU Coaching · Platform foundation</div>
    <h1>Learning support, built around students.</h1>
    <p><?= htmlspecialchars($status, ENT_QUOTES, 'UTF-8') ?>. This PHP application is being prepared as the future home for the academy website, CMS, LMS and mobile-app API.</p>
    <div class="status"><span class="dot" aria-hidden="true"></span> Local development starter is running</div>
    <footer>Independent student support platform. Not affiliated with or endorsed by AIOU.</footer>
</main>
</body>
</html>
