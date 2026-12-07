#!/usr/bin/env python3
"""Add the AIOU Coaching glassmorphism layer to every HTML file in the repo.

Two shapes exist in this repository:

* Full documents (tools/, ui/, firebase/, academic-library/, lms/, cms/) get a
  link to the shared sheet ``css/glass.css`` in their ``<head>``.
* Blogger page/post fragments (p/, post/, theme/home.html, root index.html)
  have no ``<head>`` and must not restyle the theme, so they receive an inline
  ``<style id="aiou-glass">`` block scoped to their own root selector. The block
  is generated from ``css/glass-fragment.css``.

The script is idempotent: running it twice changes nothing. Pass ``--check`` to
report what would change without writing (exit status 1 when work is pending).

Usage:
    python3 scripts/apply-glass.py
    python3 scripts/apply-glass.py --check
"""

from __future__ import annotations

import argparse
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
GLASS = ROOT / "css" / "glass.css"
TEMPLATE = ROOT / "css" / "glass-fragment.css"
MARKER_ID = "aiou-glass"

SKIP_DIRS = {
    ".git", "node_modules", "artifacts", "test-results", "vendor",
    "playwright-report", "design-system",
}

ROOT_TAGS = ("div", "main", "section", "article")

# Fragments whose first container is a decorative bar or a callout rather than
# the page root, so the scoped layer must attach to the real wrapper.
OVERRIDES = {
    "index.html": "#hm",
    "p/tools.html": ".tp-wrap",
}


def html_files() -> list[pathlib.Path]:
    files = []
    for path in sorted(ROOT.rglob("*.html")):
        if any(part in SKIP_DIRS for part in path.relative_to(ROOT).parts):
            continue
        files.append(path)
    return files


def relative_to_root(path: pathlib.Path) -> str:
    depth = len(path.relative_to(ROOT).parts) - 1
    return "../" * depth + "css/glass.css"


def find_root_selector(html: str, path: pathlib.Path | None = None) -> str | None:
    """Return the outermost container's ``#id`` or ``.class``."""
    if path is not None:
        override = OVERRIDES.get(path.relative_to(ROOT).as_posix())
        if override:
            return override
    stripped = re.sub(r"<style\b.*?</style>", "", html, flags=re.S | re.I)
    stripped = re.sub(r"<script\b.*?</script>", "", stripped, flags=re.S | re.I)
    stripped = re.sub(r"<!--.*?-->", "", stripped, flags=re.S)
    # Earliest container in the document, not the first tag name in ROOT_TAGS.
    match = re.search(r"<(" + "|".join(ROOT_TAGS) + r")\b([^>]*)>", stripped, re.I)
    if not match:
        return None
    attrs = match.group(2)
    id_match = re.search(r'\bid="([^"]+)"', attrs)
    if id_match:
        return "#" + id_match.group(1)
    class_match = re.search(r'\bclass="([^"]+)"', attrs)
    if class_match:
        return "." + class_match.group(1).split()[0]
    return None


def scoped_block(selector: str) -> str:
    template = TEMPLATE.read_text(encoding="utf-8")
    body = template.replace("__ROOT__", selector).strip()
    return f'<style id="{MARKER_ID}">\n{body}\n</style>'


def inject_document(path: pathlib.Path, html: str) -> str:
    if 'id="aiou-glass"' in html or "css/glass.css" in html:
        return html
    href = relative_to_root(path)
    link = f'<link rel="stylesheet" href="{href}">'
    head_close = re.search(r"</head>", html, re.I)
    if not head_close:
        return html
    insert_at = html[: head_close.start()].rstrip()
    return f"{insert_at}\n{link}\n" + html[head_close.start():]


def inject_fragment(html: str, path: pathlib.Path) -> str:
    selector = find_root_selector(html, path)
    if not selector:
        return html
    block = scoped_block(selector)
    existing = re.search(rf'<style id="{MARKER_ID}">.*?</style>', html, re.S)
    if existing:
        # Keep the marker but correct the scope when the computed root changed.
        return html[: existing.start()] + block + html[existing.end():]
    match = re.search(r"<(div|main|section|article)\b([^>]*)>", html, re.I)
    if not match:
        return html
    end = match.end()
    return html[:end] + "\n" + block + html[end:]


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="report without writing")
    args = parser.parse_args()

    changed, skipped = [], []
    for path in html_files():
        original = path.read_text(encoding="utf-8")
        updated = (
            inject_document(path, original)
            if re.search(r"</head>", original, re.I)
            else inject_fragment(original, path)
        )
        if updated == original:
            skipped.append(path)
            continue
        changed.append(path)
        if not args.check:
            path.write_text(updated, encoding="utf-8")

    word = "would change" if args.check else "updated"
    print(f"{word}: {len(changed)} file(s); unchanged: {len(skipped)}")
    for path in changed:
        print("  " + str(path.relative_to(ROOT)))
    return 1 if (args.check and changed) else 0


if __name__ == "__main__":
    sys.exit(main())
