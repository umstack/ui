import { mainRegions, phoneCountryData } from './phone-countries.js'

interface PhoneRegion {
  code: string
  callingCode: string
  lengths: readonly number[]
  groups: readonly number[]
  trunk: string
  /** The trunk prefix can also begin a national number. */
  trunkIsAmbiguous: boolean
  areas: readonly string[]
}

export interface PhoneNumber {
  /** ISO 3166-1 alpha-2 region code. */
  country: string
  /** Digits without a plus sign. */
  callingCode: string
  /** Digits after the calling code, without a trunk prefix such as the leading 0 in Ukraine. */
  nationalNumber: string
  /** International value such as `+380671234567`. */
  value: string
  /** How the number of digits compares with landline and mobile numbers of the country. */
  length: 'short' | 'ok' | 'long'
}

let regions: Map<string, PhoneRegion> | undefined
let regionsByCallingCode: Map<string, PhoneRegion[]> | undefined

function readLengths(source: string): number[] {
  return source.split(',').flatMap(range => {
    const [from, to = from] = range.split('-').map(Number) as [number, number?]
    return Array.from({ length: to - from + 1 }, (_, index) => from + index)
  })
}

function readRegions(): Map<string, PhoneRegion> {
  if (regions) return regions
  regions = new Map()
  regionsByCallingCode = new Map()
  for (const row of phoneCountryData.trim().split(/\s+/)) {
    const [code = '', callingCode = '', lengths = '', groups = '', trunk = '', areas = ''] = row.split(':')
    const region: PhoneRegion = {
      code, callingCode, lengths: readLengths(lengths), groups: [...groups].map(Number),
      trunk: trunk.replace('?', ''), trunkIsAmbiguous: trunk.endsWith('?'), areas: areas ? areas.split(',') : [],
    }
    regions.set(code, region)
    const siblings = regionsByCallingCode.get(callingCode)
    if (siblings) siblings.push(region)
    else regionsByCallingCode.set(callingCode, [region])
  }
  return regions
}

const regionOf = (code: string | undefined) => code === undefined ? undefined : readRegions().get(code)

/** Region codes with a calling code, in code order. */
export const phoneCountryCodes = (): string[] => [...readRegions().keys()]
/** Digits without a plus sign, or `undefined` for an unknown region. */
export const phoneCallingCode = (country: string): string | undefined => regionOf(country)?.callingCode
/** True for the region that owns most numbers of its calling code, such as US for +1. */
export const isMainPhoneCountry = (country: string): boolean => {
  const main = mainRegions[regionOf(country)?.callingCode ?? '']
  return main === undefined || main === country
}

/** First digit of the other numeral systems found on keyboards and in copied text. */
const digitZeros = [0x660, 0x6f0, 0x966, 0xff10]

/** Digits as 0-9, plus a leading `+`. An international `00` prefix becomes `+`. */
export function phoneDigits(text: string): string {
  let result = ''
  for (const character of text) {
    if (character >= '0' && character <= '9') result += character
    else if (character === '+' || character === '＋') result ||= '+'
    else {
      const code = character.charCodeAt(0)
      const zero = digitZeros.find(start => code >= start && code < start + 10)
      if (zero !== undefined) result += code - zero
    }
  }
  return result.replace(/^00/, '+')
}

function toNumber(region: PhoneRegion, digits: string): PhoneNumber {
  const nationalNumber = digits.slice(trunkLength(region, digits))
  const { code: country, callingCode, lengths } = region
  const size = nationalNumber.length
  return {
    country, callingCode, nationalNumber,
    value: nationalNumber && `+${callingCode}${nationalNumber}`,
    length: lengths.includes(size) ? 'ok' : size > lengths.at(-1)! ? 'long' : 'short',
  }
}

function trunkLength({ trunk, trunkIsAmbiguous, lengths }: PhoneRegion, digits: string): number {
  if (!trunk) return 0
  let size = 0
  // Repeated, so that reading a finished number again gives the same result.
  while (digits.startsWith(trunk, size) && (!trunkIsAmbiguous || digits.length - size > lengths.at(-1)!)) size += trunk.length
  return size
}

/** The region and remaining digits of an international number. Calling codes never begin with one another. */
function splitInternational(entry: string, preferred?: string): { region: PhoneRegion; digits: string } | undefined {
  readRegions()
  for (let size = 1; size <= 3; size++) {
    const callingCode = entry.slice(1, 1 + size)
    const siblings = callingCode.length === size ? regionsByCallingCode!.get(callingCode) : undefined
    if (!siblings) continue
    const digits = entry.slice(1 + size)
    const [first] = siblings
    if (siblings.length === 1) return { region: first!, digits }
    const byArea = siblings.find(region => region.areas.some(area => digits.startsWith(area)))
    // Keep the region the user already chose until the digits say otherwise.
    const chosen = siblings.find(region => region.code === preferred
      && (!region.areas.length || digits.length < Math.max(...region.areas.map(area => area.length))))
    return { region: byArea ?? chosen ?? regionOf(mainRegions[callingCode]) ?? first!, digits }
  }
  return undefined
}

/** Reads the output of `phoneDigits`. A number without `+` needs the country it belongs to. */
export function readPhoneEntry(entry: string, country?: string): PhoneNumber | undefined {
  if (entry.startsWith('+')) {
    const found = splitInternational(entry, country)
    return found && toNumber(found.region, found.digits)
  }
  const region = regionOf(country)
  return region && toNumber(region, entry)
}

/**
 * Reads an international number, or a national one when `country` is given.
 * Checks the number of digits only: `length === 'ok'` does not mean that the number exists.
 */
export function parsePhoneNumber(text: string, country?: string): PhoneNumber | undefined {
  const number = readPhoneEntry(phoneDigits(text), country)
  return number?.nationalNumber ? number : undefined
}

function group(digits: string, groups: readonly number[]): string {
  const parts: string[] = []
  let start = 0
  groups.forEach((size, index) => {
    if (start < digits.length) parts.push(digits.slice(start, index === groups.length - 1 ? undefined : start + size))
    start += size
  })
  return groups.length ? parts.join(' ') : digits
}

/** Adds spaces to the output of `phoneDigits`. Never adds, drops, or reorders a digit. */
export function formatPhoneEntry(entry: string, country?: string): string {
  if (entry.startsWith('+')) {
    const found = splitInternational(entry, country)
    if (!found) return entry
    const { region, digits } = found
    return `+${region.callingCode}${digits && ` ${group(digits, region.groups)}`}`
  }
  const region = regionOf(country)
  if (!region) return entry
  const size = trunkLength(region, entry)
  const trunk = entry.slice(0, size)
  const national = group(entry.slice(size), region.groups)
  // 067 123 45 67, but 8 800 555 35 35.
  return trunk && trunk !== '0' && national ? `${trunk} ${national}` : trunk + national
}

/** Readable international text such as `+380 67 123 45 67`. Unreadable text is returned unchanged. */
export function formatPhoneNumber(text: string, country?: string): string {
  const number = parsePhoneNumber(text, country)
  return number ? formatPhoneEntry(number.value, number.country) : text
}
