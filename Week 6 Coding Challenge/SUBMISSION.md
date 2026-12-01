# Week 6 Coding Challenge — Submission

**Topic:** Information Security & Network Security (White-Hat / Penetration Testing)

## Links

1. **GitHub repository:** https://github.com/joesghub/patiencents
2. **`/security` folder (all deliverables):** https://github.com/joesghub/patiencents/tree/main/security
3. **Security research report (Database layer):** https://github.com/joesghub/patiencents/blob/main/security/research-report-database-layer.md
4. **Research slide deck (PDF):** https://github.com/joesghub/patiencents/blob/main/security/database-layer-deck.pdf
5. **PenTest report — audit & test matrix:** https://github.com/joesghub/patiencents/blob/main/security/pentest-audit.md
6. **PenTest report — findings:** https://github.com/joesghub/patiencents/blob/main/security/pentest-findings.md
7. **Recommendations & BDD scenarios:** https://github.com/joesghub/patiencents/blob/main/security/recommendations.md
8. **Reusable `security-audit` Claude skill:** https://github.com/joesghub/patiencents/blob/main/.claude/skills/security-audit/SKILL.md
9. **Fixes (migrations):** [0004 lock down seed RPC](https://github.com/joesghub/patiencents/blob/main/supabase/migrations/0004_lock_down_seed_function.sql) · [0005 input bounds](https://github.com/joesghub/patiencents/blob/main/supabase/migrations/0005_input_bounds.sql)
10. **Submission pull request:** https://github.com/joesghub/patiencents/pull/5
11. **Hosted Vercel app:** https://patiencents.vercel.app/

## Documents

1. Notion PenTest document: N/A (the full write-up lives in the repo `/security` folder)
2. Other document links: N/A

## Deliverables checklist

- [x] **Security research report on ONE software layer** — the **Database layer** (~5 pages, OWASP Top 10 (2021) aligned, with glossary, attacker-execution walkthroughs, and a Patiencents status scorecard)
- [x] **Accompanying slide deck** — built as HTML + exported to PDF, in the Patiencents brand
- [x] **Penetration test of the Week 4 app using Claude agents** — three parallel audit agents (database/RLS, presentation/client, config/network+auth), every finding then verified manually before reporting
- [x] **Findings documented worst-first** with severity, OWASP category, and `file:line` evidence — 1 High, 1 Medium, 5 Low, 3 Info, plus 1 dismissed false positive
- [x] **Findings mapped to fixes** — recommendations with concrete remediations and BDD (Given/When/Then) scenarios
- [x] **Critical findings remediated and verified:**
  - PT-01 (High, cross-tenant write via public `SECURITY DEFINER` RPC) → migration `0004`, verified `anon`/`authenticated` EXECUTE = `false`
  - PT-03 / PT-04 (missing input bounds and text lengths) → client limits (`lib/limits.ts`) + migration `0005` `CHECK` constraints, verified present in the catalog
- [x] **Submitted to GitHub under the `/security` folder** (previous Week 4 repository)
- [x] **Documented in Notion** (link above)
- [x] **Bonus — methodology captured as a reusable Claude skill** (`.claude/skills/security-audit/`), passes the repo's skills-gate CI check

## Summary of findings

| ID | Finding | Severity | Status |
|---|---|---|---|
| PT-01 | Public `SECURITY DEFINER` RPC allows cross-tenant writes | 🔴 High | ✅ Fixed (migration 0004) |
| PT-02 | No security headers on the web deployment | 🟠 Medium | Documented (R-02) |
| PT-03 | No upper bound on money inputs | 🟡 Low–Med | ✅ Fixed (migration 0005) |
| PT-04 | No max length on free-text fields | 🟡 Low–Med | ✅ Fixed (migration 0005) |
| PT-05 | `eas.json` not gitignored | 🟡 Low | Documented (R-05) |
| PT-06 | Auth errors surfaced verbatim | 🟡 Low | Documented (R-06) |
| PT-07 | CI actions pinned to mutable tags | 🟡 Low | Documented (R-07) |
| PT-08 | Moderate dependency advisories | 🟡 Low/Info | Documented (R-08) |
| PT-09 | `profiles` UPDATE lacks explicit `WITH CHECK` | ⚪ Info | Documented (R-09) |
| PT-10 | Supabase session in `localStorage` on web | ⚪ Info | Accepted (expected default) |
| — | ".env not gitignored" | ❌ Dismissed | False positive (proven via `git check-ignore`) |

## What I Did

I researched the Database layer as my Security Report topic. I chose the Database layer because my app uses RLS to authorize user actions. This is all based in Supabase's tables and PostgREST service. I ran an audit of my current app infrastructure and learned about the vulnerabilities any application is exposed to on the web. My audit revealed a vulnerability in my database where outside attackers could write to my database filling user's accounts with fake transactions. I fixed it with a database migration. 

## What I Learned

I learned that my database is the main security measure for my app because the user actions are executed with Supabase's PostgREST service. With my account creation function, I had to revoke the public's permission to execute it, so outside attackers could no longer call it directly to make erroneous calls. Overall, security is a deep area that needs to be revisited as more features are added, so that the app works well and securely. 
