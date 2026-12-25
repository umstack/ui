<script lang="ts">
  import { untrack } from 'svelte'
  import type { CountryPickerProps } from '../src/country-picker.js'
  import { CountryPicker } from '../src/country-picker.js'
  import type { CurrencyPickerProps } from '../src/currency-picker.js'
  import { CurrencyPicker } from '../src/currency-picker.js'
  import type { EmojiPickerProps } from '../src/emoji-picker.js'
  import { EmojiPicker } from '../src/emoji-picker.js'
  import type { FilterBuilderProps } from '../src/filter-builder.js'
  import { FilterBuilder } from '../src/filter-builder.js'
  import type { LanguagePickerProps } from '../src/language-picker.js'
  import { LanguagePicker } from '../src/language-picker.js'
  import type { MentionFieldProps } from '../src/mention-field.js'
  import { MentionField } from '../src/mention-field.js'
  import type { TimeZonePickerProps } from '../src/time-zone-picker.js'
  import { TimeZonePicker } from '../src/time-zone-picker.js'

  type Kind = 'country' | 'language' | 'timeZone' | 'currency' | 'mention' | 'filter' | 'emoji'

  let { kind, initial }: { kind: Kind; initial: Record<string, unknown> } = $props()
  let current = $state<Record<string, unknown>>(untrack(() => ({ ...initial })))

  export function update(next: Record<string, unknown>) {
    current = { ...next }
  }
</script>

<form>
  {#if kind === 'country'}
    <CountryPicker {...(current as CountryPickerProps)} />
  {:else if kind === 'language'}
    <LanguagePicker {...(current as LanguagePickerProps)} />
  {:else if kind === 'timeZone'}
    <TimeZonePicker {...(current as TimeZonePickerProps)} />
  {:else if kind === 'currency'}
    <CurrencyPicker {...(current as CurrencyPickerProps)} />
  {:else if kind === 'mention'}
    <MentionField {...(current as MentionFieldProps)} />
  {:else if kind === 'filter'}
    <FilterBuilder {...(current as unknown as FilterBuilderProps)} />
  {:else if kind === 'emoji'}
    <EmojiPicker {...(current as EmojiPickerProps)} />
  {/if}
</form>
