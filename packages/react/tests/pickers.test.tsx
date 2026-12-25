import { act, StrictMode, type ComponentType } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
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
let lastAct: Promise<void> = Promise.resolve()
/** One at a time: an owner that updates while a test flushes would overlap two `act()` calls, which breaks React for the rest of the file. */
const runAct = (fn: () => void | Promise<void>): Promise<void> => {
  const run = lastAct.then(async () => {
    testGlobal.IS_REACT_ACT_ENVIRONMENT = true
    try {
      await act(async () => { await fn() })
    } finally {
      delete testGlobal.IS_REACT_ACT_ENVIRONMENT
    }
  })
  lastAct = run.catch(() => {})
  return run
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

it('hydrates two of each picker on one page without a mismatch or a shared id', async () => {
  const storedFilter = { id: 'root', kind: 'group' as const, combinator: 'and' as const, items: [] }
  const page = (
    <form>
      {[1, 2].map(key => (
        <section key={key}>
          <CountryPicker label="Country" defaultValue="UA" />
          <LanguagePicker label="Language" defaultValue="uk" locale="uk" />
          <TimeZonePicker label="Zone" defaultValue="Europe/Kiev" />
          <CurrencyPicker label="Currency" defaultValue="UAH" />
          <MentionField label="Note" defaultValue={'Hi\r\n@olena'} items={[{ value: 'olena', label: 'Olena' }]} />
          <FilterBuilder label="Filters" defaultValue={storedFilter} fields={[{ name: 'title', label: 'Title', type: 'text' }]} />
          <EmojiPicker label="Emoji" defaultValue="🎉" recentStorageKey="recent" inline={key === 2} />
        </section>
      ))}
    </form>
  )
  const now = vi.spyOn(Date, 'now').mockReturnValue(Date.UTC(2026, 0, 15, 12, 0))
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  const host = document.createElement('div')
  document.body.append(host)
  host.innerHTML = renderToString(page)
  // The browser opens the page later than the server wrote it.
  now.mockReturnValue(Date.UTC(2026, 0, 15, 12, 7))
  const recoverable = vi.fn()
  let root!: ReturnType<typeof hydrateRoot>
  testGlobal.IS_REACT_ACT_ENVIRONMENT = true
  try {
    await act(async () => { root = hydrateRoot(host, page, { onRecoverableError: recoverable }) })
    expect(recoverable).not.toHaveBeenCalled()
    expect(error).not.toHaveBeenCalled()
    expect(host.querySelector('.time-zone-picker .catalog-picker-code')!.textContent).toMatch(/0?2:07/)
    const ids = [...host.querySelectorAll('[id]')].map(node => node.id)
    expect(ids.length).toBeGreaterThan(40)
    expect(new Set(ids).size).toBe(ids.length)
    await act(async () => { root.unmount() })
  } finally {
    delete testGlobal.IS_REACT_ACT_ENVIRONMENT
    now.mockRestore()
    error.mockRestore()
    host.remove()
  }
})
