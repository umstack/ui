import type { Handle } from '@remix-run/component'
import { timeZonePickerConfig } from '@umstack/core'
import type { TimeZonePickerOptions } from '@umstack/core'
import { catalogPickerRender } from './catalog-picker-field.js'
import type { CatalogPickerRemixBaseProps } from './catalog-picker-field.js'
import '@umstack/core/css/time-zone-picker'

export type { TimeZoneInfo, TimeZonePickerItem, TimeZonePickerLabels } from '@umstack/core'

export interface TimeZonePickerProps
  extends CatalogPickerRemixBaseProps, Omit<TimeZonePickerOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {}

export function TimeZonePicker(handle: Handle<TimeZonePickerProps>) {
  return catalogPickerRender(handle, timeZonePickerConfig)
}
