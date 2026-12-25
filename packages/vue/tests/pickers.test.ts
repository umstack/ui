import { createApp, createSSRApp, h, nextTick, ref, type Component } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { expect, it } from 'vitest'
import { countryPickerContract } from '../../core/test-support/country-picker-contract.js'
import { currencyPickerContract } from '../../core/test-support/currency-picker-contract.js'
import { emojiPickerContract } from '../../core/test-support/emoji-picker-contract.js'
import { filterBuilderContract } from '../../core/test-support/filter-builder-contract.js'
import { languagePickerContract } from '../../core/test-support/language-picker-contract.js'
import { mentionFieldContract } from '../../core/test-support/mention-field-contract.js'
import { timeZonePickerContract } from '../../core/test-support/time-zone-picker-contract.js'
import { CountryPicker } from '../src/country-picker.js'
import { CurrencyPicker } from '../src/currency-picker.js'
import { EmojiPicker } from '../src/emoji-picker.js'
import { FilterBuilder } from '../src/filter-builder.js'
import { LanguagePicker } from '../src/language-picker.js'
import { MentionField } from '../src/mention-field.js'
import { TimeZonePicker } from '../src/time-zone-picker.js'

function mountVue<TProps extends object>(component: Component) {
  return (host: HTMLElement, initial: TProps) => {
    const current = ref({ ...initial })
    const app = createApp({ render: () => h('form', [h(component, current.value)]) })
    app.mount(host)
    return {
      async update(next: TProps) {
        current.value = { ...next }
        await nextTick()
      },
      flush: async () => {
        await nextTick()
        await nextTick()
      },
      destroy: () => app.unmount(),
    }
  }
}

countryPickerContract('Vue', mountVue(CountryPicker))
languagePickerContract('Vue', mountVue(LanguagePicker))
timeZonePickerContract('Vue', mountVue(TimeZonePicker))
currencyPickerContract('Vue', mountVue(CurrencyPicker))
mentionFieldContract('Vue', mountVue(MentionField))
filterBuilderContract('Vue', mountVue(FilterBuilder))
emojiPickerContract('Vue', mountVue(EmojiPicker))

it('renders server HTML for all seven pickers', async () => {
  const html = await renderToString(createSSRApp({
    render: () => h('div', [
      h(CountryPicker, { label: 'Country', name: 'country', defaultValue: 'UA' }),
      h(LanguagePicker, { label: 'Language', name: 'lang', defaultValue: 'uk' }),
      h(TimeZonePicker, { label: 'Zone', name: 'tz', defaultValue: 'Europe/Kyiv', now: Date.UTC(2026, 0, 15, 12, 0), hour12: false }),
      h(CurrencyPicker, { label: 'Currency', name: 'curr', defaultValue: 'UAH' }),
      h(MentionField, { label: 'Note', name: 'note', defaultValue: 'Hi @olena', items: [{ value: 'olena', label: 'Olena' }] }),
      h(FilterBuilder, { label: 'Filters', name: 'filters', fields: [{ name: 'title', label: 'Title', type: 'text' }] }),
      h(EmojiPicker, { label: 'Emoji', name: 'emoji', defaultValue: '🎉' }),
    ]),
  }))
  expect(html).toContain('name="country"')
  expect(html).toContain('value="UA"')
  expect(html).toContain('name="lang"')
  expect(html).toContain('value="uk"')
  expect(html).toContain('name="tz"')
  expect(html).toContain('name="curr"')
  expect(html).toContain('name="note"')
  expect(html).toContain('name="filters"')
  expect(html).toContain('name="emoji"')
})
