import { currencyPickerConfig } from '@umstack/core'
import type { CurrencyPickerOptions } from '@umstack/core'
import { CatalogPickerField } from './catalog-picker-field.js'
import type { CatalogPickerSolidBaseProps } from './catalog-picker-field.js'
import '@umstack/core/css/currency-picker'

export type { CurrencyPickerItem, CurrencyPickerLabels } from '@umstack/core'

export interface CurrencyPickerProps
  extends CatalogPickerSolidBaseProps, Omit<CurrencyPickerOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {}

export function CurrencyPicker(props: CurrencyPickerProps) {
  return (
    <CatalogPickerField
      config={currencyPickerConfig}
      pickerProps={props}
      readOptions={() => ({
        value: props.value,
        defaultValue: props.defaultValue,
        currencies: props.currencies,
        preferred: props.preferred,
        showSymbol: props.showSymbol,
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
