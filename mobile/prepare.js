/* Copies the study app and the pages it opens into mobile/www. */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), www = path.resolve(__dirname, process.argv[2] || 'www');
fs.rmSync(www, { recursive: true, force: true });
const keep = ['app', 'tools', 'academic-library', 'site', 'ui', 'workshop', 'css', 'js', 'data', 'vendor', 'icon.svg', 'programs.html', 'site-directory.html'];
for (const item of keep) {
  const from = path.join(root, item);
  if (fs.existsSync(from)) fs.cpSync(from, path.join(www, item), { recursive: true });
}
/* The Android web view does not open folder links, so point them at index.html. */
(function fix(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (e.isDirectory()) fix(f);
    else if (/\.html$|app[\\/]data\.js$/.test(f)) {
      const s = fs.readFileSync(f, 'utf8');
      fs.writeFileSync(f, s.replace(/(href(?:=|:\s*)(["']))(?![a-z]+:|\/\/)([^"'#?]*\/)(?=[#?]|\2)/gi, '$1$3index.html'));
    }
  }
})(www);
fs.writeFileSync(path.join(www, 'index.html'), '<!doctype html><meta charset="utf-8"><script>location.replace("app/index.html")</script>');
