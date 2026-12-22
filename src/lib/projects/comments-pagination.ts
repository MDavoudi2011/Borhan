export const PROJECT_COMMENTS_PAGE_SIZE = 20;
export const MAX_PROJECT_COMMENTS_PAGE_SIZE = 50;

export function parseProjectCommentsCursor(raw: string | null): number | null {
  if (raw === null || raw.trim() === "") return 0;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 0) return null;
  return value;
}

export function normalizeProjectCommentsLimit(
  raw: string | null
): number | null {
  if (raw === null || raw.trim() === "") return PROJECT_COMMENTS_PAGE_SIZE;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 1) return null;
  return Math.min(value, MAX_PROJECT_COMMENTS_PAGE_SIZE);
}

export function computeProjectCommentsNextCursor(
  offset: number,
  returnedCount: number,
  total: number
): string | null {
  const next = offset + returnedCount;
  return returnedCount > 0 && next < total ? String(next) : null;
}

export function shiftProjectCommentsCursor(
  cursor: string | null,
  delta: number
): string | null {
  if (cursor === null) return null;
  const current = Number(cursor);
  if (!Number.isInteger(current) || current < 0) return cursor;
  return String(Math.max(0, current + delta));
}
