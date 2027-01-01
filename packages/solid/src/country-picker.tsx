import { countryPickerConfig } from '@umstack/core'
import type { CountryPickerOptions } from '@umstack/core'
import { CatalogPickerField } from './catalog-picker-field.js'
import type { CatalogPickerSolidBaseProps } from './catalog-picker-field.js'
import '@umstack/core/css/country-picker'

export type { CountryPickerItem, CountryPickerLabels } from '@umstack/core'

export interface CountryPickerProps
  extends CatalogPickerSolidBaseProps, Omit<CountryPickerOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {}

export function CountryPicker(props: CountryPickerProps) {
  return (
    <CatalogPickerField
      config={countryPickerConfig}
      pickerProps={props}
      readOptions={() => ({
        value: props.value,
        defaultValue: props.defaultValue,
        countries: props.countries,
        preferred: props.preferred,
        showFlags: props.showFlags,
        showCode: props.showCode,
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
