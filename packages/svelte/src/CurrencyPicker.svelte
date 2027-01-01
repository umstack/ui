<script lang="ts">
  import { currencyPickerConfig } from '@umstack/core'
  import type { CurrencyPickerOptions } from '@umstack/core'
  import CatalogPickerField from './CatalogPickerField.svelte'
  import type { CurrencyPickerProps } from './currency-picker.js'
  import '@umstack/core/css/currency-picker'

  let {
    value, defaultValue, currencies, preferred, showSymbol, showCode, locale, clearable,
    required, disabled, readOnly, label, placeholder, description, errorMessage,
    validationBehavior, labels, i18n, variant = 'flat', size = 'md', radius, fullWidth = true,
    name, onValueChange, onOpenChange, class: className,
    'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby, 'aria-describedby': ariaDescribedby,
  }: CurrencyPickerProps = $props()

  const options = $derived<CurrencyPickerOptions>({
    value, defaultValue, currencies, preferred, showSymbol, showCode, locale, clearable,
    required, disabled, readOnly, label, placeholder, description, errorMessage,
    validationBehavior, labels, i18n, ariaLabel: ariaLabel ?? undefined, ariaLabelledby: ariaLabelledby ?? undefined,
    ariaDescribedby: ariaDescribedby ?? undefined,
  })
</script>

<CatalogPickerField
  config={currencyPickerConfig}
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
