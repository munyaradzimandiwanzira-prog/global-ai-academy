interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  APP_NAME: string;
  APP_URL: string;
  OPENAI_MODEL: string;
  /** Model for the Zuva agent (tool calling). Defaults to gpt-5.4-mini. */
  ZUVA_MODEL?: string;
  /** Background Zuva jobs (memory curation, summaries). */
  ZUVA_FAST_MODEL?: string;
  /** Speech-to-text model for dictation. Defaults to gpt-transcribe. */
  ZUVA_TRANSCRIBE_MODEL?: string;
  /** English course: speech model and voice, picture model, and daily caps on new (uncached) clips and pictures. */
  /** "speech" forces the retiring /v1/audio/speech model; otherwise Zuva speaks through the Realtime model. */
  ESL_TTS_ENGINE?: string;
  /** Realtime voice model (default gpt-realtime-2.1-mini). */
  ESL_TTS_REALTIME_MODEL?: string;
  ESL_TTS_MODEL?: string;
  ESL_IMAGE_MODEL?: string;
  ESL_TTS_DAILY_LIMIT?: string;
  ESL_IMAGE_DAILY_LIMIT?: string;
  EMAIL_FROM: string;
  JUDGE0_URL: string;
  /** Public Turnstile site key (safe to expose). Bot checks switch on once this and the secret are set. */
  TURNSTILE_SITE_KEY?: string;
  /** Site-wide cap on AI requests per UTC day (cost circuit breaker). */
  AI_GLOBAL_DAILY_LIMIT?: string;
  // Secrets
  /** Comma-separated admin emails. A secret so who-is-admin never appears in the public repo. */
  ADMIN_EMAILS?: string;
  OPENAI_API_KEY?: string;
  /** Test-only: point AI calls at a local mock server. Leave unset in production. */
  OPENAI_BASE_URL?: string;
  /** Test only: paper sources (Hugging Face Daily Papers, the arXiv API and arXiv HTML) on a local mock. */
  PAPERS_HF_URL?: string;
  PAPERS_ARXIV_URL?: string;
  PAPERS_ARXIV_HTML_URL?: string;
  /** Test only: every Security Watch source fetched from `${base}/<source id>` on a local mock. */
  SECWATCH_SOURCE_BASE?: string;
  BREVO_API_KEY?: string;
  /** Brevo contact list for the newsletter (a number). Until set, confirmed sign-ups wait in D1. */
  BREVO_NEWSLETTER_LIST_ID?: string;
  /** Test only: send Brevo contact calls to a mock. */
  BREVO_API_BASE?: string;
  PAYNOW_INTEGRATION_ID?: string;
  PAYNOW_INTEGRATION_KEY?: string;
  /** Stripe secret key (sk_test_… in the sandbox, sk_live_… in production). With a test key only admins see card checkout. */
  STRIPE_SECRET_KEY?: string;
  /** Signing secret of the webhook endpoint (whsec_…). */
  STRIPE_WEBHOOK_SECRET?: string;
  /** "off" hides Stripe checkout; "admins" limits it to admins. Unset = everyone once the key is live. */
  STRIPE_CHECKOUT?: string;
  /** Plans sold by card, comma-separated (e.g. "plus"). Unset = all paid plans. */
  STRIPE_CARD_PLANS?: string;
  /** "off" turns Managed Payments off (then Stripe Tax and your own registrations apply). */
  STRIPE_MANAGED_PAYMENTS?: string;
  /** Customer-portal configuration id (bpc_…), set by scripts/stripe-setup.sh. */
  STRIPE_PORTAL_CONFIGURATION?: string;
  /** Test-only: point the Stripe SDK at a local mock. Leave unset in production. */
  STRIPE_API_BASE?: string;
  JUDGE0_API_KEY?: string;
  /** 32 random bytes, base64. Encrypts two-step-login secrets at rest. */
  MFA_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;
  /** Private Ed25519 JWK (JSON) that signs certificates. Set with `npm run cert:keygen`; never commit it. */
  CERT_SIGNING_JWK?: string;
  /** Key id published in the JWKS and in every certificate's header. */
  CERT_SIGNING_KID?: string;
  /** JSON array of retired PUBLIC JWKs, kept so certificates signed before a key rotation still verify. */
  CERT_RETIRED_JWKS?: string;
}
