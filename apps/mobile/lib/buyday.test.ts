// buyday.test.ts — proves the Buy Day projection (ADR-0007).
import { projectBuyDay } from './buyday';

describe('projectBuyDay', () => {
  const today = new Date(2026, 0, 1); // Jan 1, 2026 (local)

  it('is affordable when the pot already covers the price', () => {
    expect(projectBuyDay(100, 150, 10, today)).toEqual({ state: 'affordable' });
    expect(projectBuyDay(100, 100, 10, today)).toEqual({ state: 'affordable' }); // exactly covered
  });

  it('has no date when the user is not saving yet', () => {
    expect(projectBuyDay(100, 0, 0, today)).toEqual({ state: 'no_rate' });
  });

  it('projects a date from the saving rate', () => {
    // remaining 100, saving 10/day → 10 days → Jan 11.
    expect(projectBuyDay(100, 0, 10, today)).toEqual({
      state: 'projected',
      date: '2026-01-11',
      daysToGo: 10,
    });
  });

  it('rounds partial days up', () => {
    // remaining 100, saving 30/day → 3.33 days → 4 → Jan 5.
    const p = projectBuyDay(100, 0, 30, today);
    expect(p).toEqual({ state: 'projected', date: '2026-01-05', daysToGo: 4 });
  });
});
