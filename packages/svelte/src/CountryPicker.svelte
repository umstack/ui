<script lang="ts">
  import { countryPickerConfig } from '@umstack/core'
  import type { CountryPickerOptions } from '@umstack/core'
  import CatalogPickerField from './CatalogPickerField.svelte'
  import type { CountryPickerProps } from './country-picker.js'
  import '@umstack/core/css/country-picker'

  let {
    value, defaultValue, countries, preferred, showFlags, showCode, locale, clearable,
    required, disabled, readOnly, label, placeholder, description, errorMessage,
    validationBehavior, labels, i18n, variant = 'flat', size = 'md', radius, fullWidth = true,
    name, onValueChange, onOpenChange, class: className,
    'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby, 'aria-describedby': ariaDescribedby,
  }: CountryPickerProps = $props()

  const options = $derived<CountryPickerOptions>({
    value, defaultValue, countries, preferred, showFlags, showCode, locale, clearable,
    required, disabled, readOnly, label, placeholder, description, errorMessage,
    validationBehavior, labels, i18n, ariaLabel: ariaLabel ?? undefined, ariaLabelledby: ariaLabelledby ?? undefined,
    ariaDescribedby: ariaDescribedby ?? undefined,
  })
</script>

<CatalogPickerField
  config={countryPickerConfig}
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
