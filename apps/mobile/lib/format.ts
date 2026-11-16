// format.ts — small display helpers.

// "2026-11-16" → "Nov 16" (human-readable, never raw YYYY-MM-DD in the UI).
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
