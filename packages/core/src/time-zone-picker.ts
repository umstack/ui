import {
  CatalogPickerState,
  cachedFormat,
  catalogOrder,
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
import { labelTable } from './i18n/labels.js'

/** Fallback IANA time zones if `Intl.supportedValuesOf('timeZone')` is unavailable. */
const fallbackTimeZoneData = 'UTC Pacific/Honolulu America/Anchorage America/Los_Angeles America/Denver America/Chicago America/New_York America/Toronto America/Sao_Paulo Atlantic/Reykjavik Europe/London Europe/Dublin Europe/Lisbon Europe/Paris Europe/Berlin Europe/Warsaw Europe/Prague Europe/Kyiv Europe/Athens Europe/Istanbul Africa/Cairo Africa/Johannesburg Asia/Dubai Asia/Kolkata Asia/Bangkok Asia/Singapore Asia/Shanghai Asia/Tokyo Asia/Seoul Australia/Sydney Pacific/Auckland'

/**
 * Old names and the names that replaced them. Browsers still list many old ones, and older browsers know only them.
 */
const renamedZones = /* @__PURE__ */ new Map(Object.entries({
  'Africa/Asmera': 'Africa/Asmara',
  'America/Buenos_Aires': 'America/Argentina/Buenos_Aires',
  'America/Catamarca': 'America/Argentina/Catamarca',
  'America/Coral_Harbour': 'America/Atikokan',
  'America/Cordoba': 'America/Argentina/Cordoba',
  'America/Godthab': 'America/Nuuk',
  'America/Indianapolis': 'America/Indiana/Indianapolis',
  'America/Jujuy': 'America/Argentina/Jujuy',
  'America/Louisville': 'America/Kentucky/Louisville',
  'America/Mendoza': 'America/Argentina/Mendoza',
  'Asia/Ashkhabad': 'Asia/Ashgabat',
  'Asia/Calcutta': 'Asia/Kolkata',
  'Asia/Dacca': 'Asia/Dhaka',
  'Asia/Katmandu': 'Asia/Kathmandu',
  'Asia/Macao': 'Asia/Macau',
  'Asia/Rangoon': 'Asia/Yangon',
  'Asia/Saigon': 'Asia/Ho_Chi_Minh',
  'Asia/Thimbu': 'Asia/Thimphu',
  'Asia/Ulan_Bator': 'Asia/Ulaanbaatar',
  'Atlantic/Faeroe': 'Atlantic/Faroe',
  'Europe/Kiev': 'Europe/Kyiv',
  'Pacific/Enderbury': 'Pacific/Kanton',
  'Pacific/Ponape': 'Pacific/Pohnpei',
  'Pacific/Truk': 'Pacific/Chuuk',
}))
/** Names that only ever stood for the same clock. */
const sameZones = /* @__PURE__ */ new Map(Object.entries({
  'Europe/Uzhgorod': 'Europe/Kyiv',
  'Europe/Zaporozhye': 'Europe/Kyiv',
  'Etc/UTC': 'UTC',
  'Etc/GMT': 'UTC',
  'Etc/UCT': 'UTC',
  'Etc/Zulu': 'UTC',
  GMT: 'UTC',
  UCT: 'UTC',
  Zulu: 'UTC',
}))

export type TimeZonePickerLabels = CatalogPickerLabels
export type TimeZonePickerItem = CatalogPickerItem
export type TimeZonePickerView = CatalogPickerView
export type TimeZonePickerBinding = CatalogPickerBinding

export interface TimeZoneInfo {
  id: string
  /** City of the zone, translated when `cityNames` has it. */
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
  /**
   * Translated names of cities and regions, by zone (`Europe/Kyiv`) or region (`Europe`). Browsers cannot name cities.
   * For Ukrainian, import `ukrainianTimeZoneCities` from `@umstack/core/time-zone-cities-uk`.
   */
  cityNames?: Readonly<Record<string, string>>
  /** Fixed time, for tests and screenshots. Without it, the time appears in the browser and follows the clock. */
  now?: Date | number
  /** Show the current local time in each row and on the trigger. Defaults to `true`. */
  showCurrentTime?: boolean
  /** Show the UTC offset (such as `UTC+02:00`). Defaults to `true`. */
  showOffset?: boolean
}

const timeZonePickerLabels = /* @__PURE__ */ labelTable<TimeZonePickerLabels>(({ t }) => ({
  field: t('timeZonePicker.field', 'Time zone'),
  placeholder: t('timeZonePicker.placeholder', 'Choose a time zone'),
  search: t('timeZonePicker.search', 'Search time zones'),
  clear: t('timeZonePicker.clear', 'Clear time zone'),
  empty: t('timeZonePicker.empty', 'No time zones found.'),
  results: count => t('timeZonePicker.results', { one: '{count} time zone available.', other: '{count} time zones available.' }, { count }),
  required: t('timeZonePicker.required', 'Choose a time zone.'),
}))

let supportedCache: readonly string[] | undefined

/** Returns the current names of all time zones that the browser supports. */
export function supportedTimeZones(): readonly string[] {
  if (supportedCache) return supportedCache
  const zones = typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : fallbackTimeZoneData.split(' ')
  return supportedCache = [...new Set(['UTC', ...zones.map(normalizeTimeZone)])]
}

/** Replaces an old IANA name such as `Europe/Kiev` with the current one, `Europe/Kyiv`. */
export function normalizeTimeZone(zone: string): string {
  const name = zone.trim()
  return renamedZones.get(name) ?? sameZones.get(name) ?? name
}

/** Formats signed offset minutes into canonical `UTC+02:00` / `UTC-05:00` / `UTC+00:00`. */
export function formatUtcOffset(offsetMinutes: number): string {
  const sign = offsetMinutes < 0 ? '-' : '+'
  const abs = Math.abs(offsetMinutes)
  const hours = String(Math.floor(abs / 60)).padStart(2, '0')
  const minutes = String(abs % 60).padStart(2, '0')
  return `UTC${sign}${hours}:${minutes}`
}

/** One formatter for each zone gives both its wall clock and its name. Creating one is slow, using it is not. */
const zoneFormats = new Map<string, Intl.DateTimeFormat | null>()
const timeFormats = new Map<string, Intl.DateTimeFormat>()

function zoneFormat(id: string, locale: string): Intl.DateTimeFormat | null {
  return cachedFormat(zoneFormats, `${locale}|${id}`, () => {
    const oldName = [...renamedZones].find(([, name]) => name === id)?.[0]
    for (const timeZone of oldName ? [id, oldName] : [id]) {
      try {
        return new Intl.DateTimeFormat(locale, {
          timeZone,
          timeZoneName: 'long',
          calendar: 'gregory',
          numberingSystem: 'latn',
          hourCycle: 'h23',
          year: 'numeric',
          month: 'numeric',
          day: 'numeric',
          hour: 'numeric',
          minute: 'numeric',
          second: 'numeric',
        })
      } catch {
        // The browser does not know this name.
      }
    }
    return null
  })
}

function readZone(id: string, locale: string, now: number): { offset: number; name: string } | undefined {
  const parts = zoneFormat(id, locale)?.formatToParts(now)
  if (!parts) return undefined
  const read = (type: Intl.DateTimeFormatPartTypes) => parts.find(part => part.type === type)?.value ?? ''
  const wall = Date.UTC(+read('year'), +read('month') - 1, +read('day'), +read('hour'), +read('minute'), +read('second'))
  return { offset: Math.round((wall - now) / 60_000), name: read('timeZoneName') }
}

function wallTime(offset: number, now: number, { locale = 'en', hour12 }: Pick<TimeZonePickerOptions, 'locale' | 'hour12'>): string {
  return cachedFormat(timeFormats, `${locale}|${hour12}`, () => new Intl.DateTimeFormat(locale, {
    timeZone: 'UTC', hour: '2-digit', minute: '2-digit', hour12,
  })).format(now + offset * 60_000)
}

type TimeZoneDescribeOptions = Pick<TimeZonePickerOptions, 'now' | 'locale' | 'hour12' | 'cityNames'>

/** Computes offset, formatted current time, and display metadata for a single IANA time zone. */
export function describeTimeZone(timeZone: string, options: TimeZoneDescribeOptions = {}): TimeZoneInfo | undefined {
  const id = normalizeTimeZone(timeZone)
  const now = Number(options.now ?? Date.now())
  const zone = id ? readZone(id, options.locale ?? 'en', now) : undefined
  if (!zone) return undefined
  const segments = id.split('/')
  const translate = (key: string, name: string) => options.cityNames?.[key] ?? name.replaceAll('_', ' ')
  return {
    id,
    city: translate(id, segments.at(-1)!),
    region: segments.slice(0, -1).map(name => translate(name, name)).join(' / '),
    offset: formatUtcOffset(zone.offset),
    offsetMinutes: zone.offset,
    currentTime: wallTime(zone.offset, now, options),
    zoneName: zone.name,
  }
}

/** Ways to write an offset in a search: `UTC+02:00`, `GMT+2`, `+2`. */
function offsetKeywords(offset: string): string[] {
  const full = offset.slice(3)
  const short = full.replace(/^([+-])0/, '$1').replace(/:00$/, '')
  return [full, short].flatMap(text => [text, `UTC${text}`, `GMT${text}`])
}

type TimeZoneListOptions = TimeZoneDescribeOptions & Pick<TimeZonePickerOptions, 'timeZones' | 'preferred' | 'showCurrentTime' | 'showOffset'>

function timeZoneItem(info: TimeZoneInfo, { showOffset = true, showCurrentTime = true, now }: TimeZoneListOptions): TimeZonePickerItem {
  const { id, city, region, offset, zoneName } = info
  return {
    value: id,
    label: region ? `${city} (${region})` : city,
    secondary: [showOffset && offset, zoneName !== id && zoneName].filter(Boolean).join(' · ') || undefined,
    // The clock of a server is not the clock of the reader, so only a fixed time is written there.
    trailing: showCurrentTime && now !== undefined ? info.currentTime : undefined,
    trailingDir: 'ltr',
    keywords: [
      id,
      id.split('/').at(-1)!.replaceAll('_', ' '),
      city,
      ...offsetKeywords(offset),
      ...[...renamedZones].filter(([, name]) => name === id).map(([name]) => name.split('/').at(-1)!.replaceAll('_', ' ')),
      ...(id === 'Europe/Kyiv' ? ['Київ', 'Україна', 'Ukraine'] : []),
    ],
  }
}

/** Builds time zone picker items sorted by UTC offset and then by city. */
export function listTimeZones(options: TimeZoneListOptions = {}): TimeZonePickerItem[] {
  const now = Number(options.now ?? Date.now())
  const ids = new Set((options.timeZones?.length ? options.timeZones : supportedTimeZones()).map(normalizeTimeZone))
  const compare = catalogOrder(options.locale ?? 'en')
  const items = [...ids]
    .map(id => describeTimeZone(id, { ...options, now }))
    .filter(info => info !== undefined)
    .sort((a, b) => a.offsetMinutes - b.offsetMinutes || compare(a.city, b.city))
    .map(info => timeZoneItem(info, options))
  return orderPreferredItems(items, options.preferred, normalizeTimeZone)
}

export const timeZonePickerConfig: CatalogPickerConfig<TimeZonePickerOptions> = {
  prefix: 'time-zone-picker',
  defaultLabels: /* @__PURE__ */ timeZonePickerLabels(),
  localizedLabels: timeZonePickerLabels,
  resolveItems: listTimeZones,
  describe: (value, options) => {
    const info = describeTimeZone(value, options)
    return info && timeZoneItem(info, options)
  },
  listOptions: ['timeZones', 'preferred', 'locale', 'now', 'cityNames', 'showOffset', 'showCurrentTime', 'hour12'],
  normalizeValue: normalizeTimeZone,
  liveText: (item, options, clock) => {
    if (options.showCurrentTime === false) return undefined
    const now = Number(options.now ?? clock)
    const zone = readZone(item.value, options.locale ?? 'en', now)
    return zone && wallTime(zone.offset, now, options)
  },
}

/** Creates a `CatalogPickerState` configured for IANA time zones with current time. */
export function createTimeZonePickerState(id: string, options: TimeZonePickerOptions = {}): CatalogPickerState<TimeZonePickerOptions> {
  return new CatalogPickerState(id, timeZonePickerConfig, options)
}

export { connectCatalogPicker as connectTimeZonePicker, syncCatalogPicker as syncTimeZonePicker }
