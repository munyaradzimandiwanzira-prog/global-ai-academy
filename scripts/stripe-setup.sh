#!/usr/bin/env bash
# Sets up Stripe for the site in the account the Stripe CLI is logged into:
#   1. Products "Global AI Academy Plus" and (unless left out) "Global AI Academy – Academy Plan"
#   2. Prices with lookup keys plus_monthly, plus_yearly (and academy_monthly, academy_yearly)
#   3. A customer-portal configuration (change card, invoices, cancel at period end, switch plan)
#   4. The webhook endpoint, with its signing secret piped straight into `wrangler secret put`
#      (the secret is never printed).
# Safe to re-run: existing products, prices and the endpoint are reused.
#
# Usage:  bash scripts/stripe-setup.sh            # sandbox / test mode (the account `stripe login` chose)
#         bash scripts/stripe-setup.sh --live     # live mode: asks for the live secret key in a hidden
#                                                 # prompt, uses it for this run only and saves it to
#                                                 # Cloudflare as STRIPE_SECRET_KEY (never printed)
#
# Academy (live classes) isn't eligible for Managed Payments, so live mode sets up Plus only.
# Set STRIPE_CARD_PLANS=plus,academy to include Academy.
set -euo pipefail
cd "$(dirname "$0")/.."

LIVE=""; [ "${1:-}" = "--live" ] && LIVE="--live"
SITE="${SITE_URL:-https://skurulearning.com}"
TAX_CODE="txcd_20060058" # Training Services - Self-study Web-based (eligible for Managed Payments)
PY=/usr/bin/python3; command -v "$PY" >/dev/null || PY=python3
# The Stripe CLI is often installed with `npm install -g` into a folder the shell doesn't search.
export PATH="$PATH:$HOME/.npm-global/bin:/opt/homebrew/bin:/usr/local/bin"
command -v stripe >/dev/null || { echo "The Stripe CLI isn't installed (https://docs.stripe.com/stripe-cli). Nothing was changed." >&2; exit 1; }
json() { "$PY" -c "import json,sys; d=json.load(sys.stdin); print(eval(sys.argv[1]))" "$1"; }
CARD_PLANS="${STRIPE_CARD_PLANS:-$([ -n "$LIVE" ] && echo plus || echo plus,academy)}"
WITH_ACADEMY=""; case ",$CARD_PLANS," in *,academy,*) WITH_ACADEMY=1 ;; esac

# Runs a Stripe CLI call. On failure, prints Stripe's own error message (never the key) and stops.
ERR_FILE=$(mktemp); trap 'rm -f "$ERR_FILE"' EXIT
stripe_or_stop() {
  local out
  if ! out=$("$@" 2>"$ERR_FILE"); then
    # Never let the error report itself fail (set -e): every step here tolerates "no match".
    local msg=""
    msg=$(grep -o '"message": *"[^"]*"' "$ERR_FILE" 2>/dev/null | head -1 | sed 's/"message": *//' || true)
    echo "Stripe CLI failed while running: $*" | sed -E 's/(sk|rk)_live_[A-Za-z0-9]+/\1_live_***/g' >&2
    if [ -n "$msg" ]; then
      echo "Stripe's message: $msg" >&2
    else
      echo "Its output was:" >&2
      sed -E 's/(sk|rk)_live_[A-Za-z0-9]+/\1_live_***/g' "$ERR_FILE" | tail -8 >&2 || true
    fi
    echo "Stopped. Nothing after this step was changed." >&2
    exit 1
  fi
  printf '%s' "$out"
}

if [ -n "$LIVE" ]; then
  # The key is read without echo, kept only in this process, and passed to the Stripe CLI per call.
  printf "Paste your Stripe LIVE secret key (Developers > API keys; starts with sk_live_ or rk_live_). It won't be shown: "
  IFS= read -rs STRIPE_LIVE_KEY; echo
  STRIPE_LIVE_KEY=$(printf '%s' "$STRIPE_LIVE_KEY" | tr -d '[:space:]')
  case "$STRIPE_LIVE_KEY" in sk_live_*|rk_live_*) ;; *) echo "That doesn't look like a live key (sk_live_... or rk_live_...). Nothing was changed." >&2; exit 1 ;; esac
  s() { stripe_or_stop stripe --api-key "$STRIPE_LIVE_KEY" "$@"; }
  # Check the key works before changing anything (listing products is something this script needs anyway).
  s products list --limit 1 >/dev/null
  NAME=$(stripe --api-key "$STRIPE_LIVE_KEY" get /v1/account 2>/dev/null | json "d.get('settings',{}).get('dashboard',{}).get('display_name') or d.get('business_profile',{}).get('name') or d.get('id')" 2>/dev/null || true)
  echo "Key accepted. Stripe account: ${NAME:-skurulearning.com} (LIVE). Card plans: $CARD_PLANS"
  printf "Continue and set up live products, prices, portal and webhook? [y/N] "; read -r OK
  [ "$OK" = "y" ] || [ "$OK" = "Y" ] || { echo "Stopped. Nothing was changed."; exit 1; }
else
  s() { stripe_or_stop stripe "$@"; }
  echo "Stripe account: $(stripe config --list 2>/dev/null | grep -m1 display_name | cut -d= -f2- | tr -d \"\' ) (test mode). Card plans: $CARD_PLANS"
fi

product_for() { # plan name description
  local id
  id=$(s products search --query "metadata['plan']:'$1'" | json "d['data'][0]['id'] if d['data'] else ''")
  if [ -z "$id" ]; then
    id=$(s products create --name "$2" --description "$3" --tax-code "$TAX_CODE" -d "metadata[plan]=$1" | json "d['id']")
    echo "  created product $2 ($id)" >&2
  else
    s products update "$id" --name "$2" --description "$3" >/dev/null
    echo "  product $2 exists ($id); name and description updated" >&2
  fi
  echo "$id"
}

price_for() { # product lookup_key cents interval
  local id
  id=$(s prices list --lookup-keys "$2" -d active=true | json "d['data'][0]['id'] if d['data'] else ''")
  if [ -z "$id" ]; then
    id=$(s prices create --product "$1" --currency usd --unit-amount "$3" -d "recurring[interval]=$4" --lookup-key "$2" -d tax_behavior=exclusive | json "d['id']")
    echo "  created price $2 ($id)" >&2
  else
    echo "  price $2 exists ($id)" >&2
  fi
  echo "$id"
}

echo "1/4 Products"
PLUS=$(product_for plus "Global AI Academy Plus" "Every course and track, unlimited AI tutor, certificate exams and Graph Lab placements.")
[ -n "$WITH_ACADEMY" ] && ACADEMY=$(product_for academy "Global AI Academy – Academy Plan" "Everything in Plus, with live classes, graded assignments and a mentor-reviewed capstone.")

echo "2/4 Prices (USD; yearly = 10 months)"
PM=$(price_for "$PLUS" plus_monthly 3500 month)
PY_=$(price_for "$PLUS" plus_yearly 35000 year)
if [ -n "$WITH_ACADEMY" ]; then
  AM=$(price_for "$ACADEMY" academy_monthly 5500 month)
  AY=$(price_for "$ACADEMY" academy_yearly 55000 year)
fi
ACADEMY_PORTAL=()
[ -n "$WITH_ACADEMY" ] && ACADEMY_PORTAL=(
  -d "features[subscription_update][products][1][product]=$ACADEMY"
  -d "features[subscription_update][products][1][prices][]=$AM"
  -d "features[subscription_update][products][1][prices][]=$AY")

echo "3/4 Customer portal"
PORTAL=$(s billing_portal configurations create \
  -d "business_profile[headline]=Global AI Academy: manage your plan" \
  -d "default_return_url=$SITE/settings#billing" \
  -d "features[payment_method_update][enabled]=true" \
  -d "features[invoice_history][enabled]=true" \
  -d "features[customer_update][enabled]=true" \
  -d "features[customer_update][allowed_updates][]=email" \
  -d "features[customer_update][allowed_updates][]=address" \
  -d "features[subscription_cancel][enabled]=true" \
  -d "features[subscription_cancel][mode]=at_period_end" \
  -d "features[subscription_update][enabled]=true" \
  -d "features[subscription_update][default_allowed_updates][]=price" \
  -d "features[subscription_update][proration_behavior]=create_prorations" \
  -d "features[subscription_update][products][0][product]=$PLUS" \
  -d "features[subscription_update][products][0][prices][]=$PM" \
  -d "features[subscription_update][products][0][prices][]=$PY_" \
  ${ACADEMY_PORTAL[@]+"${ACADEMY_PORTAL[@]}"} | json "d['id']")
echo "  portal configuration $PORTAL"
echo "$PORTAL" | npx wrangler secret put STRIPE_PORTAL_CONFIGURATION >/dev/null && echo "  saved as STRIPE_PORTAL_CONFIGURATION"

echo "4/4 Webhook endpoint"
URL="$SITE/api/payments/stripe/webhook"
EXISTING=$(s webhook_endpoints list --limit 100 | json "next((e['id'] for e in d['data'] if e['url']=='$URL'), '')")
if [ -n "$EXISTING" ]; then
  echo "  endpoint exists ($EXISTING). Its signing secret can't be read again; to replace it, delete the endpoint in the Dashboard and re-run."
else
  s webhook_endpoints create --url "$URL" --description "Global AI Academy" \
    -d "enabled_events[]=checkout.session.completed" \
    -d "enabled_events[]=checkout.session.async_payment_succeeded" \
    -d "enabled_events[]=checkout.session.async_payment_failed" \
    -d "enabled_events[]=checkout.session.expired" \
    -d "enabled_events[]=customer.subscription.created" \
    -d "enabled_events[]=customer.subscription.updated" \
    -d "enabled_events[]=customer.subscription.deleted" \
    -d "enabled_events[]=customer.subscription.paused" \
    -d "enabled_events[]=customer.subscription.resumed" \
    -d "enabled_events[]=invoice.paid" \
    -d "enabled_events[]=invoice.payment_failed" \
    | json "d['secret']" | npx wrangler secret put STRIPE_WEBHOOK_SECRET >/dev/null
  echo "  endpoint created; signing secret saved as STRIPE_WEBHOOK_SECRET"
fi
if [ -n "$LIVE" ]; then
  printf '%s' "$STRIPE_LIVE_KEY" | npx wrangler secret put STRIPE_SECRET_KEY >/dev/null && echo "Live secret key saved as STRIPE_SECRET_KEY."
  unset STRIPE_LIVE_KEY
fi
echo "Done."
