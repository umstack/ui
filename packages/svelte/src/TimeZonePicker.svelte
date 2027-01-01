<script lang="ts">
  import { timeZonePickerConfig } from '@umstack/core'
  import type { TimeZonePickerOptions } from '@umstack/core'
  import CatalogPickerField from './CatalogPickerField.svelte'
  import type { TimeZonePickerProps } from './time-zone-picker.js'
  import '@umstack/core/css/time-zone-picker'

  let {
    value, defaultValue, timeZones, preferred, cityNames, hour12, now, showCurrentTime, showOffset, locale, clearable,
    required, disabled, readOnly, label, placeholder, description, errorMessage,
    validationBehavior, labels, i18n, variant = 'flat', size = 'md', radius, fullWidth = true,
    name, onValueChange, onOpenChange, class: className,
    'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby, 'aria-describedby': ariaDescribedby,
  }: TimeZonePickerProps = $props()

  const options = $derived<TimeZonePickerOptions>({
    value, defaultValue, timeZones, preferred, cityNames, hour12, now, showCurrentTime, showOffset, locale, clearable,
    required, disabled, readOnly, label, placeholder, description, errorMessage,
    validationBehavior, labels, i18n, ariaLabel: ariaLabel ?? undefined, ariaLabelledby: ariaLabelledby ?? undefined,
    ariaDescribedby: ariaDescribedby ?? undefined,
  })
</script>

<CatalogPickerField
  config={timeZonePickerConfig}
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
