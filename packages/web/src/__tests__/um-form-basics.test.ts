import { afterEach, beforeAll } from 'vitest'
import { addressFieldContract } from '../../../core/test-support/address-field-contract.js'
import { choiceCardsContract } from '../../../core/test-support/choice-cards-contract.js'
import { consentFieldContract } from '../../../core/test-support/consent-field-contract.js'
import { passwordFieldContract } from '../../../core/test-support/password-field-contract.js'
import { ratingContract } from '../../../core/test-support/rating-contract.js'
import { slugFieldContract } from '../../../core/test-support/slug-field-contract.js'
import { surveyGridContract } from '../../../core/test-support/survey-grid-contract.js'
import { ukrainianNameFieldContract } from '../../../core/test-support/ukrainian-name-field-contract.js'
import { unitFieldContract } from '../../../core/test-support/unit-field-contract.js'
import { UmAddressField } from '../elements/um-address-field.js'
import { UmChoiceCards } from '../elements/um-choice-cards.js'
import { UmConsentField } from '../elements/um-consent-field.js'
import { UmPasswordField } from '../elements/um-password-field.js'
import { UmRating } from '../elements/um-rating.js'
import { UmSlugField } from '../elements/um-slug-field.js'
import { UmSurveyGrid } from '../elements/um-survey-grid.js'
import { UmUkrainianNameField } from '../elements/um-ukrainian-name-field.js'
import { UmUnitField } from '../elements/um-unit-field.js'

beforeAll(() => {
  const defs: [string, CustomElementConstructor][] = [
    ['um-password-field', UmPasswordField],
    ['um-choice-cards', UmChoiceCards],
    ['um-survey-grid', UmSurveyGrid],
    ['um-rating', UmRating],
    ['um-unit-field', UmUnitField],
    ['um-ukrainian-name-field', UmUkrainianNameField],
    ['um-address-field', UmAddressField],
    ['um-consent-field', UmConsentField],
    ['um-slug-field', UmSlugField],
  ]
  for (const [tag, ctor] of defs) {
    if (!customElements.get(tag)) customElements.define(tag, ctor)
  }
})
afterEach(() => document.body.replaceChildren())

function syncAttrs(el: HTMLElement, next: Record<string, unknown>, prev: Record<string, unknown>, attrMap: Record<string, string>, skip: Set<string>) {
  for (const key of new Set([...Object.keys(prev), ...Object.keys(next)])) {
    if (skip.has(key)) continue
    const val = next[key]
    const name = attrMap[key] ?? key
    if (val === undefined || val === false || val === null) el.removeAttribute(name)
    else el.setAttribute(name, val === true ? '' : String(val))
  }
}

passwordFieldContract('Web', (host, initial) => {
  let current = initial
  const el = document.createElement('um-password-field') as UmPasswordField
  el.addEventListener('um-value-change', () => current.onValueChange?.(el.value))
  const apply = (next: typeof initial, prev: Partial<typeof initial> = {}) => {
    el.rules = next.rules
    el.defaultValue = next.defaultValue
    if (next.value !== undefined) el.value = next.value
    el.labels = next.labels
    syncAttrs(el, next as Record<string, unknown>, prev as Record<string, unknown>, {
      readOnly: 'readonly', errorMessage: 'error-message', validationBehavior: 'validation-behavior',
    }, new Set(['rules', 'value', 'defaultValue', 'labels', 'onValueChange']))
  }
  apply(initial)
  const form = document.createElement('form')
  form.append(el)
  host.append(form)
  return { update: next => { apply(next, current); current = next }, flush: () => Promise.resolve(), destroy: () => host.replaceChildren() }
}, { controlled: false })

choiceCardsContract('Web', (host, initial) => {
  let current = initial
  const el = document.createElement('um-choice-cards') as UmChoiceCards
  el.addEventListener('um-value-change', e => current.onValueChange?.((e as CustomEvent<{ value: string[] }>).detail.value))
  const apply = (next: typeof initial, prev: Partial<typeof initial> = {}) => {
    el.options = next.options
    el.defaultValue = next.defaultValue
    if (next.value !== undefined) el.value = next.value
    el.labels = next.labels
    syncAttrs(el, next as unknown as Record<string, unknown>, prev as unknown as Record<string, unknown>, {
      selectionMode: 'selection-mode', readOnly: 'readonly', errorMessage: 'error-message', validationBehavior: 'validation-behavior',
    }, new Set(['options', 'value', 'defaultValue', 'labels', 'onValueChange']))
  }
  apply(initial)
  const form = document.createElement('form')
  form.append(el)
  host.append(form)
  return { update: next => { apply(next, current); current = next }, flush: () => Promise.resolve(), destroy: () => host.replaceChildren() }
}, { controlled: false })

surveyGridContract('Web', (host, initial) => {
  let current = initial
  const el = document.createElement('um-survey-grid') as UmSurveyGrid
  el.addEventListener('um-value-change', e => current.onValueChange?.((e as CustomEvent<{ value: Record<string, string> }>).detail.value))
  const apply = (next: typeof initial, prev: Partial<typeof initial> = {}) => {
    el.questions = next.questions
    el.scale = next.scale
    el.defaultValue = next.defaultValue
    if (next.value !== undefined) el.value = next.value
    el.labels = next.labels
    syncAttrs(el, next as unknown as Record<string, unknown>, prev as unknown as Record<string, unknown>, {
      readOnly: 'readonly', errorMessage: 'error-message', validationBehavior: 'validation-behavior',
    }, new Set(['questions', 'scale', 'value', 'defaultValue', 'labels', 'onValueChange']))
  }
  apply(initial)
  const form = document.createElement('form')
  form.append(el)
  host.append(form)
  return { update: next => { apply(next, current); current = next }, flush: () => Promise.resolve(), destroy: () => host.replaceChildren() }
}, { controlled: false })

ratingContract('Web', (host, initial) => {
  let current = initial
  const el = document.createElement('um-rating') as UmRating
  el.addEventListener('um-value-change', e => current.onValueChange?.((e as CustomEvent<{ value: number | null }>).detail.value))
  const apply = (next: typeof initial, prev: Partial<typeof initial> = {}) => {
    el.labels = next.labels
    syncAttrs(el, next as Record<string, unknown>, prev as Record<string, unknown>, {
      defaultValue: 'default-value', allowClear: 'allow-clear', readOnly: 'readonly', errorMessage: 'error-message', validationBehavior: 'validation-behavior',
    }, new Set(['labels', 'onValueChange']))
  }
  apply(initial)
  const form = document.createElement('form')
  form.append(el)
  host.append(form)
  return { update: next => { apply(next, current); current = next }, flush: () => Promise.resolve(), destroy: () => host.replaceChildren() }
}, { controlled: false })

unitFieldContract('Web', (host, initial) => {
  let current = initial
  const el = document.createElement('um-unit-field') as UmUnitField
  el.addEventListener('um-value-change', e => current.onValueChange?.((e as CustomEvent<{ value: string }>).detail.value))
  el.addEventListener('um-unit-change', e => current.onUnitChange?.((e as CustomEvent<{ unit: string }>).detail.unit))
  const apply = (next: typeof initial, prev: Partial<typeof initial> = {}) => {
    el.units = next.units
    el.labels = next.labels
    syncAttrs(el, next as Record<string, unknown>, prev as Record<string, unknown>, {
      defaultValue: 'default-value', defaultUnit: 'default-unit', unitSymbol: 'unit-symbol', unitLabel: 'unit-label',
      unitName: 'unit-name', allowNegative: 'allow-negative', readOnly: 'readonly', errorMessage: 'error-message', validationBehavior: 'validation-behavior',
    }, new Set(['units', 'labels', 'onValueChange', 'onUnitChange']))
  }
  apply(initial)
  const form = document.createElement('form')
  form.append(el)
  host.append(form)
  return { update: next => { apply(next, current); current = next }, flush: () => Promise.resolve(), destroy: () => host.replaceChildren() }
}, { controlled: false })

ukrainianNameFieldContract('Web', (host, initial) => {
  let current = initial
  const el = document.createElement('um-ukrainian-name-field') as UmUkrainianNameField
  el.addEventListener('um-value-change', e => current.onValueChange?.((e as CustomEvent<{ value: import('@umstack/core').UkrainianNameValue }>).detail.value))
  const apply = (next: typeof initial, prev: Partial<typeof initial> = {}) => {
    el.defaultValue = next.defaultValue
    if (next.value !== undefined) el.value = next.value
    el.labels = next.labels
    syncAttrs(el, next as Record<string, unknown>, prev as Record<string, unknown>, {
      readOnly: 'readonly', errorMessage: 'error-message', validationBehavior: 'validation-behavior',
    }, new Set(['value', 'defaultValue', 'labels', 'onValueChange']))
  }
  apply(initial)
  const form = document.createElement('form')
  form.append(el)
  host.append(form)
  return { update: next => { apply(next, current); current = next }, flush: () => Promise.resolve(), destroy: () => host.replaceChildren() }
}, { controlled: false })

addressFieldContract('Web', (host, initial) => {
  let current = initial
  const el = document.createElement('um-address-field') as UmAddressField
  el.addEventListener('um-value-change', e => current.onValueChange?.((e as CustomEvent<{ value: import('@umstack/core').AddressValue }>).detail.value))
  const apply = (next: typeof initial, prev: Partial<typeof initial> = {}) => {
    el.defaultValue = next.defaultValue
    if (next.value !== undefined) el.value = next.value
    el.labels = next.labels
    syncAttrs(el, next as Record<string, unknown>, prev as Record<string, unknown>, {
      autocompleteSection: 'autocomplete-section', postcodePattern: 'postcode-pattern', readOnly: 'readonly', errorMessage: 'error-message', validationBehavior: 'validation-behavior',
    }, new Set(['value', 'defaultValue', 'labels', 'onValueChange']))
  }
  apply(initial)
  const form = document.createElement('form')
  form.append(el)
  host.append(form)
  return { update: next => { apply(next, current); current = next }, flush: () => Promise.resolve(), destroy: () => host.replaceChildren() }
}, { controlled: false })

consentFieldContract('Web', (host, initial) => {
  let current = initial
  const el = document.createElement('um-consent-field') as UmConsentField
  el.addEventListener('um-consent-change', e => current.onConsentChange?.((e as CustomEvent<import('@umstack/core').ConsentRecord>).detail))
  const apply = (next: typeof initial, prev: Partial<typeof initial> = {}) => {
    el.labels = next.labels
    syncAttrs(el, next as unknown as Record<string, unknown>, prev as unknown as Record<string, unknown>, {
      versionName: 'version-name', hashName: 'hash-name', readOnly: 'readonly', errorMessage: 'error-message', validationBehavior: 'validation-behavior',
    }, new Set(['labels', 'onConsentChange']))
  }
  apply(initial)
  const form = document.createElement('form')
  form.append(el)
  host.append(form)
  return { update: next => { apply(next, current); current = next }, flush: () => Promise.resolve(), destroy: () => host.replaceChildren() }
})

slugFieldContract('Web', (host, initial) => {
  let current = initial
  const el = document.createElement('um-slug-field') as UmSlugField
  el.addEventListener('um-value-change', e => current.onValueChange?.((e as CustomEvent<{ value: string }>).detail.value))
  const apply = (next: typeof initial, prev: Partial<typeof initial> = {}) => {
    el.labels = next.labels
    syncAttrs(el, next as Record<string, unknown>, prev as Record<string, unknown>, {
      defaultValue: 'default-value', maxLength: 'max-length', readOnly: 'readonly', errorMessage: 'error-message', validationBehavior: 'validation-behavior',
    }, new Set(['labels', 'onValueChange']))
  }
  apply(initial)
  const form = document.createElement('form')
  form.append(el)
  host.append(form)
  return { update: next => { apply(next, current); current = next }, flush: () => Promise.resolve(), destroy: () => host.replaceChildren() }
}, { controlled: false })
