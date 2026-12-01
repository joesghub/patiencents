---
name: security-audit
description: >-
  Run a layered penetration test / security audit of this codebase against the
  OWASP Top 10, with a strict "verify every finding before reporting" discipline.
  Use this skill WHENEVER security is in play — the user asks to pentest, audit,
  "hack my own app", harden, or "make sure this is secure", AND proactively BEFORE
  any change that raises the stakes: connecting a real integration (Plaid,
  payments, a third-party API), handling real user data, adding auth or an Edge
  Function, exposing a new endpoint or RPC, changing RLS policies, or shipping to
  production / real users. Trigger it EVEN IF the user does not say "security",
  "pentest", or "OWASP" — phrases like "connect real users", "go live", "handle
  their bank info", "is this safe to ship", or "add login" all qualify. Also use
  it to review a specific surface (database/RLS, client bundle, config/network,
  dependencies) on request. Default to offering an audit before the app's attack
  surface grows, rather than waiting to be asked.
---

# Security Audit

Penetration-test this codebase the way a human security engineer does: map the
trust boundaries, walk a checklist against every layer, **prove each finding
before you report it**, and rank the results worst-first. Agents can parallelize
the work, but the method below is the real asset — it runs by hand too.

## How to apply

- **Full audit** — before shipping to real users or adding a sensitive feature
  (auth, payments, a bank integration, an Edge Function holding a secret). Cover
  every layer.
- **Scoped audit** — when the user names one surface ("check my RLS", "is the
  client leaking secrets"). Run just that layer's checklist.
- **Golden rule:** the agent or the grep *finds candidates*; **you** confirm them.
  A finding is not real until it is reproduced against the actual code
  (`file:line` evidence) or demonstrated. Dismiss false positives loudly — a
  pentest that reports a non-issue loses all credibility.

## The method (7 steps)

1. **Scope the surface.** Draw the data flow (client → host → API → database) and
   mark every **trust boundary** — each place untrusted input crosses in (a form,
   a URL param, an RPC call, an env var). List every entry point. Decide which
   layers are in scope.
2. **Walk each layer's checklist** (below). For each item, run the concrete
   grep/read/tool check. Record candidates, not conclusions.
3. **(Optional) Fan out to agents** — one per surface, in parallel, using the
   brief template below. Agents accelerate step 2; they do not replace step 4.
4. **VERIFY every candidate.** Re-read the cited line yourself. Resolve any two
   sources that disagree with ground truth (e.g. `git check-ignore -v <file>`,
   not an agent's say-so). Reproduce exploitable ones. Drop false positives.
5. **Record findings worst-first** — each with: severity, OWASP category,
   `file:line` evidence, one-line risk, one-line fix.
6. **Write recommendations + BDD scenarios** — one Given/When/Then per fix, so the
   fix is testable and regressions are caught.
7. **Report** to `/security/` (markdown) and mirror to the tracker (Notion, etc.).

## Per-layer checklist

Run these against the real code. The greps are what a human runs by hand; an
agent runs the same ones faster.

### Layer 1 — Database / Data source (usually the highest-value surface)
- **RLS enabled on every table?** `grep -ri "enable row level security" supabase/`
  — confirm one line per table.
- **Owner policies on every operation?** Each table needs SELECT/INSERT/UPDATE/
  DELETE scoped to the user (`auth.uid() = user_id`). A single `for all ... using
  (...) with check (...)` covers all four. Flag any missing `with check` on
  writes, any `using (true)`, any table with no `user_id` column. → **A01**
- **Privileged functions exposed?** `grep -rin "security definer" supabase/` then
  `grep -rin "revoke" supabase/`. A `SECURITY DEFINER` function in the `public`
  schema is an auto-exposed RPC that bypasses RLS; without a `REVOKE` it is
  callable by `anon`/`authenticated`. If it takes a user id as an argument, it is
  a cross-tenant write hole. → **A01**
- **Injection surface?** `grep -rin "rpc(\|sql\`\|raw(" apps/` — confirm all DB
  access goes through the parameterized query builder, not string-built SQL. → **A03**
- **IDOR:** reads should rely on RLS, not a client-side `.eq('user_id', ...)` that
  can be tampered away. Writes should stamp `user_id` from the session, never from
  client input. → **A01**
- **Secrets in SQL/seed?** `grep -rin "service_role\|secret\|password" supabase/`.

### Layer 2 — Presentation / Client
- **True secrets in the bundle?** Only public, prefixed values (e.g. `EXPO_PUBLIC_*`)
  may ship to the client. `grep -rin "service_role\|_secret\|private_key" apps/ dist/`
  — the public anon/publishable key is fine; anything else is not. → **A02/A05**
- **XSS sinks?** `grep -rin "dangerouslySetInnerHTML\|innerHTML\|eval(\|new Function\|document.write\|srcdoc\|WebView" apps/`
  — confirm user input renders only through escaping components. → **A03**
- **Input validation on write paths?** Every form that writes to the DB must bound
  its input: numbers need an **upper** bound (not just `> 0`), free text needs a
  **max length**. Unbounded values corrupt downstream math or bloat storage.
  Mirror the rule as a DB `CHECK` constraint. → **A04**
- **Client-side-only authorization?** Any action hidden in the UI must also be
  blocked server-side (by RLS or an API check). Hiding a button is UX, not
  security. → **A01**
- **Sensitive data at rest?** Only the expected session token should be in
  `localStorage`/`AsyncStorage`/`SecureStore`. → **A02**

### Layer 3 — Config / Network / Auth
- **Security headers?** Check the host config (e.g. `vercel.json`) for a `headers`
  block: `Content-Security-Policy` (with `frame-ancestors 'none'`),
  `X-Frame-Options`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`,
  `Strict-Transport-Security`. Absence of CSP + frame protection is a real
  finding. → **A05**
- **Secret hygiene (critical once the repo is public):** is `.env` gitignored AND
  untracked? Prove it: `git check-ignore -v <path>` and `git ls-files <path>`.
  Check every env-ish file (`eas.json`, CI yaml) for committed or committable
  secrets. → **A05**
- **CI leakage?** Read the workflow: no `${{ secrets.* }}` echoed to logs, no
  `pull_request_target` with untrusted input interpolated into `run:`. Pin actions
  to commit SHAs, not mutable tags. → **A05/A08**
- **Auth config:** email confirmation on? Password reset flow sane? Auth errors
  shown as a single generic message (not provider text that enables email
  enumeration)? → **A07**

### Layer 4 — Dependencies
- `npm audit` (and `--omit=dev`). Report Critical/High with the advisory id and
  what it affects; note dev/build-chain-only issues as lower risk. Don't auto-apply
  a breaking upgrade mid-audit — report it. → **A06**

## OWASP Top 10 (2021) — the shared vocabulary

Tag every finding with one of these so anyone reading knows the category instantly.

| Code | Category |
|---|---|
| A01 | Broken Access Control |
| A02 | Cryptographic Failures |
| A03 | Injection |
| A04 | Insecure Design |
| A05 | Security Misconfiguration |
| A06 | Vulnerable & Outdated Components |
| A07 | Identification & Authentication Failures |
| A08 | Software & Data Integrity Failures |
| A09 | Security Logging & Monitoring Failures |
| A10 | Server-Side Request Forgery (SSRF) |

Companion OWASP resources: **Cheat Sheet Series** (how to fix), **WSTG** (how to
test), **ASVS** (verification checklist).

## Severity — judge by impact, not by how scary it sounds

- **Critical** — remote, unauthenticated, leads to full data read/write or takeover.
- **High** — cross-tenant access, or authenticated write/read of data that isn't
  yours. (A fixed-payload cross-tenant write is High, not Critical, because there's
  no exfiltration and the payload is bounded.)
- **Medium** — missing defense-in-depth that a second mistake would turn into a
  breach (e.g. no CSP/clickjacking protection).
- **Low** — hardening gap with narrow or self-only impact (unbounded own inputs, a
  file one `git add` from leaking).
- **Info** — correct-but-implicit, or expected-default behavior worth noting.

State *why* each sits where it does. Precision here is what makes the report credible.

## Agent brief template (optional accelerator for step 3)

Spawn one agent per surface, in parallel. Each brief must say:
- the repo path and **"read-only — do not modify"**;
- the one surface it owns (Database/RLS, Presentation/Client, or Config/Network/Auth);
- "return findings with severity, OWASP category, `file:line` evidence, one-line
  risk, one-line fix";
- **"also list the controls you VERIFIED as correct"** — confirmations matter as
  much as gaps;
- "do not speculate about code you did not read."

Then **do step 4 yourself** on everything they return — including resolving any
two agents that contradict each other.

## Output

- `/security/pentest-audit.md` — the scope + the per-layer test matrix (the plan).
- `/security/pentest-findings.md` — findings worst-first, with the dismissed false
  positives listed (proof that verification happened).
- `/security/recommendations.md` — fixes + one BDD scenario each.
- Mirror to the external tracker if one is used (Notion, etc.).

## Done when

- Every reported finding has `file:line` evidence you re-checked yourself.
- Verified-correct controls are listed, not just the gaps.
- False positives are shown as dismissed, with the ground-truth check that killed them.
- Findings are ranked worst-first with a justified severity and a concrete fix.
