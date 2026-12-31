import { flushSync, mount, tick, unmount } from 'svelte'
import { countryPickerContract } from '../../core/test-support/country-picker-contract.js'
import { currencyPickerContract } from '../../core/test-support/currency-picker-contract.js'
import { emojiPickerContract } from '../../core/test-support/emoji-picker-contract.js'
import { filterBuilderContract } from '../../core/test-support/filter-builder-contract.js'
import { languagePickerContract } from '../../core/test-support/language-picker-contract.js'
import { mentionFieldContract } from '../../core/test-support/mention-field-contract.js'
import { timeZonePickerContract } from '../../core/test-support/time-zone-picker-contract.js'
import PickersHarness from './PickersHarness.svelte'

type Kind = 'country' | 'language' | 'timeZone' | 'currency' | 'mention' | 'filter' | 'emoji'

function mountSvelte<TProps extends object>(kind: Kind) {
  return (host: HTMLElement, initial: TProps) => {
    const app = mount(PickersHarness, { target: host, props: { kind, initial: initial as Record<string, unknown> } })
    const flush = async () => {
      flushSync()
      await tick()
      flushSync()
    }
    return {
      update: async (next: TProps) => {
        app.update(next as Record<string, unknown>)
        await flush()
      },
      flush,
      destroy: () => unmount(app),
    }
  }
}

countryPickerContract('Svelte', mountSvelte('country'))
languagePickerContract('Svelte', mountSvelte('language'))
timeZonePickerContract('Svelte', mountSvelte('timeZone'))
currencyPickerContract('Svelte', mountSvelte('currency'))
mentionFieldContract('Svelte', mountSvelte('mention'))
filterBuilderContract('Svelte', mountSvelte('filter'))
emojiPickerContract('Svelte', mountSvelte('emoji'))
