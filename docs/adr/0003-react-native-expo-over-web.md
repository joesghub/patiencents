# ADR-0003: Build Patiencents as a native app with React Native + Expo (not a web app)

## Date and status
2026-11-12. Accepted.

## Context
Patiencents is a budgeting app for people with ADHD. Its core value depends on
being **in your pocket and interrupting at the right moment**: a morning
notification with Today's Budget, a calm always-available home screen, and a
sense of being a real app you open by habit — not a browser tab. The residency
also calls for a native app tier.

We need to choose the client technology before building screens. The question is
native vs. web, and if native, cross-platform vs. two separate native apps.

## Options

- **Option 1: React Native + Expo (one JS/TypeScript codebase for iOS + Android).**
  - Good: one codebase ships to both iOS and Android; builds on the JavaScript/
    React skills being learned; Expo handles tooling, builds (EAS), over-the-air
    updates, and push notifications; full access to native APIs when needed;
    satisfies the course's native-tier requirement.
  - Bad: the web preview is only an approximation (icons/fonts/gestures differ);
    native builds add some tooling complexity (EAS, signing); occasional library
    gaps between platforms.

- **Option 2: A web app / PWA (e.g. Next.js).**
  - Good: fastest to preview; one target; no app-store process; reuses web skills.
  - Bad: push notifications and "always in your pocket" are weak on mobile web
    (especially iOS); doesn't feel like a native app; does not satisfy a native
    app tier; the habit-forming, interrupt-at-the-right-moment loop is the point,
    and web undercuts it.

- **Option 3: Two fully native apps (Swift for iOS, Kotlin for Android).**
  - Good: best possible native performance and platform fidelity.
  - Bad: two separate codebases and two languages to learn and maintain; far too
    much for a one-week solo build and for independent maintenance afterward.

## Decision
Take **Option 1: React Native + Expo.** It is the only option that gives one
maintainable codebase across both phones, supports the notification-driven
habit loop the product depends on, builds directly on the React/JavaScript skills
being developed, and is realistic to build solo in the time available. Expo's
tooling (dev server, EAS builds, OTA updates, notifications) removes most of the
native-build friction that would otherwise make Option 3 impractical.

We use the **web target only as a fast preview surface** during development, not
as a shipping target. Device behavior (via Expo Go or a native build) is the
ground truth.

## Consequences
**What gets easier:**
- One codebase serves iOS and Android; most work is shared.
- The notification/habit loop central to Patiencents is natively supported.
- Development reuses and reinforces the React/JavaScript learning goals.

**What gets harder / the trade-offs:**
- The web preview can differ from device (fonts, icons, gestures, safe areas), so
  anything polish-sensitive must be verified on device, not just in the browser.
- Shipping real builds later requires EAS setup (its own ADR when we get there).
- We depend on the Expo/React Native ecosystem for native capabilities.

**Next steps:**
- Build screens in React Native; verify anything device-specific on Expo Go.
- Record the design-system choice (ADR-0004) and the data tier (ADR-0005) next.
