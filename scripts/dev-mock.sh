#!/usr/bin/env bash
# Runs the built worker on :8787 with a local D1 and a scripted OpenAI stand-in on :9911 (no real AI calls).
# Usage: npm run build && bash scripts/dev-mock.sh   (then node tests/e2e-teaching.mjs)
set -euo pipefail
cd "$(dirname "$0")/.."
node tests/mock/openai-mock.mjs > /tmp/gaa-openai-mock.log 2>&1 &
node tests/mock/stripe-mock.mjs > /tmp/gaa-stripe-mock.log 2>&1 &
# A "live" mock key so card checkout is open to everyone locally; the API itself is the mock on :12111.
{ grep -v "^OPENAI_API_KEY\|^OPENAI_BASE_URL\|^STRIPE_" .dev.vars 2>/dev/null || true; printf "OPENAI_API_KEY=test\nOPENAI_BASE_URL=http://127.0.0.1:9911\nSTRIPE_SECRET_KEY=sk_live_mock\nSTRIPE_WEBHOOK_SECRET=whsec_e2e_test_secret\nSTRIPE_API_BASE=http://127.0.0.1:12111\nSTRIPE_CARD_PLANS=plus,academy\nPAPERS_HF_URL=http://127.0.0.1:9911/papers/hf\nPAPERS_ARXIV_URL=http://127.0.0.1:9911/papers/arxiv\nPAPERS_ARXIV_HTML_URL=http://127.0.0.1:9911/papers/html\nSECWATCH_SOURCE_BASE=http://127.0.0.1:9911/secwatch\n"; } > dist/global_ai_academy/.dev.vars
npx wrangler d1 migrations apply global_ai_academy --local --persist-to .wrangler/state
exec npx wrangler dev -c dist/global_ai_academy/wrangler.json --local --port 8787 --local-upstream 127.0.0.1:8787 --persist-to .wrangler/state --test-scheduled
