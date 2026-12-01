// limits.ts — one source of truth for input bounds (fixes PT-03 / PT-04).
//
// Why this file exists: three screens (AddTransaction, AddWishlistItem, Onboarding)
// all validate money and text input. If each hard-coded its own max, the numbers would
// drift apart over time. Defining them ONCE here — the same way theme.ts defines colors
// once — means every screen agrees, and changing a limit is a one-line edit.
//
// IMPORTANT: these client-side limits must MATCH the database CHECK constraints in
// migration 0005_input_bounds.sql. The client check is for a fast, friendly error
// message; the database check is the real guarantee (a request sent straight to the API,
// bypassing this UI, still gets rejected). Keep the two in sync.

// Biggest money value we accept for an amount, price, or income.
// 1,000,000 is far above any real daily/monthly figure, but blocks the absurd
// 10-billion input that would corrupt the budget math in useBudgetData.ts.
export const MAX_AMOUNT = 1_000_000;

// Biggest length we accept for a free-text field (description, wishlist name).
// 200 characters is generous for a label, but blocks multi-megabyte strings that
// would bloat storage and slow rendering.
export const MAX_TEXT_LEN = 200;
