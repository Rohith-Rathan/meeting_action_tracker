/** Date helpers. Dates are calendar dates (YYYY-MM-DD) with no time zone (research R8). */

const pad = (value) => String(value).padStart(2, '0');

/** month is 0-based, like JavaScript's Date. */
export function toIsoDate(year, month, day) {
  return `${year}-${pad(month + 1)}-${pad(day)}`;
}

export function parseIsoDate(iso) {
  const [year, month, day] = iso.split('-').map(Number);
  return { year, month: month - 1, day };
}

export function todayIso(now = new Date()) {
  return toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
}

export function currentMonth(now = new Date()) {
  return { year: now.getFullYear(), month: now.getMonth() };
}

export function monthRange(year, month) {
  const lastDay = new Date(year, month + 1, 0).getDate();
  return { from: toIsoDate(year, month, 1), to: toIsoDate(year, month, lastDay) };
}

export function addMonths(year, month, delta) {
  const index = year * 12 + month + delta;
  return { year: Math.floor(index / 12), month: ((index % 12) + 12) % 12 };
}

/** "2026-09" → { year: 2026, month: 8 }; returns null when the value is not a valid month. */
export function parseMonthParam(value) {
  const match = /^(\d{4})-(\d{2})$/.exec(value ?? '');
  if (!match) return null;
  const month = Number(match[2]) - 1;
  if (month < 0 || month > 11) return null;
  return { year: Number(match[1]), month };
}

export function formatMonthParam(year, month) {
  return `${year}-${pad(month + 1)}`;
}

function utcDate(iso) {
  const { year, month, day } = parseIsoDate(iso);
  return new Date(Date.UTC(year, month, day));
}

const longDateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

const monthTitleFormat = new Intl.DateTimeFormat('en-GB', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

/** "2026-09-10" → "10 September 2026" */
export function formatLongDate(iso) {
  return longDateFormat.format(utcDate(iso));
}

/** (2026, 8) → "September 2026" */
export function formatMonthTitle(year, month) {
  return monthTitleFormat.format(new Date(Date.UTC(year, month, 1)));
}
