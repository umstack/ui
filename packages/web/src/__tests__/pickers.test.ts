import { afterEach, beforeAll, expect, it, vi } from 'vitest'
import { createFilterGroup } from '../../../core/src/filter-model.js'
import { countryPickerContract } from '../../../core/test-support/country-picker-contract.js'
import { currencyPickerContract } from '../../../core/test-support/currency-picker-contract.js'
import { emojiPickerContract } from '../../../core/test-support/emoji-picker-contract.js'
import { filterBuilderContract } from '../../../core/test-support/filter-builder-contract.js'
import { languagePickerContract } from '../../../core/test-support/language-picker-contract.js'
import { mentionFieldContract } from '../../../core/test-support/mention-field-contract.js'
import { timeZonePickerContract } from '../../../core/test-support/time-zone-picker-contract.js'
import { UmCountryPicker } from '../elements/um-country-picker.js'
import { UmCurrencyPicker } from '../elements/um-currency-picker.js'
import { UmEmojiPicker } from '../elements/um-emoji-picker.js'
import { UmFilterBuilder } from '../elements/um-filter-builder.js'
import { UmLanguagePicker } from '../elements/um-language-picker.js'
import { UmMentionField } from '../elements/um-mention-field.js'
import { UmTimeZonePicker } from '../elements/um-time-zone-picker.js'

beforeAll(() => {
  const defs: [string, CustomElementConstructor][] = [
    ['um-country-picker', UmCountryPicker],
    ['um-language-picker', UmLanguagePicker],
    ['um-time-zone-picker', UmTimeZonePicker],
    ['um-currency-picker', UmCurrencyPicker],
    ['um-mention-field', UmMentionField],
    ['um-filter-builder', UmFilterBuilder],
    ['um-emoji-picker', UmEmojiPicker],
  ]
  for (const [tag, ctor] of defs) {
    if (!customElements.get(tag)) customElements.define(tag, ctor)
  }
})

afterEach(() => document.body.replaceChildren())

const attrMap: Record<string, string> = {
  recentStorageKey: 'recent-storage-key',
  defaultValue: 'default-value',
  readOnly: 'readonly',
  errorMessage: 'error-message',
  validationBehavior: 'validation-behavior',
  mentionsName: 'mentions-name',
  timeZones: 'time-zones',
  showFlags: 'show-flags',
  showCode: 'show-code',
  showNativeName: 'show-native-name',
  showCurrentTime: 'show-current-time',
  showOffset: 'show-offset',
  showSymbol: 'show-symbol',
  maxSuggestions: 'max-suggestions',
  maxDepth: 'max-depth',
  allowGroups: 'allow-groups',
  skinTone: 'skin-tone',
  defaultSkinTone: 'default-skin-tone',
  maxRecent: 'max-recent',
}

function applyProps(el: HTMLElement, next: Record<string, unknown>, prev: Record<string, unknown> = {}) {
  for (const key of new Set([...Object.keys(prev), ...Object.keys(next)])) {
    const val = next[key]
    if (key.startsWith('on')) continue
    if (key === 'items' || key === 'loadItems' || key === 'fields' || key === 'labels' || key === 'emojis' || key === 'recent' || key === 'now') {
      ;(el as unknown as Record<string, unknown>)[key] = val
      continue
    }
    if (el instanceof UmFilterBuilder && (key === 'value' || key === 'defaultValue')) {
      ;(el as unknown as Record<string, unknown>)[key] = val
      continue
    }
    const attr = attrMap[key] ?? key
    if (val === undefined || val === false) {
      el.removeAttribute(attr)
    } else if (val === true) {
      el.setAttribute(attr, '')
    } else if (Array.isArray(val)) {
      el.setAttribute(attr, val.join(' '))
    } else {
      el.setAttribute(attr, String(val))
    }
  }
}

function mountWeb<TProps extends object>(tag: string) {
  return (host: HTMLElement, initial: TProps) => {
    let current = { ...initial } as Record<string, unknown>
    const el = document.createElement(tag)
    el.addEventListener('um-value-change', event => {
      const detail = (event as CustomEvent<{ value: unknown; mentions?: unknown }>).detail
      const handler = current.onValueChange as ((v: unknown, m?: unknown) => void) | undefined
      if ('mentions' in detail) handler?.(detail.value, detail.mentions)
      else handler?.(detail.value)
    })
    el.addEventListener('um-select', event => {
      const handler = current.onSelect as ((item: unknown) => void) | undefined
      handler?.((event as CustomEvent<{ item: unknown }>).detail.item)
    })
    el.addEventListener('um-skin-tone-change', event => {
      const handler = current.onSkinToneChange as ((tone: unknown) => void) | undefined
      handler?.((event as CustomEvent<{ skinTone: unknown }>).detail.skinTone)
    })
    applyProps(el, current)
    const form = document.createElement('form')
    form.append(el)
    host.append(form)
    return {
      update(next: TProps) {
        applyProps(el, next as Record<string, unknown>, current)
        current = { ...next } as Record<string, unknown>
      },
      flush: () => Promise.resolve(),
      destroy: () => host.replaceChildren(),
    }
  }
}

countryPickerContract('Web', mountWeb('um-country-picker'), { controlled: false })
languagePickerContract('Web', mountWeb('um-language-picker'), { controlled: false })
timeZonePickerContract('Web', mountWeb('um-time-zone-picker'), { controlled: false })
currencyPickerContract('Web', mountWeb('um-currency-picker'), { controlled: false })
mentionFieldContract('Web', mountWeb('um-mention-field'), { controlled: false })
filterBuilderContract('Web', mountWeb('um-filter-builder'), { controlled: false })
emojiPickerContract('Web', mountWeb('um-emoji-picker'), { controlled: false })

it('goes on after a text is assigned to MentionField, and reads its triggers from attributes', async () => {
  const form = document.createElement('form')
  form.innerHTML = '<um-mention-field name="note" triggers="@ #" allow-spaces></um-mention-field>'
  document.body.append(form)
  const field = form.querySelector<UmMentionField>('um-mention-field')!
  field.items = [{ value: 'olena', label: 'Olena Koval', trigger: '@' }, { value: 'exams', label: 'Winter exams', trigger: '#' }]
  field.value = 'About '
  const textarea = form.querySelector('textarea')!
  const type = (text: string) => {
    textarea.value = text
    textarea.setSelectionRange(text.length, text.length)
    textarea.dispatchEvent(new Event('input', { bubbles: true }))
  }
  expect(new FormData(form).get('note')).toBe('About ')
  type('About #winter e')
  form.querySelector<HTMLElement>('.mention-field-option')!.click()
  expect(field.value).toBe('About #exams ')
  type('About #exams and @')
  expect([field.value, form.querySelector('.mention-field-option-label')!.textContent]).toEqual(['About #exams and @', 'Olena Koval'])
  field.value = ''
  expect(textarea.value).toBe('')
})

it('goes on after a value, a skin tone and recent emojis are assigned to EmojiPicker', () => {
  const form = document.createElement('form')
  form.innerHTML = '<um-emoji-picker name="icon" inline skin-tone="\u{1F3FD}"></um-emoji-picker>'
  document.body.append(form)
  const picker = form.querySelector<UmEmojiPicker>('um-emoji-picker')!
  picker.value = '🚀'
  picker.recent = ['🎉']
  expect(new FormData(form).get('icon')).toBe('🚀')
  const tone = () => form.querySelector<HTMLElement>('.emoji-picker-tone[aria-pressed="true"]')!.dataset.emojiTone
  expect(tone()).toBe('\u{1F3FD}')
  form.querySelector<HTMLElement>('.emoji-picker-tone')!.click()
  expect(tone()).toBe('')
  form.querySelector<HTMLElement>('[data-emoji-value="😀"]')!.click()
  expect([picker.value, new FormData(form).get('icon'), picker.recent]).toEqual(['😀', '😀', ['😀', '🎉']])
  picker.value = ''
  expect(new FormData(form).get('icon')).toBe('')
})

it('keeps one DOM tree and one listener set when moving a picker across forms', () => {
  const [first, second] = [document.createElement('form'), document.createElement('form')]
  document.body.append(first, second)
  const picker = document.createElement('um-country-picker') as UmCountryPicker
  picker.setAttribute('name', 'country')
  picker.setAttribute('default-value', 'UA')
  first.append(picker)

  const onChange = vi.fn()
  picker.addEventListener('um-value-change', onChange)
  second.append(picker)
  expect(new FormData(second).get('country')).toBe('UA')
  expect(picker.querySelectorAll('.country-picker')).toHaveLength(1)

  picker.querySelector<HTMLButtonElement>('.catalog-picker-trigger')!.click()
  picker.querySelector<HTMLElement>('.catalog-picker-option[data-value="PL"]')!.click()
  expect(onChange).toHaveBeenCalledOnce()
  expect(new FormData(second).get('country')).toBe('PL')
})

it('takes an assigned filter, keeps later edits, and gives two builders their own state', () => {
  const form = document.createElement('form')
  document.body.append(form)
  const [first, second] = ['one', 'two'].map(name => {
    const builder = document.createElement('um-filter-builder') as UmFilterBuilder
    builder.setAttribute('name', name)
    builder.fields = [{ name: 'title', label: 'Title', type: 'text' }]
    builder.value = createFilterGroup('and', [{ id: 'a', kind: 'rule', field: 'title', operator: 'contains', value: name }], 'root')
    form.append(builder)
    return builder
  }) as [UmFilterBuilder, UmFilterBuilder]
  const onChange = vi.fn()
  first.addEventListener('um-value-change', onChange)

  first.querySelector<HTMLButtonElement>('[data-fb-action="add-rule"]')!.click()
  expect([first, second].map(item => item.querySelectorAll('.filter-builder-rule').length)).toEqual([2, 1])
  expect(onChange).toHaveBeenCalledOnce()
  expect(first.value.items).toHaveLength(2)

  first.value = createFilterGroup('or', [], 'root')
  expect(first.querySelectorAll('.filter-builder-rule')).toHaveLength(0)
  expect(JSON.parse(String(new FormData(form).get('one')))).toEqual({ id: 'root', kind: 'group', combinator: 'or', items: [] })
  expect(onChange).toHaveBeenCalledOnce()
})

it('shows a default filter that is assigned while the builder is on the page, until someone edits the filter', () => {
  const builder = document.createElement('um-filter-builder') as UmFilterBuilder
  document.body.append(builder)
  builder.fields = [{ name: 'title', label: 'Title', type: 'text' }]
  const rule = (id: string) => ({ id, kind: 'rule', field: 'title', operator: 'contains', value: id } as const)
  const onChange = vi.fn()
  builder.addEventListener('um-value-change', onChange)

  builder.defaultValue = createFilterGroup('and', [rule('a'), rule('b')], 'root')
  expect(builder.querySelectorAll('.filter-builder-rule')).toHaveLength(2)
  expect(onChange).not.toHaveBeenCalled()

  builder.querySelector<HTMLButtonElement>('[data-fb-action="add-rule"]')!.click()
  builder.defaultValue = createFilterGroup('and', [], 'root')
  expect(builder.querySelectorAll('.filter-builder-rule')).toHaveLength(3)
})

it('takes an assigned code, keeps a later choice, and names cities from a table', () => {
  const form = document.createElement('form')
  document.body.append(form)
  const picker = document.createElement('um-time-zone-picker') as UmTimeZonePicker
  picker.setAttribute('name', 'zone')
  picker.setAttribute('time-zones', 'Europe/Kyiv Asia/Tokyo')
  picker.cityNames = { 'Europe/Kyiv': 'Київ', Europe: 'Європа' }
  picker.value = 'Europe/Kyiv'
  form.append(picker)
  const onChange = vi.fn()
  picker.addEventListener('um-value-change', onChange)
  const trigger = picker.querySelector<HTMLButtonElement>('.catalog-picker-trigger')!
  expect(trigger.textContent).toContain('Київ (Європа)')

  trigger.click()
  picker.querySelector<HTMLElement>('[data-value="Asia/Tokyo"]')!.click()
  expect([picker.value, new FormData(form).get('zone')]).toEqual(['Asia/Tokyo', 'Asia/Tokyo'])
  picker.setAttribute('value', 'Europe/Kiev')
  expect([picker.value, new FormData(form).get('zone')]).toEqual(['Europe/Kyiv', 'Europe/Kyiv'])
  expect(onChange).toHaveBeenCalledOnce()
})
