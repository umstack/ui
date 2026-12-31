import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import { installPage } from './support/page-dom.mjs'
import './support/source-modules.mjs'

installPage('<!doctype html><html lang="en"><body><main></main></body></html>', 'http://localhost:3000/#which-component')

const { registry } = await import('../src/registry.ts')
const { setLocale } = await import('../src/i18n.ts')
await setLocale('en')
const { DECISION_QUESTIONS, ROOT_QUESTION_ID, evaluateWizard, resolveChoices } = await import('../src/which-component-model.ts')
const { renderWhichComponent } = await import('../src/views/which-component.ts')

const main = document.querySelector('main')
const find = (selector, text) => [...main.querySelectorAll(selector)].find(item => item.textContent.includes(text))

beforeEach(async () => {
  await setLocale('en')
  renderWhichComponent(main)
  find('button', 'Start over')?.click()
})

const leaves = () => {
  const found = []
  const walk = (questionId, path) => {
    assert.ok(path.length < 4, `Too many questions: ${path.join(' > ')}`)
    const question = DECISION_QUESTIONS[questionId]
    assert.ok(question, `Missing question ${questionId}`)
    assert.ok(question.options.length >= 2 && question.options.length <= 9, `${questionId} has ${question.options.length} options`)
    for (const option of question.options) {
      if (typeof option.next === 'string') walk(option.next, [...path, option.id])
      else found.push({ path: [...path, option.id], recommendation: option.next })
    }
  }
  walk(ROOT_QUESTION_ID, [])
  return found
}

test('every path gives one answer and at most three special cases, each with its own reason', () => {
  for (const { path, recommendation: { choices } } of leaves()) {
    const name = path.join(' > ')
    assert.ok(choices.length >= 1 && choices.length <= 4, `${name} offers ${choices.length} components`)
    assert.equal(resolveChoices({ choices }, registry).length, choices.length, `${name} names a component that is not in the catalog`)
    assert.equal(new Set(choices.map(item => item.slug)).size, choices.length, `${name} repeats a component`)
    assert.equal(new Set(choices.map(item => item.when.en)).size, choices.length, `${name} repeats a reason`)
  }
})

/** These entries are not separate answers. */
const notOffered = {
  'umsystem-workflow': 'an example of a whole screen',
  hooks: 'functions, not a component',
  locale: 'a setting for a whole page, not something that people see',
  toggle: 'the same element as ToggleButton',
  counter: 'NumberInput with other settings',
  'chart-zoom': 'functions behind the zoomable charts',
  'chart-export': 'functions behind the exportable charts',
  languages: 'functions, not a component',
  'browser-features': 'functions, not a component',
  density: 'a setting of the whole page',
  'motion-tokens': 'values for styles',
  'native-tokens': 'files for mobile applications',
  'chart-colorblind': 'a palette of the charts',
  'email-styles': 'styles for letters',
  icons: 'a separate package of pictures',
  'testing-helpers': 'functions for tests, not a component',
  'list-benchmark': 'a page that measures the lists',
}
/** Whole screens and guides to frameworks. */
const notComponents = ['Screens', 'Frameworks']

test('every component of the catalog can be reached, so a new one cannot be forgotten', () => {
  const offered = new Set(leaves().flatMap(({ recommendation }) => recommendation.choices.map(item => item.slug)))
  assert.deepEqual(registry
    .filter(entry => !offered.has(entry.slug) && !notComponents.includes(entry.category) && !entry.slug.endsWith('-showcase') && entry.slug !== 'data-workbench')
    .map(entry => entry.slug).sort(), Object.keys(notOffered).sort())
})

test('all texts exist in both languages', () => {
  const texts = []
  const collect = (value) => {
    if (!value || typeof value !== 'object') return
    if (typeof value.en === 'string') texts.push(value)
    else Object.values(value).forEach(collect)
  }
  collect(DECISION_QUESTIONS)
  assert.ok(texts.length > 200)
  assert.deepEqual(texts.filter(({ en, uk }) => !en.trim() || /\p{Script=Cyrillic}/u.test(en) || (!/\p{Script=Cyrillic}/u.test(uk) && uk !== en)), [])
})

test('common needs lead to the expected component', () => {
  const needs = {
    'confirm that a course should be deleted': ['overlay', 'confirm', 'alert-dialog'],
    'choose one of 200 students': ['choose', 'long', 'autocomplete'],
    'choose a country': ['choose', 'ready-list', 'country-picker'],
    'find unpaid invoices of one group': ['action', 'find', 'search-input'],
    'enter a phone number': ['enter', 'phone', 'phone-field'],
    'enter an IBAN': ['enter', 'code', 'masked-input'],
    'enter a deadline': ['enter', 'date', 'day', 'date-picker'],
    'upload a PDF': ['enter', 'file', 'document', 'file-upload'],
    'choose a department inside a faculty': ['choose', 'levels', 'tree-select'],
    'invite people by email': ['enter', 'many', 'tag-input'],
    'rate a lecture': ['choose', 'opinion', 'rating'],
    'agree to the rules in a form': ['choose', 'yes-no', 'checkbox'],
    'choose the format of a course': ['choose', 'one', 'radio'],
    'set the volume': ['choose', 'scale', 'slider'],
    'see grades of all students': ['data', 'compare', 'table'],
    'see how the number of students changes': ['data', 'charts', 'trend', 'line-chart'],
    'learn that a draft was saved': ['feedback', 'done', 'toast'],
    'see why the list is empty': ['feedback', 'empty', 'empty-state'],
    'go through an application step by step': ['navigation', 'steps', 'stepper'],
    'read frequently asked questions': ['navigation', 'questions', 'accordion'],
    'see actions of a table row': ['action', 'more-actions', 'dropdown'],
    'understand an icon': ['overlay', 'hint', 'tooltip'],
    'copy an invite link': ['action', 'copy', 'copy-button'],
  }
  const followUp = { date: 'dates', file: 'files' }
  for (const [need, path] of Object.entries(needs)) {
    const expected = path.at(-1)
    const answers = path.slice(0, -1).map((optionId, step) => {
      const previous = path[step - 1]
      return { questionId: step === 0 ? ROOT_QUESTION_ID : followUp[previous] ?? previous, optionId }
    })
    const { recommendation } = evaluateWizard(answers)
    assert.equal(recommendation?.choices[0].slug, expected, need)
  }
})

test('an answer that does not exist or belongs to another question is ignored', () => {
  assert.deepEqual(evaluateWizard([{ questionId: ROOT_QUESTION_ID, optionId: 'nothing' }]),
    { history: [], currentQuestionId: ROOT_QUESTION_ID, recommendation: null })
  const first = { questionId: ROOT_QUESTION_ID, optionId: 'enter' }
  assert.deepEqual(evaluateWizard([first, { questionId: 'choose', optionId: 'one' }]),
    { history: [first], currentQuestionId: 'enter', recommendation: null })
})

test('the page asks, answers, moves the focus and goes back', () => {
  assert.equal(document.activeElement.localName, 'body', 'opening the page does not move the focus')
  assert.equal(main.querySelector('h1').textContent, 'Which component do I need?')

  find('.chooser__option', 'on top of the page').click()
  assert.equal(document.activeElement, main.querySelector('h2'))
  assert.equal(document.activeElement.textContent, 'What appears on top of the page?')

  find('.chooser__option', 'A short task').click()
  assert.equal(document.activeElement.textContent, 'Use Modal')
  assert.deepEqual([...main.querySelectorAll('.chooser__card')].map(card => card.getAttribute('href')), ['#modal', '#drawer'])
  assert.match(find('.chooser__card', 'Drawer').textContent, /There is more content/)

  find('button', 'Previous question').click()
  assert.equal(document.activeElement.textContent, 'What appears on top of the page?')
  main.querySelector('[aria-label^="Change the answer to question 1"]').click()
  assert.equal(document.activeElement.textContent, 'What should people be able to do?')
  assert.equal(main.querySelector('[aria-label="Your answers"]').hidden, true)
})

test('the answer stays after a visit to a component and after a change of language', async () => {
  find('.chooser__option', 'Enter information').click()
  find('.chooser__option', 'A phone number').click()
  main.replaceChildren()
  await setLocale('uk')
  renderWhichComponent(main)
  assert.equal(main.querySelector('h1').textContent, 'Який компонент мені потрібен?')
  assert.equal(main.querySelector('h2').textContent, 'Вам підійде PhoneField')
  find('button', 'Почати спочатку').click()
  assert.equal(main.querySelector('h2').textContent, 'Що має зробити людина?')
})
