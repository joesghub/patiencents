# Patiencents

<div align="center">

<img src="apps/mobile/assets/icon.png" alt="Patiencents logo" width="240" />

**Patience pays.**

An ADHD-friendly budgeting app that turns impulse spending into patient saving.

</div>

> 🚧 **Status: early build, actively in progress.** This README is the fastest way
> to see what Patiencents is without running it. The screenshots below are from the
> live app. Built in the AI Development Residency (Week 4) as a native mobile app.

**🔗 Live demo:** <https://patiencents.vercel.app/>

## What it is

I built a demo core MVP of my Patiencents app. It has four screens that take the
user through the first core experience. Upon signing up, users are asked to confirm
their monthly income. This value is used to calculate a daily spending budget.
Whatever you don't spend from your daily budget is added to your Patience Pot. A
user has Wishlist Items that they plan to purchase when the Patience Pot can cover
the cost.

The three ideas that carry the app:

- **Today's Budget.** Your monthly income, spread into one daily spending number.
- **Patience Pot.** Whatever you don't spend from your daily budget is added to your Patience Pot.
- **Buy Day.** For items that are outside of your current Patience Pot, I look at your last 14 days of confirmed Pot deposits to determine a savings rate and generate a projected Buy Day date.

<div align="center">

<img src="apps/mobile/assets/splash-icon.png" alt="Patiencents splash" width="560" />

</div>

## See it in action

<table>
  <tr>
    <td align="center" width="33%">
      <img src="docs/screenshots/03-home.jpg" alt="Home screen" width="240" /><br/>
      <b>Home</b><br/>
      <sub>One calm Today's Budget number, with the Patience Pot growing underneath.</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/screenshots/04-transactions.jpg" alt="Transactions screen" width="240" /><br/>
      <b>Transactions</b><br/>
      <sub>Spending grouped by day, each showing the daily budget it drew from.</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/screenshots/05-savings.jpg" alt="Savings screen" width="240" /><br/>
      <b>Savings</b><br/>
      <sub>The Patience Pot day by day: saved now versus projected, pending charges counted.</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <img src="docs/screenshots/06-wishlist.jpg" alt="Wishlist screen" width="240" /><br/>
      <b>Wishlist and Buy Days</b><br/>
      <sub>Each want gets a projected Buy Day, or a "Ready to buy 🎉" once the pot covers it.</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/screenshots/02-onboarding.jpg" alt="Onboarding screen" width="240" /><br/>
      <b>Onboarding</b><br/>
      <sub>One question, your monthly income, becomes a daily budget until payday.</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/screenshots/01-sign-in.jpg" alt="Sign in screen" width="240" /><br/>
      <b>Sign in</b><br/>
      <sub>Supabase auth with per-user data isolation (row level security).</sub>
    </td>
  </tr>
</table>

## Built with

Patiencents is a React Native mobile app built with Expo and React Native Paper. I
use Supabase to host my data and auth with row level security.

| Layer | Tech | Job |
|-------|------|-----|
| App (Tier 1) | Expo + React Native (React Native Paper) | Screens and taps, on iOS/Android |
| Backend (Tier 2) | Vercel | Trusted logic: budget math, scheduled jobs, secrets |
| Data (Tier 3) | Supabase (Postgres) | Tables, auth, row-level security (source of truth) |

Palette: deep forest `#16392B`, golden accent `#F2B33D`, cream text `#F5EFE0`, and
sage `#8FCFA6`, chosen to feel calm rather than alarming.

Full reasoning, build order, and decisions live in [`docs/`](docs/):

- [`docs/architecture.md`](docs/architecture.md) for the tiers, build order, and demo-core plan
- [`docs/database.md`](docs/database.md) for the schema and ER diagram (Tier 3)
- [`docs/adr/`](docs/adr/) for the Architecture Decision Records

## Security

I learned that my database is the main security measure for my app because the user
actions are executed with Supabase's PostgREST service. I ran an audit of my current
app infrastructure and learned about the vulnerabilities any application is exposed
to on the web. My audit revealed a vulnerability in my database where outside
attackers could write to my database, filling users' accounts with fake
transactions. I fixed it with a database migration. The full write-up lives in the
[`security/`](security/) folder.

## Repository layout

```
apps/mobile/   Expo + React Native app (Tier 1)
api/           Vercel backend and logic (Tier 2)
supabase/      Migrations and seed data (Tier 3)
docs/          Architecture doc, ADRs, and these screenshots
security/      Penetration-test audit, findings, and recommendations
```

## Run it locally

```bash
cd apps/mobile
npm install
npm run web
```

Use `npm run ios` or `npm run android` for the native targets. The app needs a
Supabase project: copy `apps/mobile/.env.example` to `apps/mobile/.env` and fill in
`EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`. To populate the demo
account, create an auth user `demo@patiencents.test` and run
[`supabase/seed.sql`](supabase/seed.sql) in the Supabase SQL Editor.

## Status and scope

Early build. The first demo targets the demo-core slice recorded in
[ADR-0001](docs/adr/0001-mvp-demo-core-scope.md):

> auth → seeded transactions → three buckets → Today's Budget → Patience Pot →
> wishlist → one Buy Day

The deferred full-product vision (bank sync, push reminders, the scheduled-jobs
engine) is tracked in the ADRs.
