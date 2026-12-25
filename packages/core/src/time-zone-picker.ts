import {
  CatalogPickerState,
  connectCatalogPicker,
  orderPreferredItems,
  syncCatalogPicker,
} from './catalog-picker.js'
import type {
  CatalogPickerBinding,
  CatalogPickerConfig,
  CatalogPickerItem,
  CatalogPickerLabels,
  CatalogPickerOptions,
  CatalogPickerView,
} from './catalog-picker.js'

/** Fallback IANA time zones if `Intl.supportedValuesOf('timeZone')` is unavailable. */
const fallbackTimeZoneData = 'UTC Pacific/Honolulu America/Anchorage America/Los_Angeles America/Denver America/Chicago America/New_York America/Toronto America/Sao_Paulo Atlantic/Reykjavik Europe/London Europe/Dublin Europe/Lisbon Europe/Paris Europe/Berlin Europe/Warsaw Europe/Prague Europe/Kyiv Europe/Athens Europe/Istanbul Africa/Cairo Africa/Johannesburg Asia/Dubai Asia/Kolkata Asia/Bangkok Asia/Singapore Asia/Shanghai Asia/Tokyo Asia/Seoul Australia/Sydney Pacific/Auckland'

const legacyAliases: Readonly<Record<string, string>> = {
  'Europe/Kiev': 'Europe/Kyiv',
  'Asia/Calcutta': 'Asia/Kolkata',
  'Asia/Saigon': 'Asia/Ho_Chi_Minh',
  'Etc/UTC': 'UTC',
  'Etc/GMT': 'UTC',
}

export type TimeZonePickerLabels = CatalogPickerLabels
export type TimeZonePickerItem = CatalogPickerItem
export type TimeZonePickerView = CatalogPickerView
export type TimeZonePickerBinding = CatalogPickerBinding

export interface TimeZoneInfo {
  id: string
  city: string
  region: string
  offset: string
  offsetMinutes: number
  currentTime: string
  zoneName: string
}

export interface TimeZonePickerOptions extends CatalogPickerOptions {
  /** IANA time zones to offer. Defaults to all browser-supported IANA zones. */
  timeZones?: readonly string[]
  /** IANA time zones pinned to the top of the unfiltered list (e.g. `['Europe/Kyiv', 'UTC']`). */
  preferred?: readonly string[]
  /** Use 12-hour clock (`true`) or 24-hour clock (`false`). Defaults to the locale's convention. */
  hour12?: boolean
  /** Fixed timestamp for deterministic rendering and tests. Defaults to the current clock time. */
  now?: Date | number
  /** Show the current local time in each time zone row and on the trigger. Defaults to `true`. */
  showCurrentTime?: boolean
  /** Show the UTC offset (such as `UTC+02:00`). Defaults to `true`. */
  showOffset?: boolean
}

const defaultTimeZoneLabels: TimeZonePickerLabels = {
  field: 'Time zone',
  placeholder: 'Choose a time zone',
  search: 'Search time zones',
  clear: 'Clear time zone',
  empty: 'No time zones found.',
  results: count => `${count} ${count === 1 ? 'time zone' : 'time zones'} available.`,
  required: 'Choose a time zone.',
  invalid: 'Choose a valid time zone.',
}

let supportedCache: readonly string[] | undefined

/** Returns all supported IANA time zone identifiers. */
export function supportedTimeZones(): readonly string[] {
  if (supportedCache) return supportedCache
  const intlWithSupported = Intl as typeof Intl & { supportedValuesOf?: (key: string) => string[] }
  let zones: string[]
  try {
    zones = intlWithSupported.supportedValuesOf?.('timeZone') ?? fallbackTimeZoneData.split(' ')
  } catch {
    zones = fallbackTimeZoneData.split(' ')
  }
  if (!zones.includes('UTC')) zones = ['UTC', ...zones]
  supportedCache = zones
  return zones
}

/** Normalizes legacy IANA aliases such as `Europe/Kiev` -> `Europe/Kyiv`. */
export function normalizeTimeZone(zone: string): string {
  const trimmed = zone.trim()
  if (!trimmed) return ''
  return legacyAliases[trimmed] ?? trimmed
}

/** Parses `GMT+2`, `GMT-05:30`, `UTC`, etc. into signed minutes from UTC. */
function parseOffsetMinutes(shortOffset: string): number {
  const match = /([+-])(\d{1,2})(?::?(\d{2}))?/.exec(shortOffset)
  if (!match) return 0
  const sign = match[1] === '-' ? -1 : 1
  const hours = Number(match[2])
  const minutes = Number(match[3] ?? '0')
  return sign * (hours * 60 + minutes)
}

/** Formats signed offset minutes into canonical `UTC+02:00` / `UTC-05:00` / `UTC+00:00`. */
export function formatUtcOffset(offsetMinutes: number): string {
  const sign = offsetMinutes < 0 ? '-' : '+'
  const abs = Math.abs(offsetMinutes)
  const hours = String(Math.floor(abs / 60)).padStart(2, '0')
  const minutes = String(abs % 60).padStart(2, '0')
  return `UTC${sign}${hours}:${minutes}`
}

/** Computes offset, formatted current time, and display metadata for a single IANA time zone. */
export function describeTimeZone(
  timeZone: string,
  options: { now?: Date | number; locale?: string; hour12?: boolean } = {},
): TimeZoneInfo | undefined {
  const id = normalizeTimeZone(timeZone)
  if (!id) return undefined
  const date = options.now instanceof Date ? options.now : new Date(options.now ?? Date.now())
  const locale = options.locale ?? 'en'
  try {
    const offsetFormatter = new Intl.DateTimeFormat('en-US', {
      timeZone: id,
      timeZoneName: 'shortOffset',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
    const offsetPart = offsetFormatter.formatToParts(date).find(part => part.type === 'timeZoneName')?.value ?? 'UTC'
    const offsetMinutes = parseOffsetMinutes(offsetPart)
    const offset = formatUtcOffset(offsetMinutes)

    const timeFormatter = new Intl.DateTimeFormat(locale, {
      timeZone: id,
      hour: '2-digit',
      minute: '2-digit',
      hour12: options.hour12,
    })
    const currentTime = timeFormatter.format(date)

    const nameFormatter = new Intl.DateTimeFormat(locale, {
      timeZone: id,
      timeZoneName: 'long',
    })
    const zoneName = nameFormatter.formatToParts(date).find(part => part.type === 'timeZoneName')?.value ?? id

    const segments = id.split('/')
    const city = segments[segments.length - 1]!.replaceAll('_', ' ')
    const region = segments.length > 1 ? segments.slice(0, -1).join(' / ').replaceAll('_', ' ') : ''

    return { id, city, region, offset, offsetMinutes, currentTime, zoneName }
  } catch {
    return undefined
  }
}

/** Builds time zone picker items sorted by UTC offset then name, with current local times. */
export function listTimeZones(
  options: Pick<TimeZonePickerOptions, 'timeZones' | 'preferred' | 'locale' | 'hour12' | 'now' | 'showCurrentTime' | 'showOffset'> = {},
): TimeZonePickerItem[] {
  const showCurrentTime = options.showCurrentTime !== false
  const showOffset = options.showOffset !== false
  const now = options.now ?? Date.now()
  const locale = options.locale ?? 'en'
  const rawZones = options.timeZones?.length ? options.timeZones : supportedTimeZones()

  const seen = new Set<string>()
  const infos: TimeZoneInfo[] = []
  for (const raw of rawZones) {
    const id = normalizeTimeZone(raw)
    if (!id || seen.has(id)) continue
    seen.add(id)
    const info = describeTimeZone(id, { now, locale, hour12: options.hour12 })
    if (info) infos.push(info)
  }

  infos.sort((a, b) => a.offsetMinutes - b.offsetMinutes || a.id.localeCompare(b.id))

  const items: TimeZonePickerItem[] = infos.map(info => {
    const label = info.region ? `${info.city} (${info.region})` : info.city
    const secondaryParts: string[] = []
    if (showOffset) secondaryParts.push(info.offset)
    if (info.zoneName && info.zoneName !== info.id) secondaryParts.push(info.zoneName)
    const compactOffset = info.offset.replace(':00', '').replace('UTC+0', 'UTC+').replace('UTC-0', 'UTC-')
    return {
      value: info.id,
      label,
      secondary: secondaryParts.join(' · ') || undefined,
      trailing: showCurrentTime ? info.currentTime : (showOffset ? info.offset : undefined),
      trailingDir: 'ltr',
      keywords: [
        info.id,
        info.city,
        info.region,
        info.offset,
        compactOffset,
        info.offset.replace('UTC', ''),
        info.zoneName,
        ...(info.id === 'Europe/Kyiv' ? ['Kiev', 'Київ', 'Україна', 'Ukraine'] : []),
      ],
    }
  })

  return orderPreferredItems(items, options.preferred, normalizeTimeZone)
}

export const timeZonePickerConfig: CatalogPickerConfig<TimeZonePickerOptions> = {
  prefix: 'time-zone-picker',
  defaultLabels: defaultTimeZoneLabels,
  resolveItems: options => listTimeZones(options),
  normalizeValue: raw => normalizeTimeZone(raw),
  refreshIntervalMs: 30_000,
}

/** Creates a `CatalogPickerState` configured for IANA time zones with current time. */
export function createTimeZonePickerState(id: string, options: TimeZonePickerOptions = {}): CatalogPickerState<TimeZonePickerOptions> {
  return new CatalogPickerState(id, timeZonePickerConfig, options)
}

export { connectCatalogPicker as connectTimeZonePicker, syncCatalogPicker as syncTimeZonePicker }
