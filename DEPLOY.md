# Deploying Global AI Academy to Cloudflare

Everything runs on Cloudflare's free tier: one **Worker** serves the API and the React app, and **D1** (serverless SQLite) is the database. Budget about 15 minutes for the first deploy.

## 0. Prerequisites

- Node.js 20+ and a free Cloudflare account
- From the project folder: `npm install`

## 1. Sign in and create the database

```bash
npx wrangler login
npx wrangler d1 create global_ai_academy
```

Copy the `database_id` it prints into `wrangler.jsonc`, replacing `00000000-0000-0000-0000-000000000000`. Then create the tables:

```bash
npm run db:migrate:remote
```

## 2. Add secrets

Secrets are encrypted by Cloudflare and never appear in code or Git. Each command asks you to paste the value.

```bash
npx wrangler secret put ADMIN_EMAILS            # comma-separated emails that become admin on sign-up (kept out of Git)
npx wrangler secret put OPENAI_API_KEY          # required for Coach Zuva, Professor Zuva and teacher AI tools
npx wrangler secret put BREVO_API_KEY           # verification, password-reset and waitlist emails (Brevo → SMTP & API → API keys)
npx wrangler secret put PAYNOW_INTEGRATION_ID   # optional: Paynow (EcoCash, OneMoney, cards)
npx wrangler secret put PAYNOW_INTEGRATION_KEY
npx wrangler secret put JUDGE0_API_KEY          # optional: server-side Java/Kotlin/C++/PHP runner
```

Without a secret, its feature switches off gracefully. The app still works and tells learners what isn't available yet. `GET /api/health` shows which features are on.

## 3. Deploy

```bash
npm run deploy
```

The site is live at **https://skurulearning.com** (custom domain on the Worker; `www` redirects to it, and the `workers.dev` address is switched off). Sign up with an address listed in the `ADMIN_EMAILS` secret to become the first admin automatically.

## 4. Set your public URL

Edit `vars` in `wrangler.jsonc`, then run `npm run deploy` again:

| Var | Set to |
|---|---|
| `APP_URL` | Your public address, e.g. `https://globalaiacademy.co.zw`. Email links and Paynow redirects use it. Until it's set, the app uses the address it was reached on. |
| `EMAIL_FROM` | A sender verified in Brevo. Set to `admin@skurulearning.com`; the skurulearning.com domain is authenticated in Brevo (Brevo code, two DKIM CNAMEs and DMARC in Cloudflare DNS, 29 Oct 2026). |
| `OPENAI_MODEL` | Quiz/code hints and teacher tools. `gpt-5.4-mini` (fast, low reasoning effort). |
| `ZUVA_MODEL` | Zuva, the tutor agent, plus its experiment planner and quiz maker. `gpt-5.5`, called through the Responses API so it can reason while using tools (low effort for children, medium for adult learners). |
| `ZUVA_FAST_MODEL` | Zuva's background jobs (memory curation, conversation summaries). `gpt-5.4-mini`. |
| `ZUVA_TRANSCRIBE_MODEL` | Speech-to-text for dictation. `gpt-transcribe`. |
| `ESL_TTS_MODEL` | Optional. Zuva's reading voice in the English course. Defaults to `gpt-4o-mini-tts`. OpenAI shuts its speech models down on 6 Jan 2027; before then, move to the replacement OpenAI names (the browser voice is used automatically if speech fails). |
| `ESL_TTS_VOICE` | Optional. Default `coral`. |
| `ESL_IMAGE_MODEL` | Optional. Pictures for words outside the emoji set and Zuva-made games. Default `gpt-image-2` (low quality, cached forever). |
| `ESL_TTS_DAILY_LIMIT` / `ESL_IMAGE_DAILY_LIMIT` | Optional cost caps for new (uncached) speech clips and pictures per day. Defaults 3000 and 150. |
| `JUDGE0_URL` | Your Judge0 endpoint, if you use one |

The OpenAI project behind `OPENAI_API_KEY` must have access to all four models, plus `omni-moderation-latest` (used for every child message), and the speech and image models above for the English course.

### Zuva and MCP

- Zuva's memory lives in D1 (migration `0004_zuva.sql`): profile, typed memories (max 60 per learner, expire after 180 days for children and 365 for adults), and threads (deleted after 90 days idle). Learners manage it in **Settings → What Zuva remembers**, and it is included in the account data export.
- The academy's catalogue is also a public, read-only **MCP server** at `https://skurulearning.com/api/mcp` (spec 2026-07-28, with 2025-03-26 to 2025-11-25 still accepted). Tools: `search_lessons`, `get_track_outline`, `list_kids_games`, `find_experiments`, `get_experiment`. It holds no user data, rejects cross-origin browser calls and is limited to 120 requests a minute per IP. Zuva uses the same tools in-process.

## 5. Custom domain (optional)

1. Add your domain to Cloudflare (Websites → Add a site) and point its nameservers to Cloudflare. For `.co.zw`, ask your registrar to change the nameservers.
2. Workers & Pages → **global-ai-academy** → Settings → Domains & Routes → **Add custom domain**.
3. Set `APP_URL` to that domain and deploy again.

## 6. Paynow

1. In the Paynow merchant dashboard, create an integration and copy its **Integration ID** and **Integration Key** into the secrets above.
2. The app sends Paynow these URLs automatically on each payment:
   - Result (webhook): `https://<your-domain>/api/payments/paynow/result`
   - Return: `https://<your-domain>/billing/return`
3. Paynow integrations start in **test mode**. Make a test payment, then ask Paynow to activate live mode.

Paynow has no automatic recurring billing, so a "monthly subscription" is a 31-day plan per payment: learners get a reminder and pay again each month. Each settled payment credits the learner's teachers with the commission rate in Admin → Finance (10% by default). Money received another way (bank transfer, cash) is recorded in Admin → Finance → Record a payment, which activates the plan and pays commission the same way.

Webhooks are checked with Paynow's SHA-512 hash and the paid amount must match before a plan is extended. Learners can also pay by mobile money directly on the pricing page (express checkout).

## 7. Email (Brevo)

Email is sent from `admin@skurulearning.com` (`EMAIL_FROM` in `wrangler.jsonc`). The skurulearning.com domain is authenticated in Brevo (DKIM and DMARC in Cloudflare DNS), so email works as soon as `BREVO_API_KEY` is set. Mail *to* admin@skurulearning.com arrives through Cloudflare Email Routing; the contact form and security reports go there (`SITE.contact.email` in `shared/config.ts`).

## Updating

```bash
npm test && npm run deploy
```

Migrations so far: `0001_init.sql` (core) and `0002_growth.sql` (waitlist, promo codes, trials, scholarships, live sessions, projects, capstones, learner reports). `npm run db:migrate:remote` applies whichever are missing. New migrations go in `migrations/` as `0003_*.sql` and are applied with `npm run db:migrate:remote` **before** deploying the code that needs them.

**Rollback:** `npx wrangler rollback` restores the previous version immediately.

## Continuous deployment (optional)

`.github/workflows/ci.yml` type-checks, tests and builds every push. To deploy automatically from `main`:

1. Create a Cloudflare API token from the "Edit Cloudflare Workers" template.
2. Add it as the `CLOUDFLARE_API_TOKEN` repository secret in GitHub.

## Operations

- **Logs:** `npx wrangler tail`, or Workers → Observability in the dashboard.
- **Backups:** D1 Time Travel restores to any minute in the last 30 days: `npx wrangler d1 time-travel restore global_ai_academy --timestamp=<ISO time>`.
- **Database console:** `npx wrangler d1 execute global_ai_academy --remote --command "SELECT COUNT(*) FROM users"`.
- **Free-tier headroom:** Workers allows 100k requests a day. D1 allows 5 GB, 5M row reads and 100k writes a day. Code runs in learners' browsers, so it costs nothing on the server.
