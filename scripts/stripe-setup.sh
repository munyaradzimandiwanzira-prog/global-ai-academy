#!/usr/bin/env bash
# Sets up Stripe for the site in the account the Stripe CLI is logged into:
#   1. Products "Plus" and "Academy" (tax code eligible for Managed Payments)
#   2. Prices with lookup keys plus_monthly, plus_yearly, academy_monthly, academy_yearly
#   3. A customer-portal configuration (change card, invoices, cancel at period end, switch plan)
#   4. The webhook endpoint, with its signing secret piped straight into `wrangler secret put`
#      (the secret is never printed).
# Safe to re-run: existing products, prices and the endpoint are reused.
#
# Usage:  bash scripts/stripe-setup.sh            # sandbox / test mode
#         bash scripts/stripe-setup.sh --live     # live mode, when you're ready to take real payments
set -euo pipefail
cd "$(dirname "$0")/.."

LIVE=""; [ "${1:-}" = "--live" ] && LIVE="--live"
SITE="${SITE_URL:-https://skurulearning.com}"
TAX_CODE="txcd_20060058" # Training Services - Self-study Web-based
PY=/usr/bin/python3; command -v "$PY" >/dev/null || PY=python3
s() { stripe $LIVE "$@"; }
json() { "$PY" -c "import json,sys; d=json.load(sys.stdin); print(eval(sys.argv[1]))" "$1"; }

echo "Stripe account: $(stripe config --list 2>/dev/null | grep -m1 display_name | cut -d= -f2- | tr -d \"\' ) ${LIVE:-(test mode)}"

product_for() { # plan name description
  local id
  id=$(s products search --query "metadata['plan']:'$1'" | json "d['data'][0]['id'] if d['data'] else ''")
  if [ -z "$id" ]; then
    id=$(s products create --name "$2" --description "$3" --tax-code "$TAX_CODE" -d "metadata[plan]=$1" | json "d['id']")
    echo "  created product $2 ($id)" >&2
  else
    echo "  product $2 exists ($id)" >&2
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
PLUS=$(product_for plus "Plus" "Every course and track, unlimited AI tutor, certificate exams and Graph Lab placements.")
ACADEMY=$(product_for academy "Academy" "Everything in Plus, with live classes, graded assignments and a mentor-reviewed capstone.")

echo "2/4 Prices (USD; yearly = 10 months)"
PM=$(price_for "$PLUS" plus_monthly 3500 month)
PY_=$(price_for "$PLUS" plus_yearly 35000 year)
AM=$(price_for "$ACADEMY" academy_monthly 5500 month)
AY=$(price_for "$ACADEMY" academy_yearly 55000 year)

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
  -d "features[subscription_update][products][1][product]=$ACADEMY" \
  -d "features[subscription_update][products][1][prices][]=$AM" \
  -d "features[subscription_update][products][1][prices][]=$AY" | json "d['id']")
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
echo "Done."
