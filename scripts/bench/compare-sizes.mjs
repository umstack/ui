/** Growth above both of these fails: 5% keeps heavy components honest, 150 B keeps tiny ones from tripping on one prop. */
export const ALLOWANCE = { ratio: 0.05, bytes: 150 }

/** Hard minified+Brotli CSS ceilings (bytes) so individual stylesheets cannot quietly grow unbounded. */
export const CSS_LIMITS = {
  component: 2700,
  // All components together. An application that needs less imports single stylesheets.
  bundle: 90_000,
  exceptions: {
    'css/density': { limit: 13_500, reason: 'Compact and comfortable sizes of every component.' },
    'css/text-size': { limit: 6200, reason: 'The four text sizes of every component.' },
  },
}

export const limitFor = size => size + Math.max(ALLOWANCE.bytes, Math.round(size * ALLOWANCE.ratio))

export function cssLimitFor(entryName) {
  if (Object.hasOwn(CSS_LIMITS.exceptions, entryName)) return CSS_LIMITS.exceptions[entryName].limit
  return entryName === 'css' ? CSS_LIMITS.bundle : CSS_LIMITS.component
}

const bytes = value => `${value.toLocaleString('en-US')} B`
const label = (pkg, name) => name === '.' ? `${pkg} (package root, nothing used)` : `${pkg}/${name}`

function flatten(sizes) {
  return new Map(Object.entries(sizes).flatMap(([pkg, entries]) =>
    Object.entries(entries).map(([name, row]) => [label(pkg, name), row])))
}

function change(before, after) {
  const delta = after - before
  const sign = delta < 0 ? '-' : '+'
  return `${bytes(before)} -> ${bytes(after)} (${sign}${bytes(Math.abs(delta))}, ${sign}${Math.abs(delta / before * 100).toFixed(1)}%)`
}

/** Compare measured sizes with the recorded ones. `failures` must be fixed or recorded; `notes` are informational. */
export function compareSizes(recorded, measured) {
  const before = flatten(recorded)
  const after = flatten(measured)
  const grew = []
  const failures = []
  const notes = []
  for (const [name, row] of after) {
    const old = before.get(name)
    if (old === undefined) {
      failures.push(`${name} has no recorded size (now ${bytes(row.size)})`)
      continue
    }
    if (row.size > limitFor(old.size)) {
      grew.push({ delta: row.size - old.size, text: `${name} grew: ${change(old.size, row.size)}, limit ${bytes(limitFor(old.size))}` })
    } else if (old.size > limitFor(row.size)) {
      notes.push(`${name} shrank: ${change(old.size, row.size)}`)
    }
    const added = (row.loads ?? []).filter(item => !old.loads?.includes(item))
    if (added.length) failures.push(`${name} now also loads ${added.join(', ')}`)
  }
  for (const name of before.keys()) {
    if (!after.has(name)) failures.push(`${name} has a recorded size but is no longer exported`)
  }
  grew.sort((a, b) => b.delta - a.delta)
  return { failures: [...grew.map(item => item.text), ...failures], notes }
}

/** One sorted line per entry, so a size change reads as a one-line diff. */
export function formatSizes(sizes) {
  const sorted = object => Object.entries(object).sort(([a], [b]) => a < b ? -1 : 1)
  const packages = sorted(sizes).map(([pkg, entries]) => {
    const rows = sorted(entries).map(([name, row]) => `    ${JSON.stringify(name)}: ${JSON.stringify(row)}`)
    return `  ${JSON.stringify(pkg)}: {\n${rows.join(',\n')}\n  }`
  })
  return `{\n${packages.join(',\n')}\n}\n`
}

/** The largest single components, leaving out package roots and the shared stylesheets. */
export function heaviest(sizes, count) {
  return Object.entries(sizes).flatMap(([pkg, entries]) => Object.entries(entries)
    .filter(([name]) => name !== '.' && !/^css(\/|$)/.test(name))
    .map(([name, { size }]) => ({ name: label(pkg, name), size })))
    .sort((a, b) => b.size - a.size).slice(0, count)
    .map(({ name, size }) => `${name} ${bytes(size)}`)
}

/** Check every `@umstack/core` stylesheet against its absolute Brotli byte limit. */
export function checkCssLimits(sizes, limits = CSS_LIMITS) {
  const core = sizes['@umstack/core'] ?? {}
  const failures = []
  const entries = []
  for (const [name, row] of Object.entries(core)) {
    if (!/^css(\/|$)/.test(name)) continue
    const limit = Object.hasOwn(limits.exceptions ?? {}, name)
      ? limits.exceptions[name].limit
      : name === 'css' ? limits.bundle : limits.component
    entries.push({ name, size: row.size, limit })
    if (row.size > limit) {
      failures.push(`@umstack/core/${name} exceeds CSS limit: ${bytes(row.size)} > ${bytes(limit)}`)
    }
  }
  entries.sort((a, b) => b.size - a.size)
  return { failures, entries }
}

/** The largest individual component stylesheets, leaving out the combined `@umstack/core/css` bundle. */
export function heaviestCss(sizes, count, limits = CSS_LIMITS) {
  return checkCssLimits(sizes, limits).entries
    .filter(item => item.name !== 'css')
    .slice(0, count)
    .map(item => `@umstack/core/${item.name} ${bytes(item.size)} / ${bytes(item.limit)}`)
}
