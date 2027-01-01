<script lang="ts">
  import { languagePickerConfig } from '@umstack/core'
  import type { LanguagePickerOptions } from '@umstack/core'
  import CatalogPickerField from './CatalogPickerField.svelte'
  import type { LanguagePickerProps } from './language-picker.js'
  import '@umstack/core/css/language-picker'

  let {
    value, defaultValue, languages, preferred, showNativeName, showCode, locale, clearable,
    required, disabled, readOnly, label, placeholder, description, errorMessage,
    validationBehavior, labels, i18n, variant = 'flat', size = 'md', radius, fullWidth = true,
    name, onValueChange, onOpenChange, class: className,
    'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby, 'aria-describedby': ariaDescribedby,
  }: LanguagePickerProps = $props()

  const options = $derived<LanguagePickerOptions>({
    value, defaultValue, languages, preferred, showNativeName, showCode, locale, clearable,
    required, disabled, readOnly, label, placeholder, description, errorMessage,
    validationBehavior, labels, i18n, ariaLabel: ariaLabel ?? undefined, ariaLabelledby: ariaLabelledby ?? undefined,
    ariaDescribedby: ariaDescribedby ?? undefined,
  })
</script>

<CatalogPickerField
  config={languagePickerConfig}
  {options}
  {variant}
  {size}
  {radius}
  {fullWidth}
  {name}
  {onValueChange}
  {onOpenChange}
  class={className as string | undefined}
/>
