#!/usr/bin/env python3
"""Keep every page of the project linked to every other page.

  python3 scripts/build-site-map.py            # regenerate data + inject tags
  python3 scripts/build-site-map.py --check    # exit 1 if anything is out of date

Two jobs:

1. Scans the repo for HTML, decides which files are standalone documents and which are
   Blogger body fragments (they have no <head>/<body> because they are pasted into the
   theme), and writes js/site-map-data.js pointing at the right place for each.

2. Adds the shared stylesheet and script to every standalone page that is missing them,
   so the "Pages" navigator and sitemap.html list the same set everywhere.
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_FILE = os.path.join(ROOT, 'js', 'site-map-data.js')
CSS_TAG = '<link rel="stylesheet" href="%scss/site-map.css">'
JS_TAG = '<script defer src="%sjs/site-map-data.js"></script>\n<script defer src="%sjs/site-map.js"></script>'

SKIP_DIRS = {'.git', 'node_modules', 'tests', 'docs', '.github', 'app'}
SKIP_FILES = {'offline.html'}
# 'app' is the noindex college workspace (a standalone SPA), not a Blogger page or a public tool page.

# Legacy Blogger fragments that were later moved to p/.
FRAGMENT_ROUTE = {
    'pages/aiou-tool-kit.html': '/p/aiou-tool-kit.html',
    'pages/about.html': '/p/about.html',
    'pages/contact.html': '/p/contact.html',
    'pages/disclaimer.html': '/p/disclaimer.html',
    'pages/dmca.html': '/p/dmca.html',
    'pages/faqs.html': '/p/faqs.html',
    'pages/how-it-works.html': '/p/how-it-works.html',
    'pages/privacy.html': '/p/privacy.html',
    'pages/terms.html': '/p/terms.html',
    'tools/tools.html': '/p/tools.html',
    'theme/home.html': '/p/home.html',
}

GROUP_OF = [
    ('Start here', lambda p: p.count('/') == 0),
    ('Academic library', lambda p: p.startswith('academic-library/')),
    ('Tools', lambda p: p.startswith('tools/')),
    ('LMS and workspace', lambda p: p.startswith(('lms/', 'workshop/', 'firebase/', 'ui/'))),
    ('Guides and policies', lambda p: p.startswith(('p/', 'pages/', 'post/', 'posts/', 'geo/', 'theme/'))),
]


def html_files():
    out = []
    for base, dirs, files in os.walk(ROOT):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS and not d.startswith('.')]
        for name in files:
            if not name.endswith('.html'):
                continue
            path = os.path.normpath(os.path.join(base, name))
            rel = os.path.relpath(path, ROOT).replace(os.sep, '/')
            if rel in SKIP_FILES:
                continue
            out.append(rel)
    return sorted(out)


def is_standalone(text):
    return bool(re.search(r'<html[\s>]', text, re.I)) and '</head>' in text.lower() and '</body>' in text.lower()


def blog_base(files):
    """Most common *.blogspot.com host mentioned in the project, for fragment links."""
    hosts = {}
    for rel in files:
        try:
            text = open(os.path.join(ROOT, rel), encoding='utf-8', errors='ignore').read()
        except OSError:
            continue
        for host in re.findall(r'https://([a-z0-9-]+\.blogspot\.com)', text):
            hosts[host] = hosts.get(host, 0) + 1
    if not hosts:
        return 'https://aioucoaching.blogspot.com'
    return 'https://' + max(hosts.items(), key=lambda kv: kv[1])[0]


def route_for(rel):
    """Public path of a Blogger body fragment, or None."""
    if rel in FRAGMENT_ROUTE:
        return FRAGMENT_ROUTE[rel]
    if rel.startswith('p/'):
        return '/' + rel          # p/tool.html -> /p/tool.html
    if rel.startswith('post/'):
        return '/' + rel
    return None


def title_of(rel, text):
    m = re.search(r'<title>(.*?)</title>', text, re.S | re.I)
    if m:
        t = re.sub(r'\s+', ' ', m.group(1)).strip()
        t = re.split(r'\s+[—|–-]\s+', t)[0].strip()
        if t:
            return t
    m = re.search(r'<!--\s*PAGE:\s*([^|]+)', text)
    if m:
        return m.group(1).strip()
    m = re.search(r'<h1[^>]*>(.*?)</h1>', text, re.S | re.I)
    if m:
        t = re.sub(r'<[^>]+>', '', m.group(1))
        t = re.sub(r'\s+', ' ', t).strip()
        if 2 < len(t) < 90:
            return t
    stem = os.path.splitext(os.path.basename(rel))[0]
    return stem.replace('-', ' ').replace('_', ' ').title()


def build(files):
    base = blog_base(files)
    groups = {name: [] for name, _ in GROUP_OF}
    groups.setdefault('Other', [])
    seen = set()
    for rel in files:
        try:
            text = open(os.path.join(ROOT, rel), encoding='utf-8', errors='ignore').read()
        except OSError:
            continue
        if is_standalone(text):
            href, note = rel, None
        else:
            route = route_for(rel)
            if not route:
                continue          # a fragment with no known public route
            href, note = base + route, 'Blogger page'
        if href in seen:
            continue
        seen.add(href)
        label = title_of(rel, text)
        bucket = 'Other'
        for name, test in GROUP_OF:
            if test(rel):
                bucket = name
                break
        groups[bucket].append([label, href, note])
    for name in groups:
        groups[name].sort(key=lambda item: item[0].lower())
    payload = {'groups': [{'title': k, 'links': v} for k, v in groups.items() if v]}
    return ('/* Generated by scripts/build-site-map.py — do not edit by hand. */\n'
            'window.SITE_MAP = ' + json.dumps(payload, indent=2, ensure_ascii=False) + ';\n')


def inject(rel, text):
    prefix = '../' * rel.count('/')
    changed = False
    if 'css/site-map.css' not in text and '</head>' in text:
        text = text.replace('</head>', CSS_TAG % prefix + '\n</head>', 1)
        changed = True
    if 'js/site-map.js' not in text:
        i = text.lower().rfind('</body>')
        if i != -1:
            text = text[:i] + (JS_TAG % (prefix, prefix)) + '\n' + text[i:]
            changed = True
    return text, changed


def main():
    check = '--check' in sys.argv
    files = html_files()
    js = build(files)
    os.makedirs(os.path.join(ROOT, 'js'), exist_ok=True)

    problems = []
    current = ''
    if os.path.exists(DATA_FILE):
        current = open(DATA_FILE, encoding='utf-8').read()
    if current != js:
        if check:
            problems.append('js/site-map-data.js is out of date')
        else:
            open(DATA_FILE, 'w', encoding='utf-8').write(js)

    touched = []
    for rel in files:
        path = os.path.join(ROOT, rel)
        text = open(path, encoding='utf-8', errors='ignore').read()
        if not is_standalone(text):
            continue
        new, changed = inject(rel, text)
        if not changed:
            continue
        if check:
            problems.append(f'{rel} is missing the navigator tags')
        else:
            open(path, 'w', encoding='utf-8').write(new)
            touched.append(rel)

    if check:
        shown = problems[:6]
        print('\n'.join('  ' + p for p in shown) if shown else '  site map is up to date')
        if len(problems) > len(shown):
            print(f'  ... and {len(problems) - len(shown)} more')
        return 1 if problems else 0

    entries = json.loads(js.split('=', 1)[1].rstrip().rstrip(';'))['groups']
    print(f'  pages in the map: {sum(len(g["links"]) for g in entries)}')
    print(f'  groups:           ' + ', '.join(f'{g["title"]} ({len(g["links"])})' for g in entries))
    print(f'  files written:    {len(touched)}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
