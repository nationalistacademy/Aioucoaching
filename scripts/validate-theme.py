#!/usr/bin/env python3
"""Catch the mistakes that make Blogger reject a theme, before the paste.

Blogger refuses a theme for reasons a plain XML parser explains poorly, and these are the failures
that have cost uploads before:

  E1  the file is not well-formed XML            (unbound prefix, raw &, undefined entity)
      A Blogger-only attribute such as expr:xlink:href uses two colons, which XML forbids but
      Blogger accepts; it is masked for the parse and reported as I1 instead of failing.
  E2  two b:includable elements share an id inside one widget
  E3  two b:includable elements share an id inside one default markup block
  E5  <script src='...'/> is self-closing        (the browser swallows the rest of the page)
  E6  a widget includes 'comments' or 'postShareButtons' but nothing defines markup for it

Warnings, for review rather than rejection:

  W1  a widget overrides a non-empty includable from its default markup
  W2  a widget overrides an includable its default markup declares empty. This is normal in Blogger
      themes (the default stubs exist to be replaced), but if Blogger reports "at least two
      b:includable elements with the same id" for that widget, this is the pair to look at.

Usage
    python3 scripts/validate-theme.py                  # every theme/*.xml
    python3 scripts/validate-theme.py theme/x.xml      # one file
    python3 scripts/validate-theme.py --json           # machine readable
    python3 scripts/validate-theme.py --strict         # warnings fail too
    python3 scripts/validate-theme.py --self-test      # prove each check fires

Exit code: 0 clean, 1 when an error is found (or a warning under --strict).
"""
from __future__ import annotations

import argparse
import glob
import json
import os
import re
import sys
import tempfile
from xml.parsers import expat

ERROR = "error"
WARNING = "warning"

# Includables that must render something when a widget includes them.
CRITICAL_INCLUDES = {
    "comments": "posts will show no comment form or comment list",
    "postShareButtons": "posts will show no share buttons",
}

# Prefixes Blogger itself always declares; a theme may add its own (xlink, og, ...).
STOCK_PREFIXES = {"b", "data", "expr"}
DECLARED_NS = re.compile(r"xmlns:([A-Za-z0-9_.-]+)\s*=")
PREFIX_USE = re.compile(r"<([A-Za-z0-9_.-]+):[A-Za-z0-9_.-]+")
ATTR = re.compile(r"([A-Za-z0-9_:.-]+)\s*=\s*'([^']*)'")
SELF_CLOSING_SCRIPT = re.compile(r"<script\b([^>]*?)/>", re.S)
INCLUDE_NAME = re.compile(r"<b:include\b[^>]*\bname\s*=\s*'([^']+)'")

# Blogger allows an attribute such as expr:xlink:href to set a namespaced attribute from an
# expression. XML only permits one colon in a name, so it is masked before parsing; replacing the
# second ':' with '-' keeps every offset and line number identical.
MULTI_COLON_ATTR = re.compile(r"(?<=\s)([A-Za-z][\w.-]*):([A-Za-z][\w.-]*):([A-Za-z][\w.-]*)(?=\s*=)")


def line_of(text: str, pos: int) -> int:
    return text.count("\n", 0, pos) + 1


def finding(check, severity, message, line=None, hint=None):
    return {"check": check, "severity": severity, "message": message, "line": line, "hint": hint}


# --------------------------------------------------------------------- E1: well-formed XML
def mask_blogger_attribute_names(text: str):
    """Return (xml_text_for_parsing, count) with Blogger's multi-colon attribute names neutralised."""
    masked, n = MULTI_COLON_ATTR.subn(lambda m: f"{m.group(1)}:{m.group(2)}-{m.group(3)}", text)
    return masked, n


def check_xml(text: str, findings=None):
    """Parse with namespace processing on, so an undeclared prefix is caught like Blogger does."""
    parseable, masked = mask_blogger_attribute_names(text)
    if masked and findings is not None:
        findings.append(finding(
            "I1_blogger_only_attribute", "info",
            f"{masked} attribute name(s) with two colons (e.g. expr:xlink:href) are Blogger-only; "
            f"XML forbids them, so they were masked for this parse",
            None,
            "keep them: Blogger's uploader accepts this form",
        ))
    parser = expat.ParserCreate(namespace_separator=" ")
    try:
        parser.Parse(parseable, True)
        return None
    except expat.ExpatError as exc:
        message = f"not well-formed XML: {exc}"
        low = str(exc).lower()
        hint = None

        if "unbound prefix" in low:
            declared = {m.group(1) for m in DECLARED_NS.finditer(text)} | STOCK_PREFIXES
            used = {m.group(1) for m in PREFIX_USE.finditer(text)} - declared
            if used:
                p = sorted(used)[0]
                hint = (
                    f"'{p}:' is used but never declared; add xmlns:{p}='http://www.w3.org/1999/xlink' "
                    f"to the root <html> tag (that is the usual case), or stop using the prefix"
                )
            else:
                hint = "a prefixed element/attribute is used outside the declared namespaces"
        elif "undefined entity" in low:
            hint = "replace named entities such as &nbsp; or &copy; with numeric references (&#160;, &#169;)"
        else:
            hint = "an '&' or '<' in text or a script needs escaping (&amp;, &lt;) or a CDATA block"

        return finding("E1_xml_not_wellformed", ERROR, message, exc.lineno, hint)


# --------------------------------------------------------------------- structure
def includables_in(block: str, base_line: int):
    out = []
    for m in re.finditer(r"<b:includable\b([^>]*?)(/?)>", block):
        attrs = dict(ATTR.findall(" " + m.group(1)))
        out.append({
            "id": attrs.get("id", "?"),
            "empty": bool(m.group(2)),
            "line": base_line + block.count("\n", 0, m.start()),
        })
    return out


def scan(text: str):
    """Widgets and default markups with the includables they declare, plus b:include targets."""
    widgets, defaults = [], []

    for m in re.finditer(r"<b:widget\b([^>]*?)(/?)>", text):
        attrs = dict(ATTR.findall(" " + m.group(1)))
        end = text.find("</b:widget>", m.end())
        block = text[m.end():end if end != -1 else len(text)]
        widgets.append({
            "id": attrs.get("id", "?"),
            "type": attrs.get("type"),
            "line": line_of(text, m.start()),
            "includables": includables_in(block, line_of(text, m.end())),
            "includes": set(INCLUDE_NAME.findall(block)),
        })

    for m in re.finditer(r"<b:defaultmarkup\b([^>]*?)(/?)>", text):
        attrs = dict(ATTR.findall(" " + m.group(1)))
        end = text.find("</b:defaultmarkup>", m.end())
        block = text[m.end():end if end != -1 else len(text)]
        types = [t.strip() for t in (attrs.get("type") or "").split(",") if t.strip()]
        defaults.append({
            "types": types,
            "line": line_of(text, m.start()),
            "includables": includables_in(block, line_of(text, m.end())),
        })

    return widgets, defaults


# --------------------------------------------------------------------- E2/E3 duplicates
def check_duplicates(container, label, check_id, findings):
    seen = {}
    for inc in container["includables"]:
        seen.setdefault(inc["id"], []).append(inc)
    for inc_id, items in seen.items():
        if len(items) < 2:
            continue
        lines = ", ".join(str(i["line"]) for i in items)
        findings.append(finding(
            check_id, ERROR,
            f"{label} declares b:includable id='{inc_id}' {len(items)} times (lines {lines})",
            items[1]["line"],
            "Blogger allows one definition per id per widget: keep the one with markup, delete the rest",
        ))


# --------------------------------------------------------------------- overrides
def check_overrides(widgets, defaults, findings):
    by_type = {}
    for d in defaults:
        for t in d["types"]:
            by_type.setdefault(t, []).append(d)

    for w in widgets:
        if not w["type"]:
            continue
        default_defs = {}
        for d in by_type.get(w["type"], []):
            for inc in d["includables"]:
                default_defs.setdefault(inc["id"], inc)
        for inc in w["includables"]:
            other = default_defs.get(inc["id"])
            if not other:
                continue
            if other["empty"]:
                findings.append(finding(
                    "W2_override_of_empty_default", WARNING,
                    f"widget {w['id']} ({w['type']}) defines '{inc['id']}' and its default markup "
                    f"declares it empty (line {other['line']})",
                    inc["line"],
                    "normal for Blogger themes; if the uploader reports a duplicate id for this widget, "
                    f"delete <b:includable id='{inc['id']}'/> from the {w['type']} default markup",
                ))
            else:
                findings.append(finding(
                    "W1_override_of_default", WARNING,
                    f"widget {w['id']} ({w['type']}) overrides '{inc['id']}' from its default markup",
                    inc["line"],
                    "expected for a custom widget; check the override is intended",
                ))


# --------------------------------------------------------------------- E5 self-closing script
def check_self_closing_script(text, findings):
    for m in SELF_CLOSING_SCRIPT.finditer(text):
        src = re.search(r"src\s*=\s*'([^']*)'", m.group(1))
        where = src.group(1) if src else m.group(1).strip()[:60]
        findings.append(finding(
            "E5_self_closing_script", ERROR,
            f"<script .../> is self-closing ({where}); the browser reads the rest of the page as script text",
            line_of(text, m.start()),
            "close it explicitly: <script src='...'></script>",
        ))


# --------------------------------------------------------------------- E6 empty critical includable
def check_empty_critical(widgets, defaults, findings):
    by_type = {}
    for d in defaults:
        for t in d["types"]:
            by_type.setdefault(t, []).append(d)

    for w in widgets:
        own = {i["id"]: i for i in w["includables"]}
        inherited = {}
        for d in by_type.get(w["type"] or "", []):
            for inc in d["includables"]:
                inherited.setdefault(inc["id"], inc)
        for name, why in CRITICAL_INCLUDES.items():
            if name not in w["includes"]:
                continue
            candidates = [own.get(name), inherited.get(name)]
            if any(c is not None and not c["empty"] for c in candidates):
                continue
            line = next((c["line"] for c in candidates if c), None)
            findings.append(finding(
                "E6_empty_critical_includable", ERROR,
                f"widget {w['id']} includes '{name}' but no definition has markup, so {why}",
                line,
                f"add markup to <b:includable id='{name}'> or remove the b:include",
            ))


def validate(path: str):
    text = open(path, encoding="utf-8", errors="replace").read()
    findings = []

    xml_finding = check_xml(text, findings)
    if xml_finding:
        findings.append(xml_finding)

    widgets, defaults = scan(text)
    for w in widgets:
        check_duplicates(w, f"widget {w['id']}", "E2_duplicate_id_in_widget", findings)
    for d in defaults:
        check_duplicates(d, f"default markup {','.join(d['types']) or '?'}",
                         "E3_duplicate_id_in_defaultmarkup", findings)

    check_overrides(widgets, defaults, findings)
    check_self_closing_script(text, findings)
    check_empty_critical(widgets, defaults, findings)

    findings.sort(key=lambda f: (f["line"] or 0, f["check"]))
    return findings, {"widgets": len(widgets), "defaults": len(defaults)}


# --------------------------------------------------------------------- reporting
def report(path, findings, stats, as_json):
    errors = [f for f in findings if f["severity"] == ERROR]
    warnings = [f for f in findings if f["severity"] == WARNING]
    notes = [f for f in findings if f["severity"] == "info"]
    if as_json:
        return json.dumps({"file": path, "stats": stats, "errors": errors,
                           "warnings": warnings, "notes": notes}, indent=2)

    out = [f"\n{path}  ({stats['widgets']} widgets, {stats['defaults']} default markups)"]
    if not errors and not warnings:
        out.append("  ok    no problems found")
    for f in notes:
        out.append(f"  info  {f['check']}: {f['message']}")
    for f in errors:
        where = f"line {f['line']}: " if f["line"] else ""
        out.append(f"  ERROR {f['check']}: {where}{f['message']}")
        if f["hint"]:
            out.append(f"        fix: {f['hint']}")
    for f in warnings:
        where = f"line {f['line']}: " if f["line"] else ""
        out.append(f"  warn  {f['check']}: {where}{f['message']}")
    out.append(f"  {len(errors)} error(s), {len(warnings)} warning(s)")
    return "\n".join(out)


# --------------------------------------------------------------------- self test
ROOT = """<?xml version="1.0" encoding="UTF-8"?>"""

CLEAN = ROOT + """
<html xmlns='http://www.w3.org/1999/xhtml' xmlns:b='http://www.google.com/2005/gml/b'
      xmlns:data='http://www.google.com/2005/gml/data' xmlns:expr='http://www.google.com/2005/gml/expr'>
<b:defaultmarkup type='Blog'>
  <b:includable id='comments'><p>Comments</p></b:includable>
  <b:includable id='postShareButtons'><p>Share</p></b:includable>
</b:defaultmarkup>
<b:widget id='Blog1' type='Blog'>
  <b:includable id='main'><b:include name='comments'/><b:include name='postShareButtons'/>
    <script src='a.js'></script></b:includable>
</b:widget>
</html>"""

SELF_TEST_CASES = [
    # name, markup, expected errors, expected warnings
    ("clean theme", CLEAN, [], []),

    ("self-closing script",
     ROOT + """
<html xmlns='http://www.w3.org/1999/xhtml' xmlns:b='http://www.google.com/2005/gml/b'>
<b:widget id='Blog1' type='Blog'><b:includable id='main'>
<script src='https://cdn.example/x.js'/></b:includable></b:widget>
</html>""",
     ["E5_self_closing_script"], []),

    ("duplicate id inside one widget",
     ROOT + """
<html xmlns='http://www.w3.org/1999/xhtml' xmlns:b='http://www.google.com/2005/gml/b'>
<b:widget id='Blog1' type='Blog'>
  <b:includable id='main'>a</b:includable>
  <b:includable id='main'>b</b:includable>
</b:widget>
</html>""",
     ["E2_duplicate_id_in_widget"], []),

    ("duplicate id inside one default markup",
     ROOT + """
<html xmlns='http://www.w3.org/1999/xhtml' xmlns:b='http://www.google.com/2005/gml/b'>
<b:defaultmarkup type='Blog'>
  <b:includable id='comments'>a</b:includable>
  <b:includable id='comments'>b</b:includable>
</b:defaultmarkup>
</html>""",
     ["E3_duplicate_id_in_defaultmarkup"], []),

    ("widget overrides an empty default (warning only)",
     ROOT + """
<html xmlns='http://www.w3.org/1999/xhtml' xmlns:b='http://www.google.com/2005/gml/b'>
<b:defaultmarkup type='Blog'><b:includable id='comments'/></b:defaultmarkup>
<b:widget id='Blog1' type='Blog'>
  <b:includable id='comments'><p>real comments</p></b:includable>
</b:widget>
</html>""",
     [], ["W2_override_of_empty_default"]),

    ("critical include with no markup",
     ROOT + """
<html xmlns='http://www.w3.org/1999/xhtml' xmlns:b='http://www.google.com/2005/gml/b'>
<b:widget id='Blog1' type='Blog'>
  <b:includable id='main'><b:include name='postShareButtons'/></b:includable>
</b:widget>
</html>""",
     ["E6_empty_critical_includable"], []),

    ("undeclared xlink prefix",
     ROOT + """
<html xmlns='http://www.w3.org/1999/xhtml' xmlns:b='http://www.google.com/2005/gml/b'>
<b:widget id='Blog1' type='Blog'><b:includable id='main'>
<svg><use xlink:href='#i-arrow'/></svg></b:includable></b:widget>
</html>""",
     ["E1_xml_not_wellformed"], []),

    ("Blogger multi-colon attribute is tolerated",
     ROOT + """
<html xmlns='http://www.w3.org/1999/xhtml' xmlns:b='http://www.google.com/2005/gml/b'
      xmlns:expr='http://www.google.com/2005/gml/expr' xmlns:xlink='http://www.w3.org/1999/xlink'>
<b:widget id='Blog1' type='Blog'><b:includable id='main'>
<svg><use expr:xlink:href='&quot;#i-&quot; + data:link.name'/></svg></b:includable></b:widget>
</html>""",
     [], []),

    ("declared xlink prefix is fine",
     ROOT + """
<html xmlns='http://www.w3.org/1999/xhtml' xmlns:b='http://www.google.com/2005/gml/b'
      xmlns:xlink='http://www.w3.org/1999/xlink'>
<b:widget id='Blog1' type='Blog'><b:includable id='main'>
<svg><use xlink:href='#i-arrow'/></svg></b:includable></b:widget>
</html>""",
     [], []),

    ("raw ampersand",
     ROOT + """
<html xmlns='http://www.w3.org/1999/xhtml' xmlns:b='http://www.google.com/2005/gml/b'>
<b:widget id='Blog1' type='Blog'><b:includable id='main'>Tom & Jerry</b:includable></b:widget>
</html>""",
     ["E1_xml_not_wellformed"], []),
]


def self_test():
    failures = 0
    tmp = tempfile.mkdtemp(prefix="theme-validate-")
    for name, body, want_errors, want_warnings in SELF_TEST_CASES:
        path = os.path.join(tmp, re.sub(r"[^a-z0-9]+", "-", name.lower()) + ".xml")
        open(path, "w", encoding="utf-8").write(body)
        findings, _ = validate(path)
        got_e = sorted({f["check"] for f in findings if f["severity"] == ERROR})
        got_w = sorted({f["check"] for f in findings if f["severity"] == WARNING})
        if got_e == sorted(want_errors) and got_w == sorted(want_warnings):
            shown = ", ".join(got_e + got_w) or "clean"
            print(f"  ok    {name}: {shown}")
        else:
            failures += 1
            print(f"  FAIL  {name}: expected errors {want_errors or 'none'} / warnings {want_warnings or 'none'}, "
                  f"got errors {got_e or 'none'} / warnings {got_w or 'none'}")
    print(f"\n  self-test: {len(SELF_TEST_CASES) - failures}/{len(SELF_TEST_CASES)} passed")
    return 0 if not failures else 1


def main():
    ap = argparse.ArgumentParser(description="Validate Blogger theme XML before uploading it.")
    ap.add_argument("files", nargs="*", help="theme XML files (default: theme/*.xml)")
    ap.add_argument("--json", action="store_true", help="machine readable output")
    ap.add_argument("--strict", action="store_true", help="treat warnings as failures")
    ap.add_argument("--self-test", action="store_true", help="run the built-in fixtures")
    args = ap.parse_args()

    if args.self_test:
        return self_test()

    files = args.files or sorted(glob.glob(os.path.join("theme", "*.xml")))
    if not files:
        print("  no theme XML found (looked in theme/*.xml)", file=sys.stderr)
        return 1

    status = 0
    for path in files:
        findings, stats = validate(path)
        print(report(path, findings, stats, args.json))
        errors = [f for f in findings if f["severity"] == ERROR]
        warnings = [f for f in findings if f["severity"] == WARNING]
        if errors or (args.strict and warnings):
            status = 1
    return status


if __name__ == "__main__":
    sys.exit(main())
