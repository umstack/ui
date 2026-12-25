/** Growth above both of these fails: 5% keeps heavy components honest, 150 B keeps tiny ones from tripping on one prop. */
export const ALLOWANCE = { ratio: 0.05, bytes: 150 }

export const limitFor = size => size + Math.max(ALLOWANCE.bytes, Math.round(size * ALLOWANCE.ratio))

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
