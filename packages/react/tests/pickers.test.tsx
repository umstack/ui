import { act, StrictMode, type ComponentType } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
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

const testGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
const runAct = async (fn: () => void | Promise<void>) => {
  testGlobal.IS_REACT_ACT_ENVIRONMENT = true
  try {
    await act(fn)
  } finally {
    delete testGlobal.IS_REACT_ACT_ENVIRONMENT
  }
}

function mountReact<TProps extends object>(Component: ComponentType<TProps>) {
  return async (host: HTMLElement, initial: TProps) => {
    const root = createRoot(host)
    const update = (props: TProps) => runAct(async () => {
      root.render(<StrictMode><form><Component {...props} /></form></StrictMode>)
    })
    await update(initial)
    return {
      update,
      flush: () => runAct(async () => { await Promise.resolve() }),
      destroy: () => runAct(async () => { root.unmount() }),
    }
  }
}

countryPickerContract('React', mountReact(CountryPicker))
languagePickerContract('React', mountReact(LanguagePicker))
timeZonePickerContract('React', mountReact(TimeZonePicker))
currencyPickerContract('React', mountReact(CurrencyPicker))
mentionFieldContract('React', mountReact(MentionField))
filterBuilderContract('React', mountReact(FilterBuilder))
emojiPickerContract('React', mountReact(EmojiPicker))

it('renders server HTML with initial form values and labels for all pickers', () => {
  const html = renderToString(
    <>
      <CountryPicker label="Country" name="country" defaultValue="UA" />
      <LanguagePicker label="Language" name="lang" defaultValue="uk" />
      <TimeZonePicker label="Zone" name="tz" defaultValue="Europe/Kyiv" now={Date.UTC(2026, 0, 15, 12, 0)} hour12={false} />
      <CurrencyPicker label="Currency" name="curr" defaultValue="UAH" />
      <MentionField label="Note" name="note" defaultValue="Hi @olena" items={[{ value: 'olena', label: 'Olena' }]} />
      <FilterBuilder label="Filters" name="filters" fields={[{ name: 'title', label: 'Title', type: 'text' }]} />
      <EmojiPicker label="Emoji" name="emoji" defaultValue="🎉" />
    </>,
  )
  expect(html).toContain('name="country"')
  expect(html).toContain('value="UA"')
  expect(html).toContain('name="lang"')
  expect(html).toContain('value="uk"')
  expect(html).toContain('name="tz"')
  expect(html).toContain('value="Europe/Kyiv"')
  expect(html).toContain('name="curr"')
  expect(html).toContain('value="UAH"')
  expect(html).toContain('name="note"')
  expect(html).toContain('name="filters"')
  expect(html).toContain('name="emoji"')
  expect(html).toContain('value="🎉"')
})
