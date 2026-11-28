import { toIsoDate } from './dates';

/**
 * Build a Sunday-first 6×7 month grid (research R11). month is 0-based.
 * Each cell: { iso, day, outside } — `outside` marks leading/trailing days of other months.
 */
export function buildMonthGrid(year, month) {
  const startOffset = new Date(year, month, 1).getDay();
  const cells = Array.from({ length: 42 }, (_, index) => {
    const date = new Date(year, month, 1 - startOffset + index);
    return {
      iso: toIsoDate(date.getFullYear(), date.getMonth(), date.getDate()),
      day: date.getDate(),
      outside: date.getMonth() !== month,
    };
  });
  return Array.from({ length: 6 }, (_, week) => cells.slice(week * 7, week * 7 + 7));
}
