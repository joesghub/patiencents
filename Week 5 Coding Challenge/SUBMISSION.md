# Week 5 Coding Challenge — Submission

## Links

1. **GitHub repository:** https://github.com/joesghub/patiencents
2. **CI workflow file:** https://github.com/joesghub/patiencents/blob/main/.github/workflows/ci.yml
3. **CI runs (Actions tab):** https://github.com/joesghub/patiencents/actions
4. **Pull request showing a check that failed on purpose:** https://github.com/joesghub/patiencents/pull/2
5. **Manual test scenarios:** https://github.com/joesghub/patiencents/blob/main/Week%205%20Coding%20Challenge/manual-tests.md
6. **Hosted Vercel app:** https://patiencents.vercel.app/

## Documents

1. Notion document links: N/A
2. Other document links: N/A

## Deliverables checklist

- [x] CI/CD pipeline on GitHub Actions, runs on every push and pull request
- [x] At least 3 checks drawn from MVP requirements — **4 implemented:** Unit tests, Type check, Web build, Skills gate
- [x] Gate-check on the Week 1 Claude Skills (`scripts/check-skills.mjs` validates each `.claude/skills/*/SKILL.md`)
- [x] Watched the checks run on a real push (all green)
- [x] Proved a check that should fail does fail (deliberately broke the budget math on PR #2 → Unit tests went red → reverted → green)
- [x] 2 manual test case scenarios written and run on the live app (see manual-tests.md) — both PASS, one real defect found

## Screenshots

### CI pipeline catching a deliberate break
The budget math was broken on purpose (removing the pot-savings subtraction) to prove the pipeline catches failures.

![PR #2 — 2 checks failing after the deliberate break](img/unit-1.png)

![The deliberate one-line break in budget.ts (line 86)](img/unit-2.png)

![Unit tests job log — 2 failed, 25 passed, exit code 1](img/unit-3.png)

### Manual test MT-01 — adding a transaction lowers the budget
![Transactions ledger — "GTA 6" −$50 confirmed, under the Nov 21 daily budget of $174.95](img/transactions-mt01.jpg)

### Manual test MT-02 — Buy Day projection and the wishlist defect
![Wishlist — three items all "Ready to buy" ($325 of items on a ~$268 pot), while GTA 8 ($2,000) and Test-400 ($400) show price-scaled Buy Day dates](img/wish-1.png)

## What I Did

This week I built out my testing infrastructure. A GitHub Actions yml file builds out the temporary environment needed to test the latest updates to my code. What we accomplish is running tests that ensure fundamental aspects of my app are working as expected. The various tests I built validate core functionality like budgeting math, savings accounting, and purchase projections. 


## What I Learned

I learned that testing at first doesn't seem valuable because most of the functions you've built work correctly. However, when you make changes down the line, the tests that you had previously set up prevent a build being pushed where core functionality is broken. I began to see tests as a way to ensure the core experience is protected when changes or updates to other areas are made. I learned that Github Actions rents out small machines to facilitate testing on our behalf for free. In my pipeline Vercel is connected to my Github repo so when I push changes a new deployment is built. However, with my tests, I ensure a broken build will never be merged preventing Vercel from deploying a broken app. Also my Wishlist feature only looks at wishlist items individually, so it does not take into account all the wishlist items in relationship to the Patience Pot. In future versions, I want the Wishlist to create projections that take into account existing Wishlist items and their prioritization against dates. 