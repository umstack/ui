import type { TimeZonePickerOptions } from '../src/time-zone-picker.js'
import { runCatalogPickerContract } from './catalog-picker-contract.js'
import type { CatalogPickerContractProps, CatalogPickerMount } from './catalog-picker-contract.js'

export type TimeZonePickerContractProps = CatalogPickerContractProps<TimeZonePickerOptions>
export type TimeZonePickerMount = CatalogPickerMount<TimeZonePickerOptions>

const fixedTimestamp = Date.UTC(2026, 0, 15, 12, 0)

export function timeZonePickerContract(
  adapter: string,
  mount: (host: HTMLElement, initial: TimeZonePickerContractProps) => TimeZonePickerMount | Promise<TimeZonePickerMount>,
  options: { controlled?: boolean } = {},
): void {
  runCatalogPickerContract(adapter, {
    componentName: 'TimeZonePicker',
    prefix: 'time-zone-picker',
    initialValue: 'UTC',
    pickValue: 'Europe/Kyiv',
    searchQuery: 'kyiv',
    expectedLabelFragment: 'Kyiv',
    extraProps: {
      timeZones: ['America/New_York', 'UTC', 'Europe/Kyiv', 'Asia/Tokyo'],
      now: fixedTimestamp,
      hour12: false,
      locale: 'en-GB',
    },
    controlled: options.controlled,
  }, mount)
}
