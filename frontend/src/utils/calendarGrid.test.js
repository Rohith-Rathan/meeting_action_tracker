import { describe, expect, it } from 'vitest';
import { buildMonthGrid } from './calendarGrid';

describe('buildMonthGrid', () => {
  it('returns 6 weeks of 7 days', () => {
    const grid = buildMonthGrid(2026, 8);
    expect(grid).toHaveLength(6);
    grid.forEach((week) => expect(week).toHaveLength(7));
  });

  it('starts September 2026 on Tuesday with two leading August days', () => {
    const [firstWeek] = buildMonthGrid(2026, 8);
    expect(firstWeek.map((cell) => cell.day)).toEqual([30, 31, 1, 2, 3, 4, 5]);
    expect(firstWeek[0]).toEqual({ iso: '2026-08-30', day: 30, outside: true });
    expect(firstWeek[2]).toEqual({ iso: '2026-09-01', day: 1, outside: false });
  });

  it('marks trailing days of the next month as outside', () => {
    const cells = buildMonthGrid(2026, 8).flat();
    const inside = cells.filter((cell) => !cell.outside);
    expect(inside).toHaveLength(30);
    expect(inside.at(-1).iso).toBe('2026-09-30');
    expect(cells.at(-1)).toEqual({ iso: '2026-10-10', day: 10, outside: true });
  });

  it('handles February in a leap year', () => {
    const inside = buildMonthGrid(2028, 1)
      .flat()
      .filter((cell) => !cell.outside);
    expect(inside).toHaveLength(29);
    expect(inside.at(-1).iso).toBe('2028-02-29');
  });

  it('crosses the year boundary', () => {
    const cells = buildMonthGrid(2026, 11).flat();
    expect(cells.at(-1).iso.startsWith('2027-01')).toBe(true);
  });
});
