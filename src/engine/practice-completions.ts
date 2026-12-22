export interface CompletionQueryInput {
  readonly succeeded: boolean;
  readonly queriedIds: readonly string[];
  readonly hasCachedValue: boolean;
  readonly cachedIds: readonly string[];
}

export type CompletionQueryResolution =
  | { readonly ok: true; readonly ids: string[] }
  | { readonly ok: false };

export function resolveCompletionIds(
  input: CompletionQueryInput
): CompletionQueryResolution {
  if (input.succeeded) return { ok: true, ids: [...input.queriedIds] };
  if (!input.hasCachedValue) return { ok: false };
  return { ok: true, ids: [...input.cachedIds] };
}
