import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { installPage } from './support/page-dom.mjs'
import './support/source-modules.mjs'

// The real page with the built @umstack/web elements. jsdom does no layout and applies no stylesheet.
installPage('<!doctype html><html lang="en"><body><main></main></body></html>', 'http://localhost:3000/#theme-builder')

const { renderThemeBuilder } = await import('../src/views/theme-builder.ts')
const { setLocale } = await import('../src/i18n.ts')
await setLocale('en')
const main = document.querySelector('main')
let dispose

function open(theme) {
  dispose = renderThemeBuilder(main, theme)
}

const control = label => main.querySelector(`input[aria-label="${label}"]`)
const pane = scheme => main.querySelector(`.theme-preview[data-theme="${scheme}"]`)
const css = () => main.querySelector('pre code').textContent
const button = text => [...main.querySelectorAll('button')].find(item => item.textContent === text || item.getAttribute('aria-label') === text)

function type(input, value, ...events) {
  input.value = value
  for (const name of events) input.dispatchEvent(new window.Event(name, { bubbles: true }))
}

afterEach(async () => {
  dispose?.()
  dispose = undefined
  main.replaceChildren()
  await setLocale('en')
  window.localStorage.clear()
  window.history.replaceState(null, '', '#theme-builder')
})

test('editing a colour updates the matching preview, contrast, CSS, address and storage', () => {
  open()
  assert.match(css(), /No changes yet/)
  type(control('Colour, Primary, Light: colour picker'), '#ffee00', 'input')

  assert.equal(pane('light').style.getPropertyValue('--um-primary'), '#ffee00')
  assert.notEqual(pane('light').style.getPropertyValue('--um-primary-700'), '')
  assert.equal(pane('dark').style.getPropertyValue('--um-primary'), '')
  assert.equal(control('Colour, Primary, Light').value, '#ffee00')
  assert.equal(control('Text, Primary, Light').value, '#ffffff')
  assert.match(css(), /--um-primary: #ffee00;/)
  const card = control('Colour, Primary, Light').closest('.theme-builder__pair')
  assert.match(card.querySelector('.theme-builder__ratio').textContent, /below AA/)

  dispose()
  assert.equal(window.location.hash, '#theme-builder/light.primary=ffee00')
  main.replaceChildren()
  open()
  assert.equal(pane('light').style.getPropertyValue('--um-primary'), '#ffee00')
})

test('each value resets on its own and keeps focus', () => {
  open('light.primary=0f766e&dark.primary=22c55e&radius-small=2&shades=off')
  const reset = button('Reset Colour, Primary, Light')
  assert.equal(reset.disabled, false)
  reset.click()
  assert.equal(control('Colour, Primary, Light').value, '#006fee')
  assert.equal(document.activeElement, control('Colour, Primary, Light'))
  assert.equal(reset.disabled, true)
  assert.equal(pane('light').style.getPropertyValue('--um-primary'), '')
  assert.equal(pane('dark').style.getPropertyValue('--um-primary'), '#22c55e')

  assert.equal(control('Small (px), Corner radius').value, '2')
  button('Reset Corner radius, Small').click()
  assert.equal(control('Small (px), Corner radius').value, '8')
  assert.equal(pane('dark').style.getPropertyValue('--um-radius-small'), '')
})

test('an unfinished or invalid entry explains itself and leaves the theme alone', () => {
  open()
  const input = control('Colour, Primary, Dark')
  input.focus()
  type(input, '#12', 'input')
  assert.equal(input.getAttribute('aria-invalid'), null)
  type(input, '#12', 'change')
  assert.equal(input.getAttribute('aria-invalid'), 'true')
  assert.match(css(), /No changes yet/)
  type(input, 'abc', 'input', 'change')
  assert.equal(input.getAttribute('aria-invalid'), null)
  assert.equal(input.value, '#aabbcc')
})

test('sizes and font apply to both previews', () => {
  open()
  type(control('Medium (px), Corner radius'), '20', 'input')
  type([...main.querySelectorAll('label')].find(label => label.textContent === 'Font family').control, 'Inter, sans-serif', 'input')
  for (const scheme of ['light', 'dark']) {
    assert.equal(pane(scheme).style.getPropertyValue('--um-radius-medium'), '20px')
    assert.equal(pane(scheme).style.getPropertyValue('--um-font-sans'), '"Inter", sans-serif')
  }
})

test('copied light values do not reach a dark page', () => {
  open('light.primary=0f766e')
  const selector = css().slice(0, css().indexOf('{'))
  const [root, nested] = [document.documentElement, main]
  const applies = element => element.matches(selector)
  assert.equal(applies(root), true)
  root.dataset.theme = 'dark'
  nested.dataset.theme = 'light'
  assert.deepEqual([applies(root), applies(nested)], [false, true])
  delete root.dataset.theme
  root.className = 'dark'
  delete nested.dataset.theme
  assert.deepEqual([applies(root), applies(nested)], [false, false])
  root.className = ''
})

test('reset everything can be undone', () => {
  open('light.primary=0f766e')
  const theme = css()
  button('Reset everything').click()
  assert.match(css(), /No changes yet/)
  button('Bring back my theme').click()
  assert.equal(css(), theme)
  assert.ok(button('Reset everything'))
})

test('a link wins over the saved theme, and its invalid values are reported', () => {
  window.localStorage.setItem('umstack.playground.theme-builder', 'light.primary=22c55e')
  open('light.primary=0f766e&light.danger=%22%3E%3Cimg%20src%3Dx%3E')
  assert.equal(control('Colour, Primary, Light').value, '#0f766e')
  assert.match(main.querySelector('.theme-builder__status').textContent, /left out: 1/)
  assert.equal(main.querySelector('img'), null)
  dispose()
  // Looking at a shared theme does not replace your own.
  assert.equal(window.localStorage.getItem('umstack.playground.theme-builder'), 'light.primary=22c55e')
})

test('the page is available in Ukrainian and names every control', async () => {
  await setLocale('uk')
  open()
  assert.equal(main.querySelector('h1').textContent, 'Конструктор теми')
  assert.ok(control('Колір, Основний, Світла'))
  for (const input of main.querySelectorAll('.theme-builder__controls input')) {
    assert.ok(input.getAttribute('aria-label') || input.labels.length, input.outerHTML)
  }
})

test('generates a WCAG-AA theme from one brand colour and updates both previews (675)', () => {
  open()
  const hex = control('Brand colour hex')
  type(hex, '#0f766e', 'input')
  button('Generate theme').click()
  assert.notEqual(pane('light').style.getPropertyValue('--um-primary'), '')
  assert.notEqual(pane('dark').style.getPropertyValue('--um-primary'), '')
  assert.match(main.textContent, /contrast pairs pass AA/)
})

test('a ready theme replaces the whole draft, says how to load it, and can be undone', () => {
  open()
  type(control('Colour, Primary, Light: colour picker'), '#ffee00', 'input')
  button('Graphite').click()
  for (const scheme of ['light', 'dark']) assert.equal(pane(scheme).style.getPropertyValue('--um-radius-medium'), '4px')
  assert.notEqual(control('Colour, Primary, Light').value, '#ffee00')
  assert.match(main.textContent, /Graphite is chosen\. Its lowest contrast is \d+\.\d\d:1\./)
  assert.match(main.textContent, /import '@umstack\/core\/css\/themes\/graphite'/)
  assert.match(css(), /--um-radius-medium: 4px;/)

  button('Bring back my theme').click()
  assert.equal(control('Colour, Primary, Light').value, '#ffee00')
  assert.equal(pane('light').style.getPropertyValue('--um-radius-medium'), '')
})

test('persists user text size choice and applies data-text-size to both previews (678)', () => {
  open()
  const select = main.querySelector('select[aria-label="Text size scale"]')
  select.value = 'xl'
  select.dispatchEvent(new window.Event('change', { bubbles: true }))
  assert.equal(pane('light').getAttribute('data-text-size'), 'xl')
  assert.equal(pane('dark').getAttribute('data-text-size'), 'xl')
  assert.equal(window.localStorage.getItem('umstack.playground.text-size'), 'xl')
})

test('validates runtime customer JSON and previews/applies Figma token diffs (677, 683)', () => {
  open()
  const tenantArea = main.querySelector('textarea[aria-label="Customer theme JSON"]')
  tenantArea.value = JSON.stringify({
    id: 'demo-bank',
    light: { primary: '#1e40af', badToken: 'red;}body{}' },
    shared: { 'radius-medium': '6px' },
  })
  button('Validate and apply').click()
  assert.equal(pane('light').style.getPropertyValue('--um-primary'), '#1e40af')
  assert.equal(pane('light').style.getPropertyValue('--um-radius-medium'), '6px')
  assert.match(main.textContent, /Rejected 1 invalid theme entries/)

  button('Preview diff').click()
  assert.match(main.textContent, /--um-radius-medium: 12px → 16px/)
  button('Apply Figma changes').click()
  assert.equal(pane('light').style.getPropertyValue('--um-radius-medium'), '16px')
})

test('a customer theme lies over the draft, replaces the previous customer and can be removed', () => {
  open()
  const apply = theme => {
    main.querySelector('textarea[aria-label="Customer theme JSON"]').value = JSON.stringify(theme)
    button('Validate and apply').click()
  }
  const token = (scheme, name) => pane(scheme).style.getPropertyValue(`--um-${name}`)
  type(control('Colour, Primary, Light'), '#123456', 'input')
  const css = main.querySelector('pre code').textContent

  apply({ id: 'first', light: { primary: '#aa0000', secondary: '#00aa00' }, density: 'compact', textSize: 'lg' })
  assert.equal(token('light', 'secondary'), '#00aa00')
  assert.equal(pane('light').getAttribute('data-density'), 'compact')
  assert.equal(pane('dark').getAttribute('data-text-size'), 'lg')
  assert.equal(window.localStorage.getItem('umstack.playground.text-size'), null)

  apply({ id: 'second', light: { primary: '#0000bb' } })
  assert.equal(token('light', 'primary'), '#0000bb')
  assert.equal(token('light', 'secondary'), '')
  assert.equal(pane('light').hasAttribute('data-density'), false)

  button('Remove customer theme').click()
  assert.equal(token('light', 'primary'), '#123456')
  assert.equal(pane('light').hasAttribute('data-tenant'), false)
  assert.equal(main.querySelector('pre code').textContent, css)
})

test('editing your own theme ends the customer preview, so the edit is visible', () => {
  open()
  button('Acme FinTech').click()
  assert.ok(pane('light').hasAttribute('data-tenant'))
  type(control('Colour, Primary, Light'), '#123456', 'input')
  assert.equal(pane('light').hasAttribute('data-tenant'), false)
  assert.equal(pane('light').style.getPropertyValue('--um-primary'), '#123456')
  assert.match(main.textContent, /The customer theme is removed/)
})

test('changed Figma text is checked again before it is applied', () => {
  open()
  button('Preview diff').click()
  const area = main.querySelector('textarea[aria-label="Figma light.tokens.json"]')
  const tokens = JSON.parse(area.value)
  tokens.dimension['radius-medium'].$value.value = 20
  // The page has no control for speeds, so it must not say it applied this one.
  tokens.duration = { 'motion-fast': { $type: 'duration', $value: { value: 0.2, unit: 's' } } }
  type(area, JSON.stringify(tokens), 'input')
  button('Apply Figma changes').click()
  assert.equal(pane('light').style.getPropertyValue('--um-radius-medium'), '20px')
  assert.match(main.textContent, /Applied 2 token changes from Figma. Not editable on this page: 1/)
})
