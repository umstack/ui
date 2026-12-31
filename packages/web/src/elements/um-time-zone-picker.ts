import { timeZonePickerConfig } from '@umstack/core'
import type { TimeZonePickerOptions } from '@umstack/core'
import { UmCatalogPickerBase } from './catalog-picker-base.js'
import '@umstack/core/css/time-zone-picker'

export type { TimeZonePickerLabels, TimeZonePickerOptions } from '@umstack/core'

/** Searchable IANA time zone picker custom element displaying current local times. Fires `um-value-change` and `um-open-change`. */
export class UmTimeZonePicker extends UmCatalogPickerBase<TimeZonePickerOptions> {
  static observedAttributes = [...UmCatalogPickerBase.baseAttributes, 'time-zones', 'hour12', 'now', 'show-current-time', 'show-offset']

  protected readonly pickerConfig = timeZonePickerConfig
  private fixedNow: Date | number | undefined
  private cities: Readonly<Record<string, string>> | undefined

  get timeZones(): readonly string[] | undefined { return this.parseListAttr('time-zones') }
  set timeZones(next: readonly string[] | undefined) { this.setListProp('time-zones', next) }

  get now(): Date | number | undefined { return this.fixedNow }
  set now(next: Date | number | undefined) {
    this.fixedNow = next
    this.syncView()
  }

  /** Translated city and region names. See `cityNames` of the other adapters. */
  get cityNames(): Readonly<Record<string, string>> | undefined { return this.cities }
  set cityNames(next: Readonly<Record<string, string>> | undefined) {
    this.cities = next
    this.syncView()
  }

  override connectedCallback(): void {
    this.upgradeProps(['timeZones', 'now', 'cityNames'])
    super.connectedCallback()
  }

  protected buildDomainOptions(): Partial<TimeZonePickerOptions> {
    const hour12Attr = this.getAttribute('hour12')
    const nowAttr = this.getAttribute('now')
    const parsedNow = this.fixedNow !== undefined
      ? this.fixedNow
      : nowAttr
        ? (Number.isFinite(Number(nowAttr)) ? Number(nowAttr) : Date.parse(nowAttr))
        : undefined
    return {
      timeZones: this.timeZones,
      preferred: this.preferred,
      cityNames: this.cities,
      hour12: hour12Attr === null ? undefined : hour12Attr !== 'false',
      now: Number.isNaN(parsedNow) ? undefined : parsedNow,
      showCurrentTime: this.getAttribute('show-current-time') !== 'false',
      showOffset: this.getAttribute('show-offset') !== 'false',
    }
  }
}
