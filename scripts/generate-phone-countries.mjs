// Regenerates packages/core/src/phone-countries.ts from the metadata of an unpacked libphonenumber-js package.
// The package is not a dependency: `npm pack libphonenumber-js`, unpack it, and pass the folder.
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const source = process.argv[2]
if (!source) {
  console.error('Usage: node scripts/generate-phone-countries.mjs <libphonenumber-js folder>')
  process.exit(1)
}
const read = name => JSON.parse(readFileSync(resolve(source, name), 'utf8'))
const { parsePhoneNumberFromString } = await import(pathToFileURL(resolve(source, 'max/index.js')))
const metadata = read('metadata.max.json')
const examples = read('examples.mobile.json')
const { version } = read('package.json')

/** Groupings people write that differ from the metadata. */
const groupOverrides = { UA: [2, 3, 2, 2] }

/** Belarus dials 8 0 before the number; the metadata lists only the 8. */
const trunkOverrides = { BY: '80' }

const patterns = new Map(Object.entries(metadata.countries).map(([region, country]) => [
  region,
  [country[11]?.[0]?.[0], country[11]?.[1]?.[0]].filter(Boolean).map(pattern => new RegExp(`^(?:${pattern})$`)),
]))
/** True for a landline or mobile number of the region. */
const belongs = (region, number) => patterns.get(region).some(pattern => pattern.test(number))

const shared = new Map()
for (const [code, regions] of Object.entries(metadata.country_calling_codes)) {
  if (regions.length > 1) shared.set(code, { main: regions[0], areas: findAreas(code, regions[0]) })
}

// A fixed sequence, so the same metadata always gives the same file.
var seed
function digits(count) {
  let result = ''
  while (result.length < count) {
    seed = (seed * 1103515245 + 12345) % 2147483648
    result += Math.floor(seed / 65536) % 10
  }
  return result
}

/** National prefixes that identify each region sharing `code` with a larger one. */
function findAreas(code, main) {
  seed = 1
  const candidates = metadata.country_calling_codes[code]
  const lengths = [...new Set(candidates.flatMap(region => lengthsOf(metadata.countries[region])))]
  const size = code === '1' ? 3 : 4
  const owners = new Map()
  for (let number = 0; number < 10 ** size; number++) {
    const prefix = String(number).padStart(size, '0')
    const regions = new Set()
    for (const length of lengths) {
      for (let attempt = 0; attempt < 40 && length > size; attempt++) {
        const number = prefix + digits(length - size)
        // The first match wins, as in libphonenumber.
        const region = candidates.find(candidate => belongs(candidate, number))
        if (region) regions.add(region)
      }
    }
    if (regions.size) owners.set(prefix, regions.size === 1 ? [...regions][0] : main)
  }
  // Small regions have so few numbers that sampling can miss them.
  for (const region of candidates) {
    const leading = metadata.countries[region][10]
    if (/^\d+$/.test(leading) && leading.length === size) owners.set(leading, region)
  }
  // Shorten a prefix while every known number below it belongs to the same region.
  const areas = {}
  const walk = prefix => {
    const below = new Set([...owners].filter(([key]) => key.startsWith(prefix)).map(([, region]) => region))
    if (!below.size || (below.size === 1 && below.has(main))) return
    if (below.size === 1 && prefix) (areas[[...below][0]] ??= []).push(prefix)
    else for (let digit = 0; digit < 10; digit++) walk(prefix + digit)
  }
  walk('')
  return areas
}

/** Lengths of landline and mobile numbers. Services such as toll-free lines are not personal numbers. */
function lengthsOf(country) {
  const general = country[3]
  const types = country[11] || []
  const personal = [types[0], types[1]].filter(Boolean).flatMap(type => type[1] ?? general)
  return [...new Set(personal.length ? personal : general)].sort((a, b) => a - b)
}

/** Consecutive lengths become a range: 7,8,9,11 is `7-9,11`. */
function describeLengths(lengths) {
  const ranges = []
  for (const length of lengths) {
    if (ranges.at(-1)?.[1] === length - 1) ranges.at(-1)[1] = length
    else ranges.push([length, length])
  }
  return ranges.map(([from, to]) => from === to ? from : `${from}-${to}`).join()
}

/** True when a landline or mobile number may itself start with the trunk prefix. */
function trunkIsAmbiguous(region, country, trunk) {
  seed = 1
  return lengthsOf(country).some(length => {
    for (let attempt = 0; attempt < 5000; attempt++) {
      if (belongs(region, trunk + digits(length - trunk.length))) return true
    }
    return false
  })
}

const rows = Object.entries(metadata.countries).sort(([a], [b]) => a < b ? -1 : 1).map(([region, country]) => {
  const code = country[0]
  const lengths = lengthsOf(country)
  const example = examples[region]
  const groups = groupOverrides[region]
    ?? (example ? parsePhoneNumberFromString(`+${code}${example}`)?.formatInternational().split(/\D+/).slice(2).map(part => part.length) : undefined)
    ?? []
  const trunk = trunkOverrides[region] ?? (typeof country[5] === 'string' ? country[5] : '')
  const areas = shared.get(code)?.areas[region] ?? []
  return [
    region, code, describeLengths(lengths), groups.join(''),
    trunk && trunkIsAmbiguous(region, country, trunk) ? `${trunk}?` : trunk, areas.join(','),
  ].join(':').replace(/:+$/, '')
})

const mains = [...shared].map(([code, { main }]) => `'${code}': '${main}'`)
const lines = rows.reduce((result, row) => {
  if (result.at(-1).length + row.length > 115) result.push('')
  result[result.length - 1] += `${result.at(-1) && ' '}${row}`
  return result
}, [''])
writeFileSync(new URL('../packages/core/src/phone-countries.ts', import.meta.url), `// Generated by scripts/generate-phone-countries.mjs from libphonenumber-js ${version}. Do not edit.
// Derived from the metadata of Google's libphonenumber, Copyright The Libphonenumber Authors,
// licensed under the Apache License 2.0: https://www.apache.org/licenses/LICENSE-2.0

/** The region that owns numbers of a shared calling code unless another region lists their first digits. */
export const mainRegions: Readonly<Record<string, string>> = { ${mains.join(', ')} }

/**
 * \`region:calling code:lengths:digit groups:trunk prefix:first digits\`.
 * A trunk prefix with \`?\` can also begin a national number, so only the length tells them apart.
 */
export const phoneCountryData = \`
${lines.join('\n')}
\`
`)
console.log(`${rows.length} regions`)
