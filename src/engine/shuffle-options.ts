/**
 * Pure, deterministic option shuffling seeded by a stable identifier (e.g. step.id).
 * Produces identical ordering on SSR and client hydration (zero hydration mismatch)
 * while distributing answers evenly across all option positions.
 */

function hashSeed(seed: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function createMulberry32(initialSeed: number): () => number {
  let state = initialSeed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleOptionsDeterministically<T>(
  options: readonly T[],
  seed: string
): readonly T[] {
  if (options.length <= 1) return options;

  const copy = [...options];
  const nextRand = createMulberry32(hashSeed(seed));

  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(nextRand() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }

  return copy;
}

