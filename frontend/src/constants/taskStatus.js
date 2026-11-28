/**
 * The three task statuses, in board column order (FR-023, research R3).
 * Codes match the API's TaskStatus enum; labels and tones are UI-only. Defined once.
 */
export const TASK_STATUSES = Object.freeze([
  Object.freeze({ code: 'todo', label: 'To Do', tone: 'amber' }),
  Object.freeze({ code: 'in_progress', label: 'In Progress', tone: 'brand' }),
  Object.freeze({ code: 'completed', label: 'Completed', tone: 'green' }),
]);

export const STATUS_BY_CODE = Object.freeze(
  Object.fromEntries(TASK_STATUSES.map((status) => [status.code, status])),
);

export function statusLabel(code) {
  return STATUS_BY_CODE[code]?.label ?? code;
}

export function statusTone(code) {
  return STATUS_BY_CODE[code]?.tone ?? 'brand';
}
