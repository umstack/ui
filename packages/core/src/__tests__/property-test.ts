/**
 * Deterministic seeded property-based test helper for `@umstack/core`.
 *
 * Uses a fixed default seed so runs are reproducible, supports overriding via
 * `UMSTACK_TEST_SEED`, and always prints the exact seed, iteration, and failing
 * input when an assertion fails.
 */

export const DEFAULT_TEST_SEED = 0x554d_5354 // "UMST"

export interface SeededRng {
  readonly seed: number
  /** Uniform float in [0, 1). */
  next: () => number
  /** Uniform integer in [min, max] inclusive. */
  int: (min: number, max: number) => number
  /** Random boolean with probability `p` (default 0.5). */
  bool: (p?: number) => boolean
  /** Pick one element from a non-empty array. */
  pick: <T>(items: readonly T[]) => T
  /** Generate a random string of length in [minLen, maxLen] from `alphabet`. */
  string: (alphabet: readonly string[], minLen: number, maxLen: number) => string
}

export function resolveSeed(explicitSeed?: number): number {
  if (explicitSeed !== undefined) return explicitSeed >>> 0
  const env = typeof process !== 'undefined' ? process.env.UMSTACK_TEST_SEED : undefined
  if (env && /^-?\d+$/.test(env.trim())) {
    return Number(env.trim()) >>> 0
  }
  return DEFAULT_TEST_SEED
}

export function createRng(seed: number = resolveSeed()): SeededRng {
  let state = seed >>> 0
  const next = (): number => {
    state = (state + 0x6d2b_79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const int = (min: number, max: number): number => {
    if (max < min) throw new RangeError(`Invalid int range [${min}, ${max}]`)
    return min + Math.floor(next() * (max - min + 1))
  }
  const bool = (p = 0.5): boolean => next() < p
  const pick = <T>(items: readonly T[]): T => {
    if (items.length === 0) throw new RangeError('Cannot pick from an empty list')
    return items[int(0, items.length - 1)]!
  }
  const string = (alphabet: readonly string[], minLen: number, maxLen: number): string => {
    const length = int(minLen, maxLen)
    let out = ''
    for (let i = 0; i < length; i++) out += pick(alphabet)
    return out
  }
  return { seed: seed >>> 0, next, int, bool, pick, string }
}

export interface PropertyOptions {
  seed?: number
  iterations?: number
}

function serializeInput(value: unknown): string {
  try {
    return JSON.stringify(value, (_key, v) => (typeof v === 'bigint' ? `${v}n` : v))
  } catch {
    return String(value)
  }
}

/**
 * Run a property `iterations` times with deterministic random inputs.
 * On failure, throws an error containing the exact seed, iteration number,
 * generated input, and a copy-paste command to reproduce.
 */
export function forAll<T>(
  propertyName: string,
  generate: (rng: SeededRng, index: number) => T,
  check: (input: T, index: number) => void,
  options: PropertyOptions = {},
): void {
  const seed = resolveSeed(options.seed)
  const iterations = options.iterations ?? 200
  const rng = createRng(seed)

  for (let i = 0; i < iterations; i++) {
    const input = generate(rng, i)
    try {
      check(input, i)
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error)
      const message = [
        `Property failed: ${propertyName}`,
        `Seed: ${seed} (reproduce with UMSTACK_TEST_SEED=${seed})`,
        `Iteration: ${i + 1}/${iterations}`,
        `Input: ${serializeInput(input)}`,
        `Failure: ${reason}`,
      ].join('\n')
      throw new Error(message, { cause: error })
    }
  }
}
