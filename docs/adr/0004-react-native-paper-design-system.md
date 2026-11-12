# ADR-0004: Use React Native Paper as the design system

## Date and status
2026-11-12. Accepted.

## Context
Patiencents needs a consistent, accessible, calm interface, and it needs it
quickly — this is a one-week build and the audience (people with ADHD) is
sensitive to visual noise and friction. Hand-styling every screen from bare
`View`/`Text` primitives is slow, inconsistent, and easy to get wrong on
accessibility (touch target sizes, contrast, focus).

We need a component layer: pre-built, themeable UI pieces (buttons, cards, text
inputs, app bars) that look polished by default and can be recolored from one
place to match the product's calm, no-red aesthetic.

## Options

- **Option 1: React Native Paper (Material Design 3).**
  - Good: mature and widely used; ready-made components cover our needs (Card,
    Button, TextInput, Appbar, List); **theming from a single provider** so the
    whole app recolors at once; sensible accessibility defaults; good Expo
    support; built-in light/dark theming.
  - Bad: its Material look can feel generic until themed; icon fonts need loading
    on web; adds bundle size.

- **Option 2: Hand-rolled components with StyleSheet.**
  - Good: zero dependencies; total control; smallest bundle.
  - Bad: slow to build; easy to drift into inconsistency; accessibility is on us
    to get right everywhere; reinvents what Paper already solves — unaffordable in
    a one-week build.

- **Option 3: Another component library (NativeBase, Tamagui, RN Elements).**
  - Good: each offers themeable components; Tamagui is very performant.
  - Bad: NativeBase is in a maintenance lull; Tamagui has a steeper learning curve
    (its own compiler/config) that works against the learning goals right now; RN
    Elements is lighter-weight but less cohesive than Paper's Material system.

## Decision
Take **Option 1: React Native Paper.** It gives polished, accessible components
immediately, and — most importantly — **one-place theming**: we define a calm
Patiencents theme (soft blues/greens, no red, per the ADHD design ethos recorded
in ADR-0001) and pass it to `PaperProvider`, and every component adopts it. That
matches both the time budget and the product's need for a consistent, low-noise
interface, while keeping the code approachable for someone still learning React.

Paper is wrapped once at the app root via `PaperProvider` (with
`SafeAreaProvider` for device safe areas). A custom theme is a near-term follow-up.

## Consequences
**What gets easier:**
- Screens are composed from pre-styled, accessible components instead of
  hand-built ones — faster and more consistent.
- A single theme controls the whole app's look; the calm palette is defined once.
- Reasonable accessibility (contrast, touch targets) comes largely by default.

**What gets harder / the trade-offs:**
- Until a custom theme is applied, the stock Material palette (default purple,
  default dark) can hide subtle styles and look generic.
- Icons rely on the Material Community Icons font, which must be loaded explicitly
  on the web preview (it renders on device by default).
- A modest bundle-size cost from the component library.

**Next steps:**
1. Define a custom Patiencents theme (calm colors, no red) and pass it to
   `PaperProvider`.
2. Build screens by composing Paper components.
3. Move to the data tier (ADR-0005: Supabase) to begin the demo-core slice.
