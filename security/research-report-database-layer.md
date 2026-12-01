# Securing the Database Layer

**A security research report — Information & Network Security**
**Author:** Joe R · **Date:** 2026-11-30 · **Case study:** Patiencents (Supabase/Postgres)
**Standards referenced:** OWASP Top 10 (2021), OWASP Cheat Sheet Series, OWASP ASVS

> **How to read this report.** The body describes the database layer in general, the
> way any security reference would. Wherever Patiencents is involved, a note marked
> **In Patiencents** tells you whether the point is something the app has already
> handled, something still open, or something for later. For a single at-a-glance
> answer to "what have I done and what is left," jump to the **scorecard in §5.8**.

---

## 1. Introduction

Every application is, at bottom, a guardian of data. The user interface can be
polished and the business logic correct, but if the **database layer**, the place
where data finally comes to rest, is poorly defended, an attacker who reaches it can
read, alter, or destroy everything the application exists to protect. This report
examines the database layer specifically: what it is, the ways it is attacked, why it
is uniquely hard to secure, and the concrete principles a development team should
follow to defend it, according to OWASP.

The report uses **Patiencents**, an ADHD budgeting app built on Supabase (a hosted
service that runs a PostgreSQL database for you), as a running example. Patiencents is
a useful case study because it pushes its security *into* the database layer using a
PostgreSQL feature called **Row-Level Security (RLS)**, a rule the database applies to
filter which rows each user is allowed to touch, rather than relying on application
code to decide who sees what. That design choice makes the database layer the single
most important security boundary in the whole system, which is exactly why it deserves
close study.

> ### Key terms used in this report
> A plain-language reference. Each is also defined inline the first time it appears.
>
> | Term | What it means, in one sentence |
> |---|---|
> | **PostgreSQL / Postgres** | A widely used open-source database, the program that stores the app's data in tables. |
> | **Supabase** | A hosted service that runs a Postgres database for you and wraps it in an auto-generated API and a login system. |
> | **PostgREST** | A program (part of Supabase) that reads your database tables and automatically turns each one into a web address, so there is no hand-written server in between. |
> | **Row-Level Security (RLS)** | A database rule that filters rows per user, e.g. "you may only see rows where `user_id` equals *your* id." Enforced by the database itself, on every query. |
> | **Policy** | One RLS rule, written per table and per operation (SELECT / INSERT / UPDATE / DELETE). No policy means no access. |
> | **GRANT / REVOKE** | SQL commands that hand out or take away permission to use a table or function. |
> | **JWT (JSON Web Token)** | A small signed token the app carries to prove *who the logged-in user is*; the database reads the identity out of it. |
> | **`auth.uid()`** | A function inside Supabase's database that returns *the current user's id*, taken from their JWT. RLS policies compare against it. |
> | **anon key** | The *public* key the app ships to every browser so it can talk to the API. It is meant to be seen; RLS is what keeps it safe. |
> | **`service_role` key** | The *secret* admin key that **bypasses RLS entirely**. It must never reach a browser or a public repo. |
> | **`SECURITY DEFINER` function** | A stored function that runs with *its creator's* privileges instead of the caller's, so it **bypasses RLS by design**. Powerful and easy to misuse. |
> | **`CHECK` constraint** | A rule on a column that refuses invalid data (e.g. "amount must be between 0 and 1,000,000"), enforced by the database no matter what the app sends. |
> | **Parameterized query** | A way of running SQL that keeps user input strictly as *data*, never as *code*, the main defense against SQL injection. |

---

## 2. The layer

### What happens here, from a software standpoint
The database layer is where **persistent state** lives, the data that survives after
the user closes the app, and where the rules of data access are ultimately enforced.
In a layered architecture (Presentation → Service → Domain → Data Source → Database),
the upper layers *request* data and the database layer *decides what to return and
whether to allow a change*. It is responsible for:

- **Storage and retrieval:** tables, indexes, and the query engine that answers
  `SELECT`/`INSERT`/`UPDATE`/`DELETE` (read / add / change / remove).
- **Integrity:** constraints (`NOT NULL`, `CHECK`, foreign keys, unique keys) that
  refuse invalid data regardless of what the application sends.
- **Authorization:** which user may perform which operation on which rows. In
  PostgreSQL this includes `GRANT`/`REVOKE` (handing out or taking away permission)
  and **Row-Level Security policies** that filter rows per user.
- **Executable code:** stored functions, triggers, and views that run *inside* the
  database with their own privilege rules (`SECURITY DEFINER`, which runs as the
  function's creator, versus `SECURITY INVOKER`, which runs as the caller).

#### Why this layer *is* the security boundary in Patiencents
This is the single most important idea in the report, so it is worth slowing down.

In a **traditional** web app, the browser talks to a hand-written server (Node,
Python, and so on), and *that server* is the gatekeeper. It checks "is this user
allowed to see this?" before it ever touches the database:

```
Browser  →  your server code (the gatekeeper)  →  Database
```

Patiencents has **no such middle tier**. Supabase runs **PostgREST**, a program that
reads the database schema and automatically exposes each table as a web address
(table `transactions` becomes endpoint `/transactions`). The browser talks *almost
directly* to the database:

```
Browser  →  PostgREST (auto-generated API)  →  Database
```

Because there is no gatekeeper code of your own, **the database's own rules, RLS and
GRANTs, *are* the API's security.** There is no second check behind them. And the key
the app uses to connect, the **anon key**, is *public by design*. It ships in every
browser, so anyone can copy it and send requests straight to `/transactions` from a
terminal, bypassing your screens entirely. Hiding a button in the UI therefore
protects nothing; the database must enforce every rule itself. That is the reason the
rest of this report focuses so heavily on getting the database's authorization exactly
right.

> **In Patiencents:** this is handled. RLS is on, every table has owner policies, and
> only the public anon key ships. The exact "how" and line numbers are in the §5.8
> scorecard. So the public anon key is *safe*, by design, because the four defenses in
> §5.1 are in place.

### What aspects of the network are involved
The database layer sits at the **innermost network tier**, the deepest point, behind
everything else. In a hosted stack like Patiencents, a request reaches it over three
hops:

1. **Client → edge/CDN** (Vercel) over HTTPS.
2. **Client/edge → database API** (Supabase PostgREST) over TLS, carrying a **JWT**, a
   small signed token that proves who the user is, from which the database reads
   `auth.uid()` (the user's id).
3. **API → Postgres engine** inside the provider's private network.

Two network-security facts matter. First, **transport encryption (TLS/HTTPS)**
protects data *while it travels* but says nothing about *who is allowed to ask*. That
is the database's job. Second, the database should never be exposed directly to the
public internet on its native port (5432); it should sit behind the API and a
firewall, reachable only from trusted networks. A database listening openly to the
internet is the classic catastrophic misconfiguration.

---

## 3. Vulnerabilities

Attacks on the database layer fall into recognizable families. They are organized
below by **OWASP Top 10 category** (the codes `A01` to `A10`), the security industry's
shared, numbered catalogue of the most common web risks. The numbers are just a filing
system so any two reports can be cross-referenced; you never need to memorize them.
What matters is the *mechanism*, so for each family below you get **how the attacker
actually does it** and **what it costs you**.

> **One execution method unifies most of these.** Because the anon key is public and
> there is no middle tier (§2), the attacker's move is almost always the same: *ignore
> the website, take the public key, and send crafted requests straight to the API*
> (with `curl`, Postman, or a tiny script). They never touch your UI. Keep that picture
> in mind as you read.

### 3.1 Injection (OWASP A03)
**What it is:** The application builds a database query by gluing untrusted input
directly into the SQL text, so the input can turn into *commands* instead of staying
*data*.
**How an attacker does it:** In a form field (say, email) they type `' OR '1'='1`, or
worse, `'; DROP TABLE users; --`. If the app concatenated that into
`SELECT * FROM users WHERE email = '<input>'`, the quote closes the string early and
the rest runs as code.
**Consequences:** Full read of other users' data, login bypass, data destruction, and
in some setups command execution on the server itself.
**In Patiencents (handled):** This surface is **structurally absent**. All access goes
through Supabase's **parameterized query builder**, which keeps input strictly as data
(the quotes get escaped, so `' OR '1'='1` is treated as a literal string to search
for, not code). The audit verified no raw SQL string-building exists (finding T-06,
PASS). The general lesson: parameterized queries are the single most effective defense
against injection.

### 3.2 Broken access control / authorization (OWASP A01)
The most consequential family at this layer, because the database is *where
authorization is decided*. Three common shapes:
- **Missing row ownership checks:** a query returns rows the caller shouldn't see
  because nothing filters by owner. In a PostgREST stack, forgetting **RLS** on one
  table exposes *every* row to *every* logged-in user.
- **Insecure Direct Object Reference (IDOR):** the app trusts a client-supplied id
  (`/account/123`) and fetches it without checking who owns it, so changing `123` to
  `124` returns someone else's record.
- **Privilege escalation via functions:** a `SECURITY DEFINER` function runs as its
  *creator* and therefore **bypasses RLS**; if it is left publicly callable and takes a
  target id, any caller can act on any user's data.
**How an attacker does it:** They grab the public anon key and call the API directly,
substituting someone else's id, for example `rpc('seed_starter_data', { uid: '<victim>' })`
from a terminal, or `GET /transactions` with no filter to see whether a missing policy
hands back everyone's rows.
**Consequences:** Cross-tenant data disclosure or tampering, one user reading or
editing another's records.
**In Patiencents (mostly handled, one gap found and fixed):** This is exactly where the
app's one real finding lived, **PT-01**: the `SECURITY DEFINER` function
`seed_starter_data(uid)` was publicly callable and accepted an arbitrary id, allowing
cross-tenant writes. It was fixed with a `REVOKE` (migration 0004, removing the public
permission). Meanwhile the *table* authorization was correct from day one: RLS on every
table with owner policies, so the primary isolation held.

### 3.3 Authentication weaknesses reaching the data layer (OWASP A07)
The database trusts an identity asserted by a token (the **JWT**). If that trust can be
forged, RLS is moot, because the whole model rests on `auth.uid()` being honest.
- **Weak or leaked signing keys:** if the secret used to sign JWTs (or the
  `service_role` admin key) leaks, an attacker can mint their own tokens or query as a
  super-role.
- **Over-privileged keys in the wrong place:** shipping the `service_role` key to a
  browser hands the attacker **RLS-free** access to the entire database.
**How an attacker does it:** They scan your public repo, your built JavaScript bundle,
or leaked logs for a key beginning `service_role`/`eyJ…`; finding one, they use it
directly against the API, and RLS no longer applies to them.
**Consequences:** Complete collapse of the authorization model; a forged or
super-privileged identity reads everything.
**In Patiencents (handled):** the audit confirmed only the **public anon key** is ever
shipped; no `service_role` key exists anywhere in source, bundle, or config
(`supabase.ts:8`, T-09 PASS). That is the precondition that makes publishing the repo
safe.

### 3.4 Sensitive data exposure (OWASP A02)
- **Data at rest unencrypted**, or backups stored unencrypted and world-readable.
- **Secrets in plaintext columns**, passwords not hashed, tokens stored in the clear.
- **Over-collection**, storing more sensitive data than you need enlarges the damage of
  any breach.
**How an attacker does it:** They don't attack the live app at all; they get hold of a
*copy*, a misplaced database backup/snapshot, an unencrypted disk image, or an exposed
storage bucket, and read it at leisure offline.
**Consequences:** A single disk, backup, or snapshot leak exposes everything at once.
**In Patiencents (handled by the platform):** Supabase encrypts data at rest and backups
and manages password hashing in its auth system, so this is covered without app code.
Patiencents also stores no plaintext secret of its own today. This becomes your
responsibility again at Week 7, when Plaid introduces the app's first real secret.

### 3.5 Insecure design & missing integrity constraints (OWASP A04)
The database is the last line that can *refuse bad data*. Without `CHECK` constraints,
length limits, and foreign keys, the application can write values that corrupt
downstream logic or bloat storage.
**How an attacker (or just a careless user) does it:** They submit a technically-valid
but absurd value the app forgot to bound, an income of 10 billion, or a 5-megabyte
"description", straight through the API, and the database accepts it because no
constraint says otherwise.
**In Patiencents (remediated 2026-11-30):** findings **PT-03/PT-04**, no upper bound on
money fields and no max length on text, were database-layer *design* gaps. The columns
were `numeric(12,2)` and `text` with no `CHECK`. They are now fixed in both places: client
limits in `lib/limits.ts` (`MAX_AMOUNT`, `MAX_TEXT_LEN`) and database `CHECK` constraints
(`amount_range`, `price_range`, `income_range`, `description_len`, `name_len`) added via
migration `0005` and verified present in the catalog. On first apply the `income_range`
constraint rejected a pre-existing out-of-range row, the design gap catching itself.

### 3.6 Security misconfiguration (OWASP A05)
- Database reachable on the public internet; default or weak admin credentials.
- Overly broad permissions (e.g. `GRANT ALL ... TO PUBLIC`, handing every capability to
  everyone).
- Verbose database errors returned to the client, leaking schema details.
- `SECURITY DEFINER` functions without `set search_path`, enabling *search-path
  hijacking* (tricking the function into running the attacker's look-alike objects).
**How an attacker does it:** They port-scan for a database listening on 5432 and connect
directly with `psql`; or they read a verbose error message the app returned to learn
your table names; or they exploit an over-broad `GRANT` to call something they were
never meant to.
**In Patiencents (handled):** the database is not internet-exposed (Supabase manages the
network), and both privileged functions correctly use `security definer set
search_path = ''` (`0001:84`, `0003:10,34`), a concrete example of getting this right.

### 3.7 Insufficient logging & monitoring (OWASP A09)
**What it is:** no record of who queried what. This doesn't *let* an attack in; it lets
one *continue undetected*.
**How it bites you:** a slow data exfiltration or a privilege-abuse attack runs for
months because nothing logged the unusual access, and after a breach there is no trail
to reconstruct what happened.
**In Patiencents (LATER):** Supabase provides platform logs, but the app has no custom
monitoring or alerting on sensitive tables. Reasonable to defer at this stage; worth
revisiting once real users and real money are involved.

### 3.8 Denial of service / resource abuse
**How an attacker does it:** they repeatedly call an expensive endpoint, insert huge
unbounded rows, or trigger a costly un-indexed query, exhausting storage or CPU until
the app slows or falls over.
**In Patiencents (partly handled):** PT-01's repeatable cross-tenant insert was also a
storage-bloat/DoS vector, and it is now closed. The unbounded-input angle is now closed
too, by the §3.5 `CHECK` constraints (migration `0005`).

---

## 4. Challenges of securing this layer

Why is the database layer uniquely hard to fully protect?

- **It is the highest-value target.** Everything an attacker ultimately wants lives
  here, so it attracts the most determined attacks. A defense that is "mostly right" is
  not enough when one missed policy exposes an entire table.
- **Authorization is spread across many small rules.** RLS requires a correct policy on
  *every table* for *every operation*. The security is only as strong as the single
  most-forgotten policy, and a table with RLS left *off* fails **open** (data exposed),
  not closed. One forgotten table undoes the model.
- **Privileged code is subtle.** `SECURITY DEFINER` functions are necessary (for
  triggers, for controlled escalation) but invert the normal rules: they *bypass* RLS
  by design. Getting the `GRANT`/`REVOKE` and `search_path` right on each one is easy to
  overlook, as PT-01 demonstrated in a real, shipped app.
- **The schema *is* the API in modern stacks.** With PostgREST/Supabase there is no
  server tier to add a safety net; every `public` table and function is exposed by
  default, so the default posture must be locked down explicitly.
- **Performance and security pull in opposite directions.** RLS adds a filter to every
  query; developers are tempted to bypass it "just here" with a privileged function or
  the `service_role` key, and that shortcut becomes the hole.
- **Testing authorization is harder than testing features.** A feature test confirms *I*
  can see *my* data; proving *I cannot see yours* requires deliberately adversarial
  tests that teams rarely write. The bug is invisible to normal use.
- **Secrets management is a moving target.** Keys must be rotated, scoped, and kept out
  of client bundles, repos, and logs, across every environment, forever. One leak of a
  super-role key defeats every policy at once.

The throughline: the database layer fails **silently and totally**. A broken button is
obvious; a missing RLS policy looks completely normal until the day someone queries the
table without a filter.

---

## 5. How to fix the vulnerabilities

The defensive principles below are drawn from the OWASP Cheat Sheet Series
(Authorization, SQL Injection Prevention, Database Security) and ASVS (the Application
Security Verification Standard, OWASP's checklist of security requirements). For where
Patiencents stands on each, see the **scorecard in §5.8**.

### 5.1 Enforce authorization *in* the database (least privilege)
- **Enable RLS on every table** and write owner-scoped policies for **all four
  operations**, not just `SELECT`. Default-deny: no policy means no access.
- **Scope writes server-side.** Stamp `user_id` from the authenticated session
  (`auth.uid()`), never from client input, and back it with a `WITH CHECK` clause so the
  database rejects a forged owner.
- **Lock down privileged code.** Every `SECURITY DEFINER` function must
  `REVOKE EXECUTE` from `public`/`anon`/`authenticated` unless a role genuinely needs
  it, and must `set search_path = ''`. (This is the PT-01 fix.)
- **Never ship a super-role key.** The `service_role`/admin key stays server-side only;
  clients get the scoped, RLS-bound anon key.

### 5.2 Eliminate injection structurally
- Use **parameterized queries / prepared statements** or a vetted query builder
  everywhere; never string-concatenate input into SQL.
- Prefer allow-list validation of inputs; treat all input as hostile.

### 5.3 Make the database refuse bad data (secure design)
- Add `CHECK` constraints (ranges, lengths), `NOT NULL`, foreign keys, and enums so
  invalid data is rejected at the source, independent of application code.
- Validate on the client for UX *and* in the database for safety (defense in depth).

### 5.4 Protect data at rest and secrets
- Encrypt data at rest and encrypt backups; restrict who can read snapshots.
- Hash passwords with a strong adaptive algorithm (bcrypt/argon2); never store them
  reversibly. (Managed auth like Supabase handles this for you.)
- Store only what you need; minimize sensitive columns to shrink the blast radius.

### 5.5 Harden configuration
- Keep the database off the public internet; reach it only through the API/pooler behind
  a firewall.
- Apply least-privilege `GRANT`s; never `GRANT ALL ... TO PUBLIC`.
- Return generic errors to clients; log detailed ones server-side only.

### 5.6 Log, monitor, and alert (A09)
- Record access to sensitive tables and privileged-function calls. Alert on anomalies
  (bulk reads, cross-tenant patterns). Logging turns a silent breach into a detectable
  event.

### 5.7 Test authorization adversarially
- Write tests that assert **user A cannot read or write user B's rows**. The BDD
  scenarios in Patiencents' recommendations (e.g. R-01) are exactly this. A pentest /
  security audit (following OWASP's Web Security Testing Guide) should be a scheduled,
  repeatable step, not a one-off.

### 5.8 Patiencents scorecard: what's done, what's open, what's later

This table answers the practical question directly. ✅ = already handled, ⚠️ = handled
with a minor gap, ❌ = open and on the to-do list, ⬜ = reasonable to defer.

| Defense (from §5) | Status | How it's done in Patiencents / where it lives |
|---|---|---|
| RLS enabled on every table | ✅ Done | `alter table ... enable row level security` on all four tables, `0001:55–58` |
| Owner policies on all operations | ✅ Done | Child tables use `for all` (covers SELECT/INSERT/UPDATE/DELETE); profiles has SELECT/INSERT/UPDATE, with profile deletion handled by `on delete cascade` from `auth.users`, `0001:62–78` |
| Writes scoped by the database | ✅ Done | Policies enforce `with check (auth.uid() = user_id)`, so a write with someone else's `user_id` is rejected even if the client forges it, `0001:70–78` |
| Explicit `WITH CHECK` everywhere | ⚠️ Partial | Child tables set it explicitly; `profiles` UPDATE relies on Postgres's implicit default (safe today, flagged as **PT-09** for consistency), `0001:67` |
| Privileged functions locked down | ✅ Done | Both functions use `set search_path = ''` (`0001:84`, `0003:10,34`); `seed_starter_data` EXECUTE revoked from public/anon/authenticated (migration `0004`, fixes **PT-01**) |
| No super-role key in the client | ✅ Done | Client ships only `EXPO_PUBLIC_SUPABASE_ANON_KEY`; no `service_role` anywhere, `supabase.ts:8` |
| No injection surface | ✅ Done | All access via Supabase's parameterized query builder; no raw SQL (T-06) |
| Integrity constraints (bounds, lengths) | ✅ Done | Client limits (`lib/limits.ts`) + DB `CHECK` constraints via migration `0005` (**PT-03/PT-04**) |
| Encrypted at rest, backups, password hashing | ✅ Platform | Handled by Supabase; no app code needed |
| Database off the public internet | ✅ Platform | Managed by Supabase networking |
| Logging / monitoring on sensitive tables | ⬜ Later | Platform logs exist; no custom alerting yet. Revisit with real users/Plaid. |
| Adversarial authorization tests | ⬜ Later | BDD scenarios written (R-01…); not yet automated as tests |

**Reading the scorecard:** the core isolation model (RLS, owner policies, scoped writes,
no super-key) is **done and verified**, and the input-bounds gap (PT-03/PT-04) has now
been closed as well. The only remaining items (monitoring, automated auth tests) are fair
to defer until the app has real users. Platform-level protections (encryption, network
isolation) are Supabase's job and are already in force.

---

## 6. Conclusion

The database layer is where authorization is truly decided and where a breach is most
devastating, which makes it both the most important and the most unforgiving layer to
secure. The defenses are well understood: least-privilege authorization enforced *in*
the database (RLS, scoped grants, locked-down privileged functions), parameterized
queries, integrity constraints, encrypted storage, careful secret management,
monitoring, and adversarial testing. But they must be applied *completely*, because the
layer fails silently and totally when a single rule is missed. Patiencents illustrates
both sides: a fundamentally sound RLS-first design that protected user isolation, and a
single overlooked `SECURITY DEFINER` grant (PT-01) that opened a cross-tenant write hole
until it was found and revoked. That is the database layer in one sentence: mostly right
is not the same as secure, and only disciplined, tested, least-privilege design closes
the gap.

---

### References
- OWASP Top 10 (2021): https://owasp.org/Top10/
- OWASP Cheat Sheet Series: https://cheatsheetseries.owasp.org/
- OWASP Web Security Testing Guide (WSTG): https://owasp.org/www-project-web-security-testing-guide/
- OWASP Application Security Verification Standard (ASVS): https://owasp.org/www-project-application-security-verification-standard/
- PostgreSQL Row Security Policies: https://www.postgresql.org/docs/current/ddl-rowsecurity.html
- Supabase Row Level Security: https://supabase.com/docs/guides/database/postgres/row-level-security
