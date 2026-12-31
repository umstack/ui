<script lang="ts">
  import { untrack } from 'svelte'
  import type { I18nConfig } from '@umstack/core'
  import type { localizedPage } from '../../core/test-support/localized-page-contract.js'
  import { DurationField } from '../src/duration-field.js'
  import { I18nProvider } from '../src/i18n.js'
  import { RepeatRule } from '../src/repeat-rule.js'
  import { SeatMap } from '../src/seat-map.js'

  let { page, initial }: { page: typeof localizedPage; initial: I18nConfig } = $props()
  let config = $state.raw(untrack(() => initial))

  export function update(next: I18nConfig) {
    config = next
  }
</script>

<I18nProvider locale={config.locale} locales={config.locales}>
  <SeatMap {...page.seatMap} />
  <DurationField {...page.durationField} />
  <RepeatRule {...page.repeatRule} />
</I18nProvider>
