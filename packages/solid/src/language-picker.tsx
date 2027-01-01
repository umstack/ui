import { languagePickerConfig } from '@umstack/core'
import type { LanguagePickerOptions } from '@umstack/core'
import { CatalogPickerField } from './catalog-picker-field.js'
import type { CatalogPickerSolidBaseProps } from './catalog-picker-field.js'
import '@umstack/core/css/language-picker'

export type { LanguagePickerItem, LanguagePickerLabels } from '@umstack/core'

export interface LanguagePickerProps
  extends CatalogPickerSolidBaseProps, Omit<LanguagePickerOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {}

export function LanguagePicker(props: LanguagePickerProps) {
  return (
    <CatalogPickerField
      config={languagePickerConfig}
      pickerProps={props}
      readOptions={() => ({
        value: props.value,
        defaultValue: props.defaultValue,
        languages: props.languages,
        preferred: props.preferred,
        showNativeName: props.showNativeName,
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
