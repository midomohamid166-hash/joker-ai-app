# Joker AI Security and Release Checklist

## Controls implemented in the development branch

- Cloud API requests require a valid Supabase Auth access token. The server verifies the token against the Supabase Auth user endpoint and derives the user ID from that response; a client-supplied user ID is not trusted.
- Profile roles are server-managed. Authenticated users can read their own profile and update only `display_name`; they cannot promote themselves to moderator or admin.
- Store records and account data remain owner-scoped through Supabase Row Level Security policies.
- Durable per-user API limits are enforced by the `consume_api_rate_limit` database RPC. Current limits are configured in each API handler and are intentionally endpoint-specific.
- Security events are appended through a bounded RPC. The audit table is readable only by users whose server-managed profile role is `admin`. Request details are limited to metadata; do not log prompts, message bodies, access tokens, API keys, or uploaded content.
- API routes use same-origin / Fetch Metadata checks where applicable, no-store and anti-sniffing headers, bounded input sizes, strict action allowlists, and file signature checks for image inputs.
- Provider credentials are read from server environment variables only. The browser receives only the Supabase public anon/publishable key; never put service-role keys or provider secrets in HTML, local storage, or client bundles.
- Browser project-card labels are rendered with text nodes. Generated game previews run inside sandboxed iframes with a restrictive preview CSP.
- Supabase access and refresh tokens are stored in tab-scoped `sessionStorage`, not persistent `localStorage`. This reduces persistence after closing the tab but does not make tokens safe from an active same-origin XSS.
- Local and cloud backup exports use PBKDF2-SHA256 (310,000 iterations) and AES-256-GCM. Cloud backups are encrypted before upload; the passphrase is never sent to Supabase. Backups deliberately exclude login tokens and service credentials.
- CI runs API/server regression tests, encrypted-backup tests, shared security-helper tests, CodeQL, and dependency auditing. Dependabot checks npm and GitHub Actions updates weekly.
- Vercel Firewall has a verified Preview-only rule: POST requests under `/api/` are denied above 60 requests per minute per client IP. Its condition explicitly requires `environment = preview`; it is not intended to match Production. The project's managed SQLi/XSS signatures are currently in log mode, not deny mode.

## Required Supabase setup before enabling protected cloud APIs

Run the project schema and storefront migrations first, then apply `supabase/security-hardening.sql` in the intended Supabase project. The migration creates the profile role column, durable rate-limit table/RPC, and append-only audit table/RPC. Protected cloud APIs fail closed with HTTP 503 until the rate-limit RPC is available.

Do not apply SQL to an unknown or Production Supabase project. Verify the project URL and take a database backup before applying migrations.

## Encryption and backup scope

Supabase-managed storage encryption at rest and TLS protect hosted database traffic and stored database volumes. Encrypted Joker backup files add application-level encryption for exported snapshots. Ordinary live chat and store records are not individually encrypted by Joker before database insertion; adding field-level encryption would require routing reads and writes through a server decryption boundary and must not be enabled by changing the existing client data format in place.

The encrypted backup feature is user-triggered (download or owner-scoped cloud save). It is not a substitute for provider-managed database point-in-time recovery. Configure and verify automated Supabase backups and periodically test a restore in a non-Production project.

## Release gate — not yet cleared

- Apply and verify the Supabase hardening migration in the correct project.
- Confirm the real Vercel Preview environment has only the required server-side Groq/Gemini/Runway secrets and no service-role key in client assets.
- Wait for all security and knowledge CI workflows to finish successfully; fix every failing test or static-analysis finding.
- Run a dependency/CVE review against the deployed dependency tree and update vulnerable packages.
- Run an authorized penetration test against the Preview deployment only, within a documented scope; fix and retest findings.
- Verify account isolation with two distinct test users, rate-limit behavior, audit permissions, upload validation, backup/restore, and recovery after token expiry.
- Verify automated database backups and perform a restore drill.
- Obtain explicit approval before any Production deployment.

No Production deployment or database migration is performed by this checklist.
