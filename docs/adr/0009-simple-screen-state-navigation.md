# ADR-0009: Lightweight screen-state navigation for demo-core

## Date and status
2026-11-16. Accepted.

## Context
The app is growing from a single screen to three — an animated **Home** (big
Today's Budget + Patience Pot numbers) that taps through to a **Transactions**
list and a **Savings** ledger. That needs a way to move between screens. Until
now, App.tsx simply swapped SignIn ↔ Home with a piece of `useState`.

## Options
- **Option 1: React Navigation (native-stack).** The industry-standard RN
  navigation library.
  - Good: real stack history, back gestures, headers, deep linking; a resume-worthy skill.
  - Bad: several new dependencies and setup (NavigationContainer, screens,
    react-native-screens) for what is currently three flat screens; more to learn
    before anything renders.
- **Option 2: Expo Router (file-based).** Routes from the file system.
  - Good: modern, less boilerplate than bare React Navigation.
  - Bad: restructures the project around a routing convention; overkill for three
    screens; another paradigm to learn now.
- **Option 3: Simple screen-state router (chosen).** A `useState` holding the
  current screen name, rendered by a small switch, with `navigate` callbacks
  passed to screens.
  - Good: zero new dependencies; extends the SignIn/Home pattern already in use
    and understood; trivial to read and maintain; fast to build.
  - Bad: no built-in back stack, URL history, or gestures; would not scale to
    nested navigators or tab bars without rework.

## Decision
Use **Option 3** for demo-core. A `Main` component (rendered once the user is
signed in) holds `const [screen, setScreen] = useState('home')` and renders Home,
Transactions, or Savings, passing each a `navigate`/`onBack` callback. Shared data
(transactions, budget, pot) is fetched once in a `useBudgetData` hook and passed
down as props, so screens stay presentational.

## Consequences
**What gets easier:**
- No new dependencies; the navigation is a few lines anyone can follow.
- One data fetch feeds all screens (no refetch per screen); the derived
  budget/pot logic lives in one hook.

**What gets harder / trade-offs:**
- No real back stack or deep links; each sub-screen gets a manual back control.
- When we add tabs, nested flows, or shareable links, migrate to React
  Navigation — that will be its own ADR, superseding this one.

**Next steps:**
1. `useBudgetData` hook: fetch + compute, shared by all screens.
2. Split the current screen into Home (animated summary), Transactions (list),
   and Savings (pot ledger).
3. `Main` router in App.tsx with `screen` state and navigate callbacks.
