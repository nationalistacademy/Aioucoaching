#!/usr/bin/env bash
set -euo pipefail

ROOT="$(git rev-parse --show-toplevel 2>/dev/null)" || {
  echo "Run this script from inside the Aioucoaching Git repository." >&2
  exit 1
}

HTML_SOURCE="$ROOT/cms/index.html"
HTML_LOCAL="$ROOT/cms/index.local.html"
CONFIG_TEMPLATE="$ROOT/cms/supabase-config.local.js.example"
CONFIG_LOCAL="$ROOT/cms/supabase-config.local.js"

for file in "$HTML_SOURCE" "$CONFIG_TEMPLATE"; do
  if [[ ! -f "$file" ]]; then
    echo "Required file not found: $file" >&2
    exit 1
  fi
done

if [[ -e "$HTML_LOCAL" || -e "$CONFIG_LOCAL" ]]; then
  echo "Local files already exist. Refusing to overwrite them:" >&2
  [[ ! -e "$HTML_LOCAL" ]] || echo " - $HTML_LOCAL" >&2
  [[ ! -e "$CONFIG_LOCAL" ]] || echo " - $CONFIG_LOCAL" >&2
  echo "Back them up or remove them manually, then rerun." >&2
  exit 1
fi

cp "$HTML_SOURCE" "$HTML_LOCAL"
python3 - "$HTML_LOCAL" <<'PY'
from pathlib import Path
import sys

path = Path(sys.argv[1])
html = path.read_text(encoding="utf-8")
source = '<script src="./supabase-config.js"></script>'
target = '<script src="./supabase-config.local.js"></script>'
if html.count(source) != 1:
    raise SystemExit("Could not find exactly one hosted config script tag; local HTML was not rewritten.")
path.write_text(html.replace(source, target), encoding="utf-8")
PY

cp "$CONFIG_TEMPLATE" "$CONFIG_LOCAL"
echo "Created local-only CMS files:"
echo " - cms/index.local.html"
echo " - cms/supabase-config.local.js"
echo
echo "Edit cms/supabase-config.local.js and paste the local anon key from 'supabase status'."
echo "Do not paste a hosted service-role/secret key. This local page is configured for localhost only."
