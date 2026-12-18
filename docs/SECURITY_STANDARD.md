# Web Application Security Standard (7-Layer Baseline)

Reusable security baseline for full-stack TypeScript web applications (**Next.js App Router + PostgreSQL / Supabase + Vercel + Cloudflare**). Apply this checklist before launching any environment to production.

---

## Layer 1 — Edge & Network Perimeter (Cloudflare + Vercel)

- [ ] **DNS & Proxy**: Proxy public web traffic through Cloudflare with **SSL/TLS mode set to `Full (Strict)`** (never `Flexible` to avoid redirect loops and unencrypted origin hops).
- [ ] **TLS Enforcement**: Enable **Always Use HTTPS**, **Minimum TLS 1.2**, and **Automatic HTTPS Rewrites**.
- [ ] **WAF Rate Limiting**: Protect authentication and sensitive endpoints (`/api/*/auth/login`, password reset, uploads) at the edge (e.g., max 5 requests per 10 minutes per IP on login).
- [ ] **Bot & Scanner Mitigation**: Enable **Bot Fight Mode** and block common scanner probes (`/.env`, `/wp-admin`, `/phpmyadmin`, `*.php`).
- [ ] **Zero Trust Admin Gate (Recommended)**: Put **Cloudflare Zero Trust Access** (OTP email or SSO policy) in front of `/admin*` so unauthenticated attackers never reach the origin login handler.
- [ ] **Platform Firewall**: Enable **Vercel Firewall** and keep **Attack Challenge Mode** ready for anomalous traffic spikes.

---

## Layer 2 — Browser & HTTP Security Headers

Apply via `next.config.ts` (`headers()`):

- [ ] `Strict-Transport-Security: max-age=31536000; includeSubDomains`
- [ ] `X-Content-Type-Options: nosniff`
- [ ] `X-Frame-Options: DENY`
- [ ] `Referrer-Policy: strict-origin-when-cross-origin`
- [ ] `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- [ ] `Content-Security-Policy` (explicit per-origin directives):
  - `default-src 'self'`
  - `frame-ancestors 'none'`
  - `base-uri 'self'`
  - `form-action 'self'`
  - `object-src 'none'`
  - Explicit `img-src`, `script-src`, and `connect-src` allowlists (include `upgrade-insecure-requests` in production)
- [ ] `X-Robots-Tag: noindex, nofollow` on `/admin/*` and `/api/*`.
- [ ] **Strict CORS**: Allowlist explicit origins (`NEXT_PUBLIC_SITE_URL`, `VERCEL_URL`, matching `host`), never wildcard `*` when `Access-Control-Allow-Credentials: true` is enabled.

---

## Layer 3 — Authentication, Sessions, CSRF & RBAC

- [ ] **Password Hashing**: Use **scrypt** or **Argon2id** with per-user cryptographic random salts and `crypto.timingSafeEqual`. Never use plain SHA-256/MD5.
- [ ] **Signed Session Cookies**: Store tokens in `HttpOnly`, `SameSite=Lax` (or `Strict`), `Secure` (production) cookies signed with HMAC-SHA256 using an environment secret of at least 256 bits (`32+` bytes).
- [ ] **Instant Session Revocation**: Persist `session_version` on the `users` table, embed it inside signed session tokens, verify on every authenticated request, and increment it on logout, password change, or privilege change.
- [ ] **CSRF Protection**: Require a session-bound `x-csrf-token` (signed with `HMAC-SHA256`) plus `Origin` validation on every state-changing endpoint (`POST`, `PATCH`, `PUT`, `DELETE`, including `logout`).
- [ ] **Server-Side RBAC**: Enforce role checks (`admin` vs `editor` vs `customer`) inside every API route and server action — never rely only on UI visibility. Reserve destructive operations (`DELETE`) for `admin`.
- [ ] **Persistent Rate Limiting**: Back login rate limiters with durable storage (PostgreSQL or Redis) so serverless cold starts/scaling cannot bypass attempt counters. Resolve client IP from trusted proxy headers first (`cf-connecting-ip` -> `x-vercel-forwarded-for` -> `x-real-ip` -> `x-forwarded-for`).

---

## Layer 4 — Input Validation & File Uploads

- [ ] **Schema Validation Everywhere**: Validate every `body`, route `params`, `query`, cookie payload, and environment boundary with **Zod**.
- [ ] **SQL Injection Prevention**: Use 100% parameterized queries (`$1, $2...`). Never concatenate user input into SQL strings.
- [ ] **Safe URLs**: Reject `javascript:`, `data:`, path traversal (`..`, `\`), and protocol-relative URLs (`//evil.com`). Restrict external media URLs to trusted HTTPS hosts.
- [ ] **Hardened File Uploads**:
  - Check `file.size` against the byte limit **before** calling `file.arrayBuffer()`.
  - Verify real binary **magic bytes** (`FF D8 FF` JPEG, `89 50 4E 47` PNG, `RIFF....WEBP` WebP) — never trust `file.type` or file extension.
  - Generate random UUID filenames (`crypto.randomUUID()`).
  - Store uploads in cloud object storage (e.g., Supabase Storage), never ephemeral serverless local disk in production.
  - Disable `dangerouslyAllowSVG` once raster product assets replace placeholder SVGs.

---

## Layer 5 — PostgreSQL, Supabase RLS & Serverless Pooling

- [ ] **Row Level Security (Default-Deny)**: Enable RLS on **every** public-schema table and revoke `anon`/`authenticated` privileges whenever data is accessed exclusively through the Next.js server backend:

```sql
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE security_rate_limits ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated;
```

- [ ] **Environment Isolation**: Maintain three strictly isolated environments:
  1. **Local**: Local PostgreSQL + `.env.local` (gitignored)
  2. **Dev / Preview**: Dedicated dev Supabase project + `.env.dev` (gitignored) + Vercel Preview env
  3. **Production**: Dedicated production Supabase project + Vercel Production env (credentials never shared across environments)
- [ ] **Serverless Connection Pooling**: Route serverless runtime queries through Supabase Supavisor **Transaction Mode (port `6543`)**, limit `max` connections per Lambda (`2–3`), set short idle timeouts (`5s`), enable `allowExitOnIdle: true`, and reuse a single transaction `client` instead of checking out multiple pool connections concurrently.
- [ ] **Audit Logging**: Record sensitive admin events (`auth.login`, `auth.logout`, `*.create`, `*.update`, `*.delete`, `media.upload`) in `admin_audit_logs` with keyed HMAC-SHA256 IP hashes (`HMAC(AUTH_SIGNING_SECRET, ip)`).

---

## Layer 6 — Secrets Management & Error Hygiene

- [ ] **Zero Secrets in Git**: Ignore all `.env*` files except `.env.example` (placeholders only) and keep spreadsheets/exports in gitignored folders.
- [ ] **Production Fail-Fast**: Never use fallback signing secrets in production (`AUTH_SIGNING_SECRET` must be >= 32 chars).
- [ ] **Safe Error Messages**: Never expose env var names (`DATABASE_URL`), local filenames (`.env.local`), CLI commands, SQL errors, or stack traces in HTTP responses or UI components in production.
- [ ] **Credential Rotation**: Immediately rotate database passwords, API service keys, and signing secrets if exposed in screenshots, chat logs, or terminals.

---

## Layer 7 — CI/CD, Dependencies & Observability

- [ ] **Automated CI Gate**: Run `eslint`, `tsc --noEmit`, `next build`, and `npm audit --omit=dev --audit-level=high` on pushes and PRs to both `dev` and `main`.
- [ ] **Supply Chain Hygiene**: Enable **GitHub Dependabot** alerts/PRs and **GitHub Secret Scanning** on the repository.
- [ ] **Backups**: Schedule periodic `pg_dump` exports when running on free database tiers that do not include automated Point-in-Time Recovery (PITR).
- [ ] **Privacy-Friendly Analytics**: Track traffic, top products, devices, and UTM referrers (`?utm_source=instagram&utm_medium=bio`) using **Vercel Web Analytics** or **Cloudflare Web Analytics**.
