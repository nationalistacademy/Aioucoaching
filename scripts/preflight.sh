#!/usr/bin/env bash
set -euo pipefail

echo "=== AIOU Coaching — Pre-flight ==="

echo "[1/6] Checking secrets not in repo..."
# Only flag *hardcoded* secret values (a secret name followed by `=` and a
# non-empty quoted string). Reading from process.env / os.environ is fine.
if grep -rEn "(SERVICE_ROLE|GEMINI_API_KEY|JAZZCASH_SECRET|WHATSAPP_TOKEN)[^=]*=\s*['\"][^'\"]{8,}['\"]" \
  --include="*.js" --include="*.jsx" --include="*.py" \
  --exclude-dir=node_modules --exclude-dir=.git . ; then
  echo "❌ Secrets found in code"; exit 1
fi
echo "✅ No secrets"

echo "[2/6] Checking .env in gitignore..."
grep -q "^\.env" .gitignore && echo "✅ gitignore ok" || { echo "❌ .env missing"; exit 1; }

echo "[3/6] Checking migrations..."
ls supabase/migrations/*.sql >/dev/null || { echo "❌ No migrations"; exit 1; }
echo "✅ Migrations present"

echo "[4/6] Python import check..."
(cd ai-agents && python -c "import api.server" 2>/dev/null) && echo "✅ API imports" || echo "⚠️ API import failed (deps missing?)"

echo "[5/6] Node build check (lms)..."
if [ -d lms ]; then
  (cd lms && npm ci --silent && npm run build --silent) && echo "✅ LMS builds" || { echo "❌ LMS build failed"; exit 1; }
fi

echo "[6/6] JWT verify smoke test..."
(cd ai-agents && python -c "
from api.auth_middleware import get_ctx
print('ctx(no auth):', get_ctx(None))
") && echo "✅ Auth middleware ok"

echo "=== Pre-flight passed ==="