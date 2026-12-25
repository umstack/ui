/** The small part of semver that the checks need. Anything else is `undefined`, and callers then stay silent. */
type Version = readonly [major: number, minor: number, patch: number, prerelease: string]

function parseVersion(text: string): Version | undefined {
  const match = /^v?(\d+)\.(\d+)\.(\d+)(?:-([\w.-]+))?(?:\+[\w.-]+)?$/.exec(text.trim())
  return match ? [Number(match[1]), Number(match[2]), Number(match[3]), match[4] ?? ''] : undefined
}

function compare(a: Version, b: Version): number {
  for (const i of [0, 1, 2] as const) if (a[i] !== b[i]) return a[i] - b[i]
  if (a[3] === b[3]) return 0
  // A release comes after its own prereleases.
  if (a[3] === '' || b[3] === '') return a[3] === '' ? 1 : -1
  return a[3].localeCompare(b[3], 'en', { numeric: true })
}

interface Bounds {
  from: Version
  /** First version that is too new. */
  before?: Version
}

function bounds(comparator: string): Bounds | undefined {
  const match = /^(\^|~|>=|=)?v?(\d+)(?:\.(\d+|[xX*]))?(?:\.(\d+|[xX*]))?(?:-([\w.-]+))?$/.exec(comparator)
  if (!match) return undefined
  const [, operator = '', major, minor, patch, prerelease = ''] = match
  const x = Number(major)
  const y = minor === undefined || !/\d/.test(minor) ? undefined : Number(minor)
  const z = y === undefined || patch === undefined || !/\d/.test(patch) ? undefined : Number(patch)
  const from: Version = [x, y ?? 0, z ?? 0, prerelease]
  if (operator === '>=') return { from }
  if (operator === '^') {
    if (x > 0 || y === undefined) return { from, before: [x + 1, 0, 0, '0'] }
    return { from, before: y > 0 || z === undefined ? [0, y + 1, 0, '0'] : [0, 0, z + 1, '0'] }
  }
  if (y === undefined) return { from, before: [x + 1, 0, 0, '0'] }
  if (operator === '~' || z === undefined) return { from, before: [x, y + 1, 0, '0'] }
  return { from, before: [x, y, z + 1, '0'] }
}

function parseRange(range: string): Bounds[] | undefined {
  const parts = range.replace(/([\^~>=])\s+/g, '$1').split('||').map(part => bounds(part.trim()))
  return parts.every(part => part !== undefined) ? parts : undefined
}

/** Whether the version is in the range, or `undefined` when either is written in a way this file does not read. */
export function satisfies(version: string, range: string): boolean | undefined {
  const parsed = parseVersion(version)
  const ranges = parseRange(range)
  if (!parsed || !ranges) return undefined
  return ranges.some(({ from, before }) => compare(parsed, from) >= 0 && (!before || compare(parsed, before) < 0))
}

/** Whether one version can be in both ranges, or `undefined` when that cannot be told. */
export function overlap(a: string, b: string): boolean | undefined {
  const first = parseRange(a)
  const second = parseRange(b)
  if (!first || !second) return undefined
  return first.some(x => second.some(y =>
    (!y.before || compare(x.from, y.before) < 0) && (!x.before || compare(y.from, x.before) < 0)))
}

/** A version request that is safe to print. File paths and Git or web addresses can hold names and tokens. */
export function printableRequest(request: string): string {
  return /^(?:(?:workspace|catalog):[\w.^~*-]*|npm:@?[\w./-]+(?:@[\w.^~-]+)?|[\w.^~<>=|* -]+)$/.test(request) ? request : '(file, Git or web address)'
}
