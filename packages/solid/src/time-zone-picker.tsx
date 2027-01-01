import { timeZonePickerConfig } from '@umstack/core'
import type { TimeZonePickerOptions } from '@umstack/core'
import { CatalogPickerField } from './catalog-picker-field.js'
import type { CatalogPickerSolidBaseProps } from './catalog-picker-field.js'
import '@umstack/core/css/time-zone-picker'

export type { TimeZoneInfo, TimeZonePickerItem, TimeZonePickerLabels } from '@umstack/core'

export interface TimeZonePickerProps
  extends CatalogPickerSolidBaseProps, Omit<TimeZonePickerOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {}

export function TimeZonePicker(props: TimeZonePickerProps) {
  return (
    <CatalogPickerField
      config={timeZonePickerConfig}
      pickerProps={props}
      readOptions={() => ({
        value: props.value,
        defaultValue: props.defaultValue,
        timeZones: props.timeZones,
        preferred: props.preferred,
        cityNames: props.cityNames,
        hour12: props.hour12,
        now: props.now,
        showCurrentTime: props.showCurrentTime,
        showOffset: props.showOffset,
        locale: props.locale,
        clearable: props.clearable,
        required: props.required,
        disabled: props.disabled,
        readOnly: props.readOnly,
        label: props.label,
        placeholder: props.placeholder,
        description: props.description,
        errorMessage: props.errorMessage,
        validationBehavior: props.validationBehavior,
        labels: props.labels,
        i18n: props.i18n,
        ariaLabel: props['aria-label'],
        ariaLabelledby: props['aria-labelledby'],
        ariaDescribedby: props['aria-describedby'],
      })}
    />
  )
}
