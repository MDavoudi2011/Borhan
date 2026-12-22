export const MAX_PROJECT_SEARCH_LENGTH = 100;
export const MAX_PROJECT_OFFSET = 10_000;

const DISALLOWED_SEARCH_CHARS = /[^\p{L}\p{N}\p{M}\s\-\u200c]/gu;

export function sanitizeProjectSearch(raw: string): string {
  return raw
    .replace(DISALLOWED_SEARCH_CHARS, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_PROJECT_SEARCH_LENGTH);
}
