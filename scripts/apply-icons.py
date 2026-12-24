#!/usr/bin/env python3
"""Replace emoji used as UI icons with the site favicon image.

Pictographic emoji (and the geometric glyphs previously used as sidebar icons)
are decoration, not content. This script swaps them for an ``<img class="ico">``
that points at the site's own favicon, leaving arrows and other typographic
characters alone. Only HTML text nodes are touched: ``<script>``, ``<style>``
and attribute values are left exactly as they are.

Idempotent. Use ``--check`` to report what would change.

Usage:
    python3 scripts/apply-icons.py
    python3 scripts/apply-icons.py --check
"""

from __future__ import annotations

import argparse
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent

SKIP_DIRS = {
    ".git", "node_modules", "artifacts", "test-results", "vendor",
    "playwright-report", "design-system",
}

# Pictographs + emoji presentation, the geometric icon glyphs, and the older
# symbol blocks. Arrows (U+2190-U+21FF) stay because they are punctuation.
EMOJI = re.compile(
    "["
    "\U0001F300-\U0001FAFF"
    "\u2600-\u27BF"
    "\u2B00-\u2BFF"
    "\u2300-\u23FF"
    "\u25A0-\u25FF"
    "\uFE0F"
    "]+"
)

TAG_SPLIT = re.compile(r"(<[^>]*>)", re.S)
SCRIPT_OR_STYLE = re.compile(r"<(script|style)\b.*?</\1>", re.S | re.I)


def html_files() -> list[pathlib.Path]:
    out = []
    for path in sorted(ROOT.rglob("*.html")):
        parts = path.relative_to(ROOT).parts
        if any(part in SKIP_DIRS for part in parts):
            continue
        # theme/<snippet>/HTML.html files are third-party demo snippets kept for
        # reference; they are not AIOU Coaching pages and must stay untouched.
        if len(parts) > 2 and parts[0] == "theme":
            continue
        # site/portal/*.html is generated and checked byte-for-byte by the
        # build-portal*.js scripts; the generator owns those files.
        if parts[:2] == ("site", "portal"):
            continue
        out.append(path)
    return out


def icon_src(path: pathlib.Path, html: str) -> str:
    """Relative favicon for repo pages, Blogger's own favicon for fragments."""
    if not re.search(r"</head>", html, re.I):
        return "/favicon.ico"
    depth = len(path.relative_to(ROOT).parts) - 1
    return "../" * depth + "icon.svg"


def replace_in_text(segment: str, src: str) -> str:
    if not EMOJI.search(segment):
        return segment
    img = f'<img class="ico" src="{src}" alt="" aria-hidden="true" loading="lazy">'
    # Collapse "icon + single space" so the label keeps normal spacing.
    return re.sub(EMOJI.pattern + r"\s?", img, segment)


def process(html: str, src: str) -> str:
    parts = TAG_SPLIT.split(html)
    protected: list[bool] = []
    in_protected = False
    for part in parts:
        if part.startswith("<"):
            if re.match(r"<(script|style)\b", part, re.I):
                in_protected = True
            elif re.match(r"</(script|style)\b", part, re.I):
                in_protected = False
            protected.append(True)
        else:
            protected.append(in_protected)
    return "".join(
        part if is_protected or part.startswith("<") else replace_in_text(part, src)
        for part, is_protected in zip(parts, protected)
    )


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()

    changed = []
    for path in html_files():
        original = path.read_text(encoding="utf-8")
        # Never touch emoji that live inside script/style blocks.
        stripped = SCRIPT_OR_STYLE.sub("", original)
        if not EMOJI.search(stripped):
            continue
        updated = process(original, icon_src(path, original))
        if updated == original:
            continue
        changed.append(path)
        if not args.check:
            path.write_text(updated, encoding="utf-8")

    word = "would change" if args.check else "updated"
    print(f"{word}: {len(changed)} file(s)")
    for path in changed:
        print("  " + path.relative_to(ROOT).as_posix())
    return 1 if (args.check and changed) else 0


if __name__ == "__main__":
    sys.exit(main())
