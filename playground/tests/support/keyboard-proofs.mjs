import assert from 'node:assert/strict'
import { setPhoneWidth, settle } from './live-previews.mjs'

/** Splits a key label of the tables into the event a browser sends: `Shift + ArrowDown`, `Ctrl/Cmd + A`, `Space`. */
function keyEvent(label, typed) {
  const parts = label.split(' + ')
  const name = typed ?? parts.at(-1)
  return {
    key: name === 'Space' ? ' ' : name.length === 1 ? name.toLowerCase() : name,
    ctrlKey: parts.some(part => part === 'Ctrl' || part === 'Ctrl/Cmd'),
    shiftKey: parts.includes('Shift'),
    altKey: parts.includes('Alt'),
    bubbles: true, cancelable: true, composed: true,
  }
}

export function press(target, label, typed) {
  const event = new KeyboardEvent('keydown', keyEvent(label, typed))
  target.focus()
  target.dispatchEvent(event)
  return event
}

/** Records a key only after it changed what a person sees, from another value to the expected one. */
class Keys {
  proven = new Set()

  constructor(root) { this.root = root }

  one(selector, within = this.root) {
    const found = within.querySelector(selector)
    assert.ok(found, `The preview has no ${selector}`)
    return found
  }

  all(selector, within = this.root) { return [...within.querySelectorAll(selector)] }

  async check(id, act, see, expected) {
    assert.notEqual(see(), expected, `${id}: the result was already there before the key`)
    await act(id.split(':').at(-1))
    await settle()
    assert.equal(see(), expected, `${id}: wrong result`)
    this.proven.add(id)
  }

  /** Presses the key on `target` and compares what `see` reads with `expected`. */
  sets(id, target, see, expected, typed) {
    return this.check(id, label => press(target, label, typed), see, expected)
  }

  /** The key moves focus from one element to another. */
  moves(id, from, to, typed) {
    from.focus()
    return this.sets(id, from, () => {
      const active = document.activeElement
      return active === to ? 'the expected element' : 'another element'
    }, 'the expected element', typed)
  }

  /** Types into a text field the way a browser does: the value changes and `input` follows. */
  types(id, input, text, see, expected) {
    return this.check(id, () => {
      input.focus()
      input.value = text
      input.dispatchEvent(new window.InputEvent('input', { bubbles: true, data: text, inputType: 'insertText' }))
    }, see, expected)
  }
}

const isOpen = popup => popup.matches(':popover-open')
const focusedDay = () => document.activeElement.getAttribute('aria-label')
const enabled = items => items.filter(item => item.getAttribute('aria-disabled') !== 'true')
const selected = items => items.map(item => Number(item.getAttribute('aria-selected') === 'true' || item.getAttribute('aria-checked') === 'true')).join('')

async function steps(keys) {
  const input = keys.one('input.number-input')
  const value = () => Number(input.value.replaceAll(',', ''))
  const start = value()
  await keys.sets('ArrowUp', input, () => value() > start, true)
  const raised = value()
  await keys.sets('ArrowDown', input, () => value() < raised, true)
}

async function tabKeys(keys, on = '') {
  const [first, second] = keys.all('.tab')
  const last = keys.all('.tab', first.closest('.tabs-list')).at(-1)
  const open = () => keys.one('.tab[aria-selected="true"]').textContent
  await keys.sets(`${on}ArrowRight`, first, () => document.activeElement === second && open(), second.textContent)
  await keys.sets(`${on}ArrowLeft`, second, () => document.activeElement === first && open(), first.textContent)
  await keys.sets(`${on}End`, first, () => document.activeElement === last && open(), last.textContent)
  await keys.sets(`${on}Home`, last, () => document.activeElement === first && open(), first.textContent)
}

async function dialogKeys(keys, opener = keys.one('.showcase__trigger')) {
  opener.focus()
  opener.click()
  await settle()
  const dialog = keys.one('dialog[open]')
  const stops = keys.all(':is(button:not(:disabled), input, a[href]):not([tabindex="-1"])', dialog)
  assert.ok(stops.length > 1, 'The dialog has at least two controls')
  await keys.moves('Tab', stops.at(-1), stops[0])
  await keys.moves('Shift + Tab', stops[0], stops.at(-1))
  await keys.check('Escape', () => escapeDialog(dialog, stops[0]), () => !dialog.open && document.activeElement === opener, true)
}

/** The browser turns Escape on an open dialog into its `cancel` event. */
function escapeDialog(dialog, from) {
  if (press(from, 'Escape').defaultPrevented) return
  if (dialog.dispatchEvent(new window.Event('cancel', { cancelable: true }))) dialog.close()
}

async function dateSegments(keys, root = keys.root, on = '') {
  const [month, day] = keys.all('.date-input-segment', root)
  await keys.moves(`${on}ArrowRight`, month, day)
  await keys.moves(`${on}ArrowLeft`, day, month)
  await keys.types(`${on}0–9`, month, '5', () => Number(month.value), 5)
  await keys.sets(`${on}ArrowUp`, month, () => Number(month.value), 6)
  await keys.sets(`${on}ArrowDown`, month, () => Number(month.value), 5)
  await keys.sets(`${on}End`, month, () => Number(month.value), 12)
  await keys.sets(`${on}Home`, month, () => Number(month.value), 1)
  await keys.sets(`${on}Backspace`, month, () => /\d/.test(month.value), false)
  await keys.types(`${on}0–9`, month, '5', () => Number(month.value), 5)
  await keys.sets(`${on}Delete`, month, () => /\d/.test(month.value), false)
}

/** `at` reads the ISO day that has focus. */
async function calendarKeys(keys, grid, on, names) {
  const at = () => new Date(`${document.activeElement.getAttribute('aria-label')} UTC`)
  const days = async (id, expected) => {
    const from = at()
    const next = expected(new Date(from))
    await keys.check(id, label => press(document.activeElement, label), () => at().toISOString().slice(0, 10), next.toISOString().slice(0, 10))
  }
  const plus = count => date => { date.setUTCDate(date.getUTCDate() + count); return date }
  const months = count => date => { date.setUTCMonth(date.getUTCMonth() + count); return date }
  const run = {
    ArrowRight: plus(1), ArrowLeft: plus(-1), ArrowDown: plus(7), ArrowUp: plus(-7),
    Home: date => plus(-date.getUTCDay())(date), End: date => plus(6 - date.getUTCDay())(date),
    PageDown: months(1), PageUp: months(-1), 'Shift + PageDown': months(12), 'Shift + PageUp': months(-12),
  }
  grid.focus()
  for (const name of names) await days(on + name, run[name])
}

async function treeKeys(keys, root, on = '') {
  const items = () => keys.all('.tree-view-item', root)
  // The innermost open branch: its first child is closed or a leaf.
  const branch = items().filter(item => item.getAttribute('aria-expanded') === 'true').at(-1)
  await keys.sets(`${on}ArrowLeft`, branch, () => branch.getAttribute('aria-expanded'), 'false')
  await keys.sets(`${on}ArrowRight`, branch, () => branch.getAttribute('aria-expanded'), 'true')
  const child = items()[items().indexOf(branch) + 1]
  await keys.moves(`${on}ArrowRight`, branch, child)
  await keys.moves(`${on}ArrowLeft`, child, branch)
  await keys.moves(`${on}End`, items()[0], items().at(-1))
  await keys.moves(`${on}Home`, items().at(-1), items()[0])
  await keys.moves(`${on}ArrowDown`, items()[0], items()[1])
  await keys.moves(`${on}ArrowUp`, items()[1], items()[0])
}

async function listKeys(keys, items) {
  await keys.moves('ArrowDown', items[0], items[1])
  await keys.moves('ArrowUp', items[1], items[0])
  await keys.moves('End', items[0], items.at(-1))
  await keys.moves('Home', items.at(-1), items[0])
}

/** `items` are the enabled options of a list where several can be selected, at least three of them. */
async function rangeKeys(keys, items) {
  const see = () => selected(items)
  const clear = () => { for (const item of items) if (selected([item]) === '1') item.click() }
  const only = (...chosen) => items.map((_, index) => Number(chosen.includes(index))).join('')
  const every = only(...items.keys())
  const last = items.length - 1
  for (const [key, from, expected] of [
    ['ArrowDown', 1, only(1, 2)], ['ArrowUp', 1, only(0, 1)], ['End', 0, every], ['Home', last, every],
  ]) {
    clear()
    items[from].click()
    await keys.sets(`Shift + ${key}`, items[from], see, expected)
  }
  clear()
  await keys.sets('Ctrl/Cmd + A', items[0], see, every)
  await keys.sets('Ctrl/Cmd + A', items[0], see, only())
}

async function suggestionKeys(keys) {
  const input = keys.one('.autocomplete-input')
  const popup = keys.one('.autocomplete-listbox')
  const options = enabled(keys.all('.autocomplete-item', popup))
  const active = () => options.findIndex(option => option.id === input.getAttribute('aria-activedescendant'))
  await keys.sets('ArrowDown', input, () => isOpen(popup), true)
  await keys.sets('End', input, active, options.length - 1)
  await keys.sets('Home', input, active, 0)
  await keys.sets('ArrowDown', input, active, 1)
  await keys.sets('ArrowUp', input, active, 0)
  await keys.sets('Escape', input, () => isOpen(popup), false)
  await keys.sets('ArrowUp', input, () => isOpen(popup), true)
  return { input, popup, options }
}

async function hidesValue(keys, cursor) {
  cursor.focus()
  await settle()
  await keys.sets('Escape', cursor, () => Boolean(cursor.closest('.chart').querySelector('.chart-highlight, .chart-tooltip')), false)
}

/** `path` lists keys from the first value on, each with the value it must reach. */
async function gridChartKeys(keys, path) {
  const cursor = keys.one('.chart-cursor')
  press(cursor, 'Ctrl + Home')
  for (const [id, expected] of path) await keys.sets(id, cursor, () => cursor.getAttribute('aria-valuetext').split(':').slice(0, -1).join(':'), expected)
  await hidesValue(keys, cursor)
}

/** `cursor` belongs to a chart with zoom on. A chart that only zooms from side to side ignores the up and down keys. */
async function zoomKeys(keys, cursor, both = false) {
  const chart = cursor.closest('.chart')
  const zoom = () => chart.querySelector('.chart-badge')?.textContent ?? '100%'
  // The shown value follows the part in view, so the marks of that value are left out.
  const shown = ':not(.chart-highlight, [data-kind="outline"], [data-kind="marker"])'
  const picture = () => keys.all(`.chart-image :is(path, text)${shown}`, chart).map(mark => mark.outerHTML).join()
  await keys.sets('+', cursor, zoom, '150%')
  await keys.sets('-', cursor, zoom, '100%')
  await keys.sets('=', cursor, zoom, '150%')
  for (const [there, back] of [['ArrowRight', 'ArrowLeft'], ...(both ? [['ArrowDown', 'ArrowUp']] : [])]) {
    // From the edge, one step there and one step back end at the same picture.
    for (let step = 0; step < 8; step++) press(cursor, `Shift + ${back}`)
    await settle()
    const edge = picture()
    await keys.sets(`Shift + ${there}`, cursor, () => picture() === edge, false)
    await keys.sets(`Shift + ${back}`, cursor, () => picture() === edge, true)
  }
  await keys.sets('0', cursor, zoom, '100%')
}

async function playerKeys(keys, kind) {
  const root = keys.one(`.${kind}-player`)
  const timeline = keys.one(`.${kind}-player-seek`, root)
  const media = keys.one(kind, root)
  const at = () => Number(timeline.value)
  await keys.sets('ArrowRight', timeline, at, 5)
  await keys.sets('ArrowLeft', timeline, at, 0)
  await keys.sets('timeline:ArrowUp', timeline, at, 5)
  await keys.sets('timeline:ArrowDown', timeline, at, 0)
  await keys.sets('timeline:K', timeline, () => media.paused, false)
  await keys.sets('timeline:Space', timeline, () => media.paused, true)
  await keys.sets('M', timeline, () => media.muted, true)
  return { root, timeline, at }
}

const seriesChartKeys = keys => hidesValue(keys, keys.one('.chart-cursor'))

/** The arrow, Home and End keys of a row of buttons, from its first button. `wraps` also checks the step past the end. */
async function rowKeys(keys, on, items, wraps = false) {
  await keys.moves(`${on}ArrowRight`, items[0], items[1])
  await keys.moves(`${on}ArrowLeft`, items[1], items[0])
  await keys.moves(`${on}End`, items[0], items.at(-1))
  await keys.moves(`${on}Home`, items.at(-1), items[0])
  if (wraps) await keys.moves(`${on}ArrowLeft`, items[0], items.at(-1))
}

/** The keys of an open menu. */
async function menuKeys(keys, { button, menu }) {
  const items = () => enabled(keys.all('[role="menuitem"]', menu))
  const shown = () => isOpen(menu) && items().length > 0
  const show = async () => {
    button.focus()
    button.click()
    await settle()
    assert.ok(shown(), 'The menu is open')
  }
  await show()
  const last = items().length - 1
  await keys.moves('menu:ArrowDown', items()[0], items()[1])
  await keys.moves('menu:ArrowUp', items()[1], items()[0])
  await keys.moves('menu:ArrowUp', items()[0], items()[last])
  await keys.moves('menu:Home', items()[last], items()[0])
  await keys.moves('menu:End', items()[0], items()[last])
  const letter = item => item.textContent.trim()[0].toLowerCase()
  // When every item starts alike, the letter goes to the next one.
  const other = items().find(item => letter(item) !== letter(items()[0])) ?? items()[1]
  await keys.moves('menu:A–Z', items()[0], other, letter(other))
  await keys.sets('menu:Escape', items()[0], () => !shown() && document.activeElement === button, true)
  await show()
  await keys.sets('menu:Tab', items()[0], shown, false)
}

/** Keeps Tab inside a dialog, in both directions. */
async function trapsTab(keys, dialog, on = '') {
  const stops = keys.all(':is(button:not(:disabled), input:not(:disabled), a[href], [tabindex="0"]):not([tabindex="-1"])', dialog)
    .filter(item => item.getClientRects().length)
  await keys.moves(`${on}Tab`, stops.at(-1), stops[0])
  await keys.moves(`${on}Shift + Tab`, stops[0], stops.at(-1))
  return stops
}

/** jsdom loads no pictures. */
async function loadsPicture(picture) {
  Object.defineProperties(picture, { naturalWidth: { value: 800 }, naturalHeight: { value: 500 }, complete: { value: true } })
  picture.dispatchEvent(new window.Event('load'))
  await settle()
}

async function catalogPickerKeys(keys) {
  const button = keys.one('.catalog-picker-trigger')
  const popup = keys.one('.catalog-picker-popup')
  const search = keys.one('.catalog-picker-search', popup)
  const options = () => keys.all('[role="option"]', popup)
  const active = () => options().findIndex(option => option.id === search.getAttribute('aria-activedescendant'))
  await keys.sets('button:ArrowDown', button, () => isOpen(popup), true)
  await keys.sets('search:Escape', search, () => !isOpen(popup) && document.activeElement === button, true)
  await keys.sets('button:ArrowUp', button, () => isOpen(popup), true)
  press(search, 'ArrowDown')
  await settle()
  await keys.sets('search:Home', search, active, 0)
  await keys.sets('search:ArrowDown', search, active, 1)
  await keys.sets('search:ArrowUp', search, active, 0)
  const last = Number(options()[0].getAttribute('aria-setsize') ?? options().length) - 1
  await keys.sets('search:PageDown', search, active, Math.min(10, last))
  await keys.sets('search:PageUp', search, active, 0)
  const highlighted = () => options()[active()]
  await keys.sets('search:End', search, () => Number(highlighted().getAttribute('aria-posinset') ?? active() + 1) - 1, last)
  const name = highlighted().querySelector('.catalog-picker-option-label').textContent
  await keys.sets('search:Enter', search, () => !isOpen(popup) && button.textContent.includes(name), true)
  button.click()
  await settle()
  await keys.sets('search:Tab', search, () => isOpen(popup), false)
}

/** Charts whose arrows do not simply count up. `path` starts at the first value and names the number of the next one. */
async function plotKeys(keys, path) {
  const cursor = keys.one('.chart-cursor')
  press(cursor, 'Home')
  await settle()
  for (const [id, expected] of path) await keys.sets(id, cursor, () => Number(cursor.value), expected)
  await hidesValue(keys, cursor)
}

const scatterPath = [
  ['ArrowRight', 1], ['ArrowRight', 2], ['ArrowDown', 1], ['ArrowUp', 2], ['ArrowLeft', 1], ['End', 7], ['Home', 0],
]
const funnelPath = [
  ['ArrowDown', 1], ['ArrowRight', 2], ['ArrowUp', 1], ['ArrowLeft', 0], ['End', 3], ['Home', 0],
]

/**
 * Planners share one controller. `walk` moves between the items, `drops` picks up `item`, presses one key and puts
 * it down: the demo then writes the new place in its message. Both name the expected result.
 */
async function scheduleKeys(keys, { root, item, walk, drops, resizes = [] }) {
  const stop = id => keys.one(`[data-schedule-stop="${id}"]`, root)
  const part = (id, name) => (stop(id).dataset.schedulePart === name ? stop(id) : keys.one(`[data-schedule-part="${name}"]`, stop(id)))
  // Day headings are stops without parts.
  const open = id => (stop(id).matches('button') ? stop(id) : part(id, 'open'))
  for (const [id, from, to] of walk) await keys.moves(id, open(from), open(to))

  const current = () => keys.one(`[data-schedule-stop^="${item.split('@')[0]}"]`, root)
  const handle = () => keys.one('[data-schedule-part="handle"]', current())
  const lifted = () => handle().getAttribute('aria-pressed') === 'true'
  const message = () => keys.all('[role="status"], [aria-live], output').map(line => line.textContent.match(/→ (.+)$/)?.[1]).find(Boolean)
  const place = () => current().textContent
  await keys.sets('handle:Enter', handle(), lifted, true)
  await keys.sets('lifted:Escape', handle(), lifted, false)
  await keys.sets('handle:Space', handle(), lifted, true)
  press(handle(), 'Escape')
  await settle()
  const drop = async (label, key) => {
    press(handle(), 'Space')
    press(handle(), label)
    await settle()
    press(handle(), key)
  }
  for (const [id, expected] of drops) await keys.check(id, label => drop(label, 'Enter'), message, expected)
  for (const [id, expected] of resizes) await keys.check(id, label => drop(label, 'Enter'), () => place().includes(expected), true)
  keys.proven.add('lifted:Enter')
  const [first, expected] = drops[0]
  await keys.check('lifted:Space', () => drop(first.split(':')[1], 'Space'), message, expected)
  assert.equal(lifted(), false, 'The item is put down')
  const before = place()
  await drop(first.split(':')[1], 'Escape')
  await settle()
  assert.equal(place(), before, 'Escape leaves the item where it was')

  const button = part(item, 'menu')
  button.click()
  await settle()
  const menu = keys.all('[role="menu"]', root).find(isOpen)
  menu.hidePopover()
  await settle()
  await menuKeys(keys, { button: keys.one('[data-schedule-part="menu"]', current()), menu })
}

/** One entry for every component that handles keys itself. Components without an entry prove nothing. */
export const keyboardProofs = {
  'umsystem-workflow': async (keys) => { await tabKeys(keys); await steps(keys) },
  'number-input': steps,
  'money-field': steps,
  counter: steps,

  async 'input-otp'(keys) {
    const cells = keys.all('.input-otp-cell')
    await keys.types('0–9', cells[0], '7', () => cells[0].value === '7' && document.activeElement === cells[1], true)
    await keys.moves('ArrowLeft', cells[1], cells[0])
    await keys.moves('ArrowRight', cells[0], cells[1])
    await keys.sets('Backspace', cells[1], () => cells[0].value === '' && document.activeElement === cells[0], true)
  },

  async autocomplete(keys) {
    const { input, popup, options } = await suggestionKeys(keys)
    press(input, 'Home')
    await keys.sets('Enter', input, () => !isOpen(popup) && input.value, options[0].getAttribute('aria-label'))
  },

  async 'multi-autocomplete'(keys) {
    const { input, options } = await suggestionKeys(keys)
    const tags = () => keys.all('.autocomplete-tags button', input.closest('um-multi-autocomplete'))
    const count = () => tags().length
    const pick = async () => {
      press(input, 'End')
      await settle()
    }
    assert.equal(count(), 1, 'The example starts with one tag')
    await pick()
    await keys.sets('Enter', input, count, 2)
    const [first, second] = tags()
    await keys.moves('ArrowLeft', input, second)
    await keys.moves('tag:ArrowLeft', second, first)
    await keys.moves('tag:ArrowRight', first, second)
    await keys.moves('tag:ArrowRight', second, input)
    await keys.sets('tag:Backspace', second, count, 1)
    assert.ok(options.length > 1)
    await keys.sets('tag:Delete', tags()[0], count, 0)
    press(input, 'ArrowDown')
    await pick()
    press(input, 'Enter')
    await settle()
    await keys.sets('Backspace', input, count, 0)
  },

  async calendar(keys) {
    const day = keys.all('.calendar-day[tabindex="0"]')[0]
    await calendarKeys(keys, day, '', [
      'ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'End', 'Home', 'PageDown', 'PageUp', 'Shift + PageDown', 'Shift + PageUp',
    ])
  },

  async 'transfer-list'(keys) {
    const root = keys.one('.transfer-list')
    const list = keys.one('.transfer-list-items', root)
    const items = () => keys.all('.transfer-list-item', list)
    const active = () => items().findIndex(item => item.id === list.getAttribute('aria-activedescendant'))
    const marked = () => selected(items())
    const last = items().length - 1
    const free = enabled(items()).map(item => items().indexOf(item))
    const only = (...chosen) => items().map((_, index) => Number(chosen.includes(index))).join('')
    press(list, 'Home')
    await keys.sets('ArrowDown', list, active, 1)
    await keys.sets('ArrowUp', list, active, 0)
    await keys.sets('End', list, active, last)
    await keys.sets('Home', list, active, 0)
    await keys.sets('A–Z', list, active, last, items()[last].textContent.trim()[0])
    press(list, 'Home')
    await keys.sets('Space', list, marked, only(0))
    await keys.sets('Shift + ArrowDown', list, marked, only(0, 1))
    await keys.sets('Shift + ArrowUp', list, marked, only(0))
    await keys.sets('Shift + End', list, marked, only(...free))
    press(list, 'Ctrl/Cmd + A')
    press(list, 'End')
    press(list, 'Space')
    await keys.sets('Shift + Home', list, marked, only(...free))
    press(list, 'Ctrl/Cmd + A')
    await keys.sets('Ctrl/Cmd + A', list, marked, only(...free))
    await keys.sets('Ctrl/Cmd + A', list, marked, only())
    press(list, 'Home')
    press(list, 'Space')
    await keys.sets('Enter', list, () => items().length, last)
    const chosenList = keys.all('um-transfer-list[reorderable] .transfer-list-items')[1]
    const order = () => keys.all('.transfer-list-item', chosenList).map(item => item.id).join()
    // The first column of this example is locked in its place.
    const [locked, second, third] = order().split(',')
    press(chosenList, 'Home')
    press(chosenList, 'ArrowDown')
    await keys.sets('Alt + ArrowDown', chosenList, order, [locked, third, second].join())
    await keys.sets('Alt + ArrowUp', chosenList, order, [locked, second, third].join())
  },

  async splitter(keys) {
    const [columns, closable, rows] = keys.all('.splitter-handle')
    const size = handle => () => Number(handle.getAttribute('aria-valuenow'))
    await keys.sets('ArrowRight', columns, size(columns), 40)
    await keys.sets('ArrowLeft', columns, size(columns), 35)
    await keys.sets('End', columns, size(columns), 70)
    await keys.sets('Home', columns, size(columns), 20)
    await keys.sets('Enter', closable, size(closable), 0)
    await keys.sets('ArrowUp', rows, size(rows), 45)
    await keys.sets('ArrowDown', rows, size(rows), 50)
  },

  async 'hover-card'(keys) {
    const link = keys.one('[open-delay="0"] a')
    const panel = keys.one('[open-delay="0"] .hover-card-panel')
    keys.one('[open-delay="0"] .hover-card').dispatchEvent(new window.Event('pointerenter'))
    await new Promise(resolve => setTimeout(resolve, 5))
    await keys.sets('Escape', link, () => isOpen(panel), false)
  },

  async 'context-menu'(keys) {
    const area = keys.one('um-context-menu')
    const file = keys.one('[data-file]', area)
    const menu = keys.one('.context-menu-popup', area)
    const item = name => keys.one(`[data-key="${name}"]`, menu)
    await keys.sets('area:ContextMenu', file, () => isOpen(menu), true)
    await keys.sets('menu:Escape', item('open'), () => !isOpen(menu) && document.activeElement === file, true)
    await keys.sets('area:Shift + F10', file, () => isOpen(menu), true)
    await keys.moves('menu:ArrowDown', item('open'), item('copy'))
    await keys.moves('menu:ArrowUp', item('copy'), item('open'))
    await keys.moves('menu:End', item('open'), item('delete'))
    await keys.moves('menu:Home', item('delete'), item('open'))
    await keys.moves('menu:A–Z', item('open'), item('move'), item('move').querySelector('.context-menu-label').textContent[0])
    const isExpanded = () => item('move').getAttribute('aria-expanded')
    await keys.sets('menu:ArrowRight', item('move'), isExpanded, 'true')
    await keys.sets('menu:ArrowLeft', item('archive'), isExpanded, 'false')
    await keys.sets('menu:Space', item('move'), isExpanded, 'true')
    await keys.sets('menu:Enter', item('archive'), () => isOpen(menu), false)
    await keys.sets('area:Shift + F10', file, () => isOpen(menu), true)
    await keys.sets('menu:Tab', item('open'), () => isOpen(menu), false)
  },

  async menubar(keys) {
    const root = keys.one('um-menubar')
    const bar = name => keys.one(`.menubar-item[data-key="${name}"]`, root)
    const item = name => keys.one(`.context-menu-item[data-key="${name}"]`, root)
    const isExpanded = name => () => bar(name).getAttribute('aria-expanded')
    await keys.moves('bar:ArrowRight', bar('file'), bar('edit'))
    await keys.moves('bar:ArrowLeft', bar('edit'), bar('file'))
    await keys.moves('bar:End', bar('file'), bar('view'))
    await keys.moves('bar:Home', bar('view'), bar('file'))
    await keys.moves('bar:A–Z', bar('file'), bar('view'), bar('view').textContent[0])
    await keys.sets('bar:ArrowUp', bar('file'), () => document.activeElement.dataset.key, 'print')
    await keys.moves('menu:Home', item('print'), item('new'))
    await keys.moves('menu:End', item('new'), item('print'))
    await keys.moves('menu:ArrowUp', item('print'), item('export'))
    await keys.moves('menu:ArrowDown', item('export'), item('print'))
    await keys.moves('menu:A–Z', item('new'), item('export'), item('export').querySelector('.context-menu-label').textContent[0])
    const isOut = () => item('export').getAttribute('aria-expanded')
    await keys.sets('menu:ArrowRight', item('export'), isOut, 'true')
    await keys.sets('menu:ArrowLeft', item('pdf'), isOut, 'false')
    await keys.sets('menu:Space', item('export'), isOut, 'true')
    await keys.sets('menu:Enter', item('pdf'), isExpanded('file'), 'false')
    await keys.sets('bar:ArrowDown', bar('file'), isExpanded('file'), 'true')
    await keys.sets('menu:Escape', item('new'), isExpanded('file'), 'false')
    await keys.sets('bar:Enter', bar('file'), isExpanded('file'), 'true')
    await keys.sets('menu:Tab', item('new'), isExpanded('file'), 'false')
    await keys.sets('bar:Space', bar('file'), isExpanded('file'), 'true')
  },

  async 'editable-text'(keys) {
    const root = keys.one('um-editable-text')
    const shown = () => root.querySelector('.editable-text-display')?.textContent
    const type = async text => {
      keys.one('.editable-text-display', root).click()
      await settle()
      const input = keys.one('.editable-text-input', root)
      input.value = text
      input.dispatchEvent(new window.InputEvent('input', { bubbles: true }))
      return input
    }
    await keys.sets('input:Enter', await type('Physics'), shown, 'Physics')
    await keys.sets('input:Escape', await type('Chemistry'), shown, 'Physics')
  },

  async 'rich-select'(keys) {
    // The second example has no search field, so the list itself has the focus.
    const field = keys.one('[data-slot="several"]')
    const button = keys.one('.catalog-picker-trigger', field)
    const isExpanded = () => button.getAttribute('aria-expanded')
    await keys.sets('button:ArrowDown', button, isExpanded, 'true')
    const list = keys.one('.catalog-picker-list', field)
    await keys.sets('list:Escape', list, isExpanded, 'false')
    await keys.sets('button:ArrowUp', button, isExpanded, 'true')
    const active = () => keys.one('[data-active="true"]', list).dataset.value
    await keys.sets('list:ArrowDown', list, active, 'melnyk')
    await keys.sets('list:ArrowUp', list, active, 'kovalenko')
    await keys.sets('list:PageDown', list, active, 'lysenko')
    await keys.sets('list:PageUp', list, active, 'kovalenko')
    await keys.sets('list:End', list, active, 'lysenko')
    await keys.sets('list:Home', list, active, 'kovalenko')
    const isChosen = () => keys.one('[data-value="kovalenko"]', list).getAttribute('aria-selected')
    await keys.sets('list:Space', list, isChosen, 'true')
    await keys.sets('list:Enter', list, isChosen, 'false')
    const letter = keys.one('[data-value="melnyk"] .catalog-picker-option-label', list).textContent[0]
    await keys.sets('A–Z', list, active, 'melnyk', letter)
  },

  async 'tree-select'(keys) {
    const button = keys.one('.tree-select-trigger')
    const popup = keys.one('.tree-select-popover')
    await keys.sets('button:ArrowDown', button, () => isOpen(popup), true)
    popup.hidePopover()
    await keys.sets('button:ArrowUp', button, () => isOpen(popup), true)
    const search = keys.one('.tree-select-search', popup)
    search.focus()
    const inTree = () => Boolean(document.activeElement.closest('.tree-view-item'))
    await keys.sets('search:ArrowDown', search, inTree, true)
    search.focus()
    await keys.sets('search:Enter', search, inTree, true)
    await treeKeys(keys, popup, 'tree:')
    const item = () => keys.all('.tree-view-item', popup).at(-1)
    const state = () => item().outerHTML.match(/aria-(?:selected|checked)="(\w+)"/)?.[1]
    await keys.sets('tree:Space', item(), state, 'true')
    await keys.sets('tree:Enter', item(), state, 'false')
  },

  async 'natural-date-input'(keys) {
    const form = keys.one('#ndi-form')
    const input = keys.one('.natural-date-input-field', form)
    const value = () => new FormData(form).get('deadline')
    const start = value()
    const typed = '2026-01-15'
    const type = async () => {
      input.focus()
      input.value = typed
      input.dispatchEvent(new window.InputEvent('input', { bubbles: true, data: typed, inputType: 'insertText' }))
      await settle()
    }
    await type()
    await keys.sets('Escape', input, () => input.value === typed, false)
    assert.equal(value(), start, 'Escape keeps the accepted date')
    await type()
    await keys.sets('Enter', input, value, typed)
  },

  async 'phone-field'(keys) {
    const button = keys.one('.phone-field-country')
    const popup = keys.one('.phone-field-popup')
    const search = keys.one('.phone-field-search', popup)
    const active = () => keys.all('[role="option"]', popup).findIndex(option => option.id === search.getAttribute('aria-activedescendant'))
    await keys.sets('button:ArrowDown', button, () => isOpen(popup), true)
    await keys.sets('search:Escape', search, () => !isOpen(popup) && document.activeElement === button, true)
    await keys.sets('button:ArrowUp', button, () => isOpen(popup), true)
    const start = active()
    await keys.sets('search:ArrowDown', search, active, start + 1)
    await keys.sets('search:ArrowUp', search, active, start)
    await keys.sets('search:PageDown', search, active, start + 10)
    await keys.sets('search:PageUp', search, active, start)
    press(search, 'ArrowDown')
    const name = keys.all('[role="option"]', popup)[start + 1].textContent.match(/\+\d+/)[0]
    await keys.sets('search:Enter', search, () => !isOpen(popup) && button.getAttribute('aria-label').includes(name), true)
  },

  'date-input': keys => dateSegments(keys),

  async 'date-picker'(keys) {
    await dateSegments(keys)
    const segment = keys.one('.date-input-segment')
    const popup = keys.one('.date-picker-popover')
    await keys.sets('Alt + ArrowDown', segment, () => isOpen(popup), true)
    popup.hidePopover()
    await keys.sets('F4', segment, () => isOpen(popup), true)
    const day = keys.all('.calendar-day:not(:disabled)', popup)[10]
    await calendarKeys(keys, day, 'calendar:', ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'End', 'Home', 'PageDown', 'PageUp'])
    // This calendar ends in October, so its year keys stop at the last allowed day.
    await keys.sets('calendar:Shift + PageDown', document.activeElement, focusedDay, 'Tuesday, October 20, 2026')
    await keys.sets('calendar:Shift + PageUp', document.activeElement, focusedDay, 'Thursday, September 10, 2026')
    await keys.sets('calendar:Escape', document.activeElement, () => isOpen(popup), false)
  },

  async 'search-input'(keys) {
    const host = keys.one('um-search-input')
    const input = keys.one('input', host)
    const heard = []
    for (const type of ['um-search', 'search']) host.addEventListener(type, event => { if (event.detail !== undefined) heard.push(type) })
    input.focus()
    input.value = 'algebra'
    input.dispatchEvent(new window.InputEvent('input', { bubbles: true }))
    await keys.check('Enter', () => press(input, 'Enter'), () => heard.length > 0, true)
  },

  async list(keys) {
    await listKeys(keys, keys.all('.listbox-item', keys.all('.listbox')[0]))
    const first = keys.all('.listbox-item')
    await keys.moves('A–Z', first[0], first[2], 's')
    const single = keys.all('.listbox-item', keys.one('.listbox[aria-label="Single choice"]'))
    await keys.sets('Enter', single[1], () => selected(single), '010')
    await keys.sets('Space', single[2], () => selected(single), '001')
    await rangeKeys(keys, enabled(keys.all('.listbox-item', keys.one('.listbox[aria-label="Fruit selection"]'))))
  },

  async 'tree-view'(keys) {
    const [plain, single, multiple] = keys.all('.tree-view-items')
    await treeKeys(keys, plain)
    const items = () => keys.all('.tree-view-item', plain)
    const level = items().find(item => item.getAttribute('aria-expanded') === 'false').getAttribute('aria-level')
    const closed = items().filter(item => item.getAttribute('aria-expanded') === 'false' && item.getAttribute('aria-level') === level)
    await keys.sets('*', closed[0], () => closed.every(item => item.getAttribute('aria-expanded') === 'true'), true)
    const letter = item => item.textContent.trim()[0].toLowerCase()
    const other = items().find(item => letter(item) !== letter(items()[0]))
    await keys.moves('A–Z', items()[0], other, letter(other))
    const leaves = keys.all('.tree-view-item', single)
    await keys.sets('Enter', leaves[0], () => selected([leaves[0]]), '1')
    await keys.sets('Space', leaves[1], () => selected([leaves[1]]), '1')
    await rangeKeys(keys, enabled(keys.all('.tree-view-item', multiple)))
  },

  async kanban(keys) {
    const board = keys.one('.kanban')
    const columns = () => keys.all('.kanban-list', board).map(list => keys.all('.kanban-handle', list))
    const [first, second, third] = columns()[0]
    await keys.moves('ArrowDown', first, second)
    await keys.moves('ArrowUp', second, first)
    await keys.moves('End', first, third)
    await keys.moves('Home', third, first)
    await keys.moves('ArrowRight', first, columns()[1][0])
    await keys.moves('ArrowLeft', columns()[1][0], first)

    const name = first.getAttribute('aria-label')
    const handle = () => keys.all('.kanban-handle', board).find(item => item.getAttribute('aria-label') === name)
    /** Column and row of the card, both from 0. */
    const place = () => columns().map((list, column) => [column, list.indexOf(handle())]).find(([, row]) => row >= 0).join()
    const lifted = () => Boolean(handle().closest('[data-lifted]'))
    const drop = async (id, expected) => {
      press(handle(), id.split(':')[1])
      await settle()
      return keys.sets('lifted:Enter', handle(), () => !lifted() && place(), expected).then(() => keys.proven.add(id))
    }
    await keys.sets('Enter', handle(), lifted, true)
    press(handle(), 'ArrowDown')
    await keys.sets('lifted:Escape', handle(), () => !lifted() && place(), '0,0')
    await keys.sets('Space', handle(), lifted, true)
    await drop('lifted:ArrowDown', '0,1')
    press(handle(), 'Space')
    await drop('lifted:ArrowUp', '0,0')
    press(handle(), 'Space')
    press(handle(), 'ArrowRight')
    await keys.sets('lifted:Space', handle(), () => !lifted() && place()[0], '1')
    keys.proven.add('lifted:ArrowRight')
    press(handle(), 'Space')
    await drop('lifted:ArrowLeft', '0,0')

    keys.one('.kanban-control:not(.kanban-handle)', board).click()
    await settle()
    const menu = keys.one('.kanban-menu', board.parentElement)
    const items = keys.all('[role="menuitem"]', menu)
    await keys.moves('menu:End', items[0], items.at(-1))
    await keys.moves('menu:Home', items.at(-1), items[0])
    await keys.moves('menu:ArrowDown', items[0], items[1])
    await keys.moves('menu:ArrowUp', items[1], items[0])
    await keys.sets('menu:Escape', items[0], () => isOpen(menu), false)
  },

  async carousel(keys) {
    const viewport = keys.one('.carousel-viewport')
    const root = viewport.closest('um-carousel')
    const slides = keys.all('.carousel-slide', viewport).length
    const at = () => keys.all('.carousel-indicator', root).findIndex(dot => dot.getAttribute('aria-current') === 'true')
    await keys.sets('ArrowRight', viewport, at, 1)
    await keys.sets('ArrowLeft', viewport, at, 0)
    await keys.sets('End', viewport, at, slides - 1)
    await keys.sets('Home', viewport, at, 0)
  },

  'line-chart': seriesChartKeys,
  'bar-chart': seriesChartKeys,
  'donut-chart': seriesChartKeys,
  'area-chart': seriesChartKeys,
  'combo-chart': seriesChartKeys,
  'small-multiples': seriesChartKeys,
  'radar-chart': seriesChartKeys,
  async 'candlestick-chart'(keys) {
    await zoomKeys(keys, keys.one('.chart-cursor'))
    await seriesChartKeys(keys)
  },
  async 'sankey-chart'(keys) {
    const cursor = keys.one('.chart-cursor')
    press(cursor, 'End')
    await settle()
    const at = () => cursor.getAttribute('aria-valuetext').split(':')[0]
    for (const [id, expected] of [
      ['Home', 'Website'], ['ArrowDown', 'School visits'], ['ArrowUp', 'Website'], ['ArrowRight', 'From Website to Applied'],
      ['ArrowRight', 'Applied'], ['ArrowLeft', 'From Website to Applied'], ['End', 'From Interview to Rejected'],
    ]) await keys.sets(id, cursor, at, expected)
    await zoomKeys(keys, cursor, true)
    await hidesValue(keys, cursor)
  },
  'sunburst-chart': keys => gridChartKeys(keys, [
    ['ArrowDown', 'Teaching / Salaries'], ['ArrowRight', 'Teaching / Materials'], ['ArrowLeft', 'Teaching / Salaries'],
    ['End', 'Research / Travel'], ['Home', 'Teaching / Salaries'],
    ['ArrowUp', 'Teaching'], ['Ctrl + End', 'Research / Travel'], ['Ctrl + Home', 'Teaching'],
  ]),
  'chart-colorblind': seriesChartKeys,

  heatmap: keys => gridChartKeys(keys, [
    ['ArrowRight', 'Monday, 10:20'], ['ArrowLeft', 'Monday, 08:30'], ['ArrowDown', 'Tuesday, 08:30'], ['ArrowUp', 'Monday, 08:30'],
    ['End', 'Monday, 17:40'], ['Home', 'Monday, 08:30'], ['PageDown', 'Friday, 08:30'], ['PageUp', 'Monday, 08:30'],
    ['Ctrl + End', 'Friday, 17:40'], ['Ctrl + Home', 'Monday, 08:30'],
  ]),
  'calendar-heatmap': keys => gridChartKeys(keys, [
    ['ArrowRight', 'Thursday, January 8, 2026'], ['ArrowLeft', 'Thursday, January 1, 2026'],
    ['ArrowDown', 'Friday, January 2, 2026'], ['ArrowUp', 'Thursday, January 1, 2026'],
    ['ArrowRight', 'Thursday, January 8, 2026'], ['End', 'Saturday, January 10, 2026'], ['Home', 'Sunday, January 4, 2026'],
    ['PageDown', 'Wednesday, February 4, 2026'], ['PageUp', 'Sunday, January 4, 2026'],
    ['Ctrl + End', 'Thursday, December 31, 2026'], ['Ctrl + Home', 'Thursday, January 1, 2026'],
  ]),

  async 'file-viewer'(keys) {
    const viewer = keys.one('um-file-viewer')
    viewer.files = [{ src: new File(['x'], 'map.png', { type: 'image/png' }), alt: 'Campus map' }]
    await settle(20)
    const image = keys.one('img', viewer)
    // jsdom loads no pictures, so this reports the size a browser would.
    Object.defineProperties(image, { naturalWidth: { value: 300 }, naturalHeight: { value: 150 }, complete: { value: true } })
    image.dispatchEvent(new window.Event('load'))
    await settle()
    const stage = keys.one('.file-viewer-stage', viewer)
    const size = () => keys.one('[data-file-action="zoom-reset"]', viewer).textContent.trim()
    await keys.sets('+', stage, size, '150%')
    await keys.sets('-', stage, size, '100%')
    await keys.sets('=', stage, size, '150%')
    await keys.sets('0', stage, size, '100%')
  },

  tabs: keys => tabKeys(keys),

  async accordion(keys) {
    const triggers = keys.all('.accordion-trigger', keys.one('.accordion')).filter(item => item.getAttribute('aria-disabled') !== 'true')
    await listKeys(keys, triggers)
  },

  async navbar(keys) {
    keys.root.innerHTML = '<um-navbar><um-navbar-menu-toggle></um-navbar-menu-toggle><um-navbar-menu><a href="#">Courses</a></um-navbar-menu></um-navbar>'
    await settle()
    const button = keys.one('um-navbar-menu-toggle button')
    button.click()
    await settle()
    await keys.sets('Escape', button, () => keys.one('um-navbar-menu').hasAttribute('is-open'), false)
  },

  async menu(keys) {
    const menus = keys.all('.menu')
    const items = keys.all('.menu-item:not([aria-disabled="true"])', menus[0])
    await listKeys(keys, items)
    await keys.moves('A–Z', items[0], items[1], 'c')
    const output = () => keys.all('output')[0].textContent
    const start = output()
    await keys.sets('Enter', items[1], () => output() !== start, true)
    const after = output()
    await keys.sets('Space', items[2], () => output() !== after, true)
    const last = keys.all('output').at(-1)
    await keys.sets('Escape', keys.all('.menu-item', menus.at(-1))[0], () => /clos|escape\b.*reason|requested/i.test(last.textContent) && !/press Escape/.test(last.textContent), true)
    await rangeKeys(keys, keys.all('.menu-item', keys.one('.menu[aria-label="Text formatting"]')))
  },

  async pagination(keys) {
    const root = keys.one('um-pagination')
    const page = () => Number(keys.one('[aria-current="page"]', root).textContent)
    const start = page()
    const button = () => keys.one('[aria-current="page"]', root)
    await keys.sets('ArrowRight', button(), page, start + 1)
    await keys.sets('ArrowLeft', button(), page, start)
    await keys.sets('End', button(), page, Number(root.getAttribute('total')))
    await keys.sets('Home', button(), page, 1)
  },

  async stepper(keys) {
    const triggers = keys.all('.stepper-trigger').slice(0, 3)
    const at = () => triggers.findIndex(item => item === document.activeElement && item.getAttribute('aria-current') === 'step')
    await keys.sets('ArrowRight', triggers[0], at, 1)
    await keys.sets('ArrowLeft', triggers[1], at, 0)
    await keys.sets('End', triggers[0], at, 2)
    await keys.sets('Home', triggers[2], at, 0)
  },

  modal: keys => dialogKeys(keys),
  drawer: keys => dialogKeys(keys),
  async 'alert-dialog'(keys) {
    const opener = keys.one('.showcase__trigger')
    opener.click()
    await settle()
    const dialog = keys.one('dialog[open]')
    escapeDialog(dialog, keys.one('button', dialog))
    await settle()
    assert.ok(dialog.open, 'Escape does not close an alert dialog by default')
    keys.one('button', dialog).click()
    await settle()
    keys.one('um-alert-dialog').setAttribute('keyboard-dismiss', '')
    await dialogKeys(keys, opener)
  },

  async 'command-palette'(keys) {
    const opener = keys.one('.showcase__trigger')
    await dialogKeys(keys, opener)
    opener.click()
    await settle()
    const input = keys.one('dialog[open] .command-palette-input')
    const dialog = input.closest('dialog')
    const options = () => keys.all('[role="option"]:not([aria-disabled="true"])', dialog)
    const active = () => options().findIndex(option => option.id === input.getAttribute('aria-activedescendant'))
    const last = options().length - 1
    await keys.sets('End', input, active, last)
    await keys.sets('Home', input, active, 0)
    await keys.sets('ArrowDown', input, active, 1)
    await keys.sets('ArrowUp', input, active, 0)
    await keys.sets('PageDown', input, active, Math.min(10, last))
    await keys.sets('PageUp', input, active, Math.max(0, Math.min(10, last) - 10))
    const marked = () => keys.all('.command-palette-favorite[data-favorite]', dialog).length > 0
    await keys.sets('Shift + Enter', input, marked, true)
    // A command with commands of its own opens a page.
    const openPage = async () => {
      press(input, 'Home')
      const nested = options().findIndex(option => option.querySelector('.command-palette-chevron'))
      assert.ok(nested >= 0, 'The palette has a command that opens a page')
      for (let step = 0; step < nested; step++) press(input, 'ArrowDown')
      press(input, 'Enter')
      await settle()
    }
    const title = () => input.placeholder + options().length
    const first = title()
    await openPage()
    await keys.sets('Backspace', input, title, first)
    await keys.sets('Enter', input, () => dialog.open, false)
  },

  async 'product-tour'(keys) {
    const opener = keys.all('button').find(button => button.textContent.trim() === 'Start the tour')
    opener.focus()
    opener.click()
    await settle(50)
    const card = keys.one('.product-tour')
    assert.ok(isOpen(card))
    await keys.sets('Escape', keys.one('.product-tour-card', card), () => !isOpen(card) && document.activeElement === opener, true)
  },

  async 'feature-hint'(keys) {
    const opener = keys.all('button').find(button => button.textContent.trim() === 'Show the hint')
    opener.focus()
    opener.click()
    await settle(50)
    const card = keys.one('.product-tour')
    await keys.sets('Escape', opener, () => isOpen(card), false)
  },

  async tooltip(keys) {
    const button = keys.one('um-tooltip button')
    const tip = keys.one('.tooltip')
    button.focus()
    button.dispatchEvent(new window.FocusEvent('focusin', { bubbles: true }))
    await settle(400)
    assert.ok(isOpen(tip), 'Focus shows the tooltip')
    await keys.check('Escape', () => press(button, 'Escape'), () => isOpen(tip), false)
    assert.equal(document.activeElement, button)
  },

  async dropdown(keys) {
    const button = keys.one('.dropdown-trigger')
    const menu = keys.one('.dropdown')
    const items = keys.all('.dropdown-item:not(:disabled)', menu)
    await keys.sets('button:ArrowDown', button, () => isOpen(menu), true)
    await keys.moves('menu:ArrowDown', items[0], items[1])
    await keys.moves('menu:ArrowUp', items[1], items[0])
    await keys.moves('menu:End', items[0], items.at(-1))
    await keys.moves('menu:Home', items.at(-1), items[0])
    await keys.sets('menu:Escape', items[0], () => !isOpen(menu) && document.activeElement === button, true)
    await keys.sets('button:ArrowUp', button, () => isOpen(menu), true)
    await keys.sets('menu:Tab', items[0], () => isOpen(menu), false)
    let clicks = 0
    items[1].addEventListener('click', () => clicks++)
    press(button, 'ArrowDown')
    await keys.sets('menu:Enter', items[1], () => clicks, 1)
    press(button, 'ArrowDown')
    await keys.sets('menu:Space', items[1], () => clicks, 2)
  },

  density: keys => tabKeys(keys),

  async 'overflow-list'(keys) {
    // jsdom has no layout, so the list hides items by its `max-visible` limit.
    const list = keys.one('um-overflow-list')
    list.setAttribute('max-visible', '2')
    await settle()
    const button = keys.one('.overflow-list-trigger', list)
    const open = () => button.getAttribute('aria-expanded') === 'true'
    const items = () => keys.all('[role="menuitem"]:not(:disabled)', list)
    await keys.sets('button:ArrowDown', button, () => open() && document.activeElement === items()[0], true)
    await keys.moves('menu:ArrowDown', items()[0], items()[1])
    await keys.moves('menu:ArrowUp', items()[1], items()[0])
    await keys.moves('menu:End', items()[0], items().at(-1))
    await keys.moves('menu:Home', items().at(-1), items()[0])
    await keys.sets('menu:Escape', items()[0], () => !open() && document.activeElement === button, true)
    await keys.sets('button:ArrowUp', button, () => open() && document.activeElement === items().at(-1), true)
    await keys.sets('menu:Tab', items().at(-1), open, false)
  },

  async breadcrumb(keys) {
    const button = keys.one('.breadcrumb-ellipsis')
    const open = () => button.getAttribute('aria-expanded') === 'true'
    const items = () => keys.all('[role="menuitem"]', button.parentElement)
    await keys.sets('button:ArrowDown', button, () => open() && document.activeElement === items()[0], true)
    await keys.moves('menu:ArrowDown', items()[0], items()[1])
    await keys.moves('menu:ArrowUp', items()[1], items()[0])
    await keys.moves('menu:End', items()[0], items().at(-1))
    await keys.moves('menu:Home', items().at(-1), items()[0])
    await keys.sets('menu:Escape', items()[0], () => !open() && document.activeElement === button, true)
    await keys.sets('button:ArrowUp', button, () => open() && document.activeElement === items().at(-1), true)
    await keys.sets('menu:Tab', items().at(-1), open, false)
  },

  async 'split-tabs'(keys) {
    const [start, end] = keys.all('[role="tab"]', keys.one('um-split-tabs'))
    const chosen = () => [start, end].find(tab => tab.getAttribute('aria-selected') === 'true').textContent
    await keys.sets('ArrowRight', start, chosen, end.textContent)
    await keys.sets('ArrowLeft', end, chosen, start.textContent)
    await keys.sets('End', start, chosen, end.textContent)
    await keys.sets('Home', end, chosen, start.textContent)
  },

  async 'snap-row'(keys) {
    const row = keys.one('um-snap-row')
    const track = keys.one('.snap-row-track', row)
    const dots = keys.all('.snap-row-dot', row)
    const at = () => dots.findIndex(dot => dot.hasAttribute('aria-current')) + 1
    await keys.sets('ArrowRight', track, at, 2)
    await keys.sets('ArrowLeft', track, at, 1)
    await keys.sets('PageDown', track, at, 2)
    await keys.sets('PageUp', track, at, 1)
    await keys.sets('End', track, at, dots.length)
    await keys.sets('Home', track, at, 1)
  },

  async languages(keys) {
    const { input, popup, options } = await suggestionKeys(keys)
    press(input, 'Home')
    await keys.sets('Enter', input, () => !isOpen(popup) && input.value, options[0].getAttribute('aria-label'))
  },

  'html-form-participation': steps,

  async 'image-gallery'(keys) {
    keys.one('.image-gallery-thumb').click()
    await settle()
    const viewer = keys.all('.image-gallery-dialog', document).find(dialog => dialog.open)
    const from = keys.one('.image-gallery-next', viewer)
    const pictures = keys.all('.image-gallery-strip-item', viewer)
    const at = () => pictures.findIndex(item => item.hasAttribute('aria-current')) + 1
    const zoom = () => Number.parseInt(keys.one('.image-gallery-zoom-reset', viewer).textContent)
    await keys.sets('viewer:ArrowRight', from, at, 2)
    await keys.sets('viewer:ArrowLeft', from, at, 1)
    await keys.sets('viewer:End', from, at, pictures.length)
    await keys.sets('viewer:Home', from, at, 1)
    await keys.sets('viewer:+', from, zoom, 150)
    await keys.sets('viewer:=', from, zoom, 200)
    const area = keys.one('.image-gallery-media-wrap', viewer)
    await keys.sets('enlarged:ArrowRight', from, () => area.scrollLeft, 80)
    await keys.sets('enlarged:ArrowLeft', from, () => area.scrollLeft, 0)
    await keys.sets('enlarged:ArrowDown', from, () => area.scrollTop, 80)
    await keys.sets('enlarged:ArrowUp', from, () => area.scrollTop, 0)
    await keys.sets('viewer:-', from, zoom, 150)
    await keys.sets('viewer:0', from, zoom, 100)
  },

  async 'image-compare'(keys) {
    const range = keys.one('.image-compare-range')
    const at = () => Number(range.value)
    assert.equal(at(), 50)
    for (const [id, expected] of [
      ['ArrowRight', 51], ['ArrowLeft', 50], ['ArrowUp', 51], ['ArrowDown', 50], ['Shift + ArrowRight', 60], ['Shift + ArrowLeft', 50],
      ['PageUp', 60], ['PageDown', 50], ['End', 100], ['Home', 0],
    ]) await keys.sets(id, range, at, expected)
  },

  async 'audio-player'(keys) {
    const { timeline, at } = await playerKeys(keys, 'audio')
    await keys.sets('L', timeline, () => at() > 0, true)
    await keys.sets('J', timeline, at, 0)
  },

  async 'video-player'(keys) {
    const { root, timeline } = await playerKeys(keys, 'video')
    const captions = keys.one('.video-player-captions', root)
    const start = captions.getAttribute('aria-pressed')
    await keys.sets('C', timeline, () => captions.getAttribute('aria-pressed') !== start, true)
    await keys.sets('F', timeline, () => Boolean(document.fullscreenElement), true)
    await document.exitFullscreen()
  },

  async hooks(keys) {
    const button = keys.one('button')
    const start = keys.root.textContent
    await keys.sets('Ctrl/Cmd + K', button, () => keys.root.textContent !== start, true)

    const tools = keys.all('button:not(:disabled)', keys.one('#ih-roving-group'))
    await keys.moves('toolbar:ArrowRight', tools[0], tools[1])
    await keys.moves('toolbar:ArrowLeft', tools[1], tools[0])
    await keys.moves('toolbar:End', tools[0], tools.at(-1))
    await keys.moves('toolbar:Home', tools.at(-1), tools[0])

    keys.one('#ih-trap-toggle').click()
    const [first, last] = [keys.one('#ih-trap-input'), keys.one('#ih-trap-release')]
    const trapped = keys.one('#ih-trap-status').textContent
    await keys.moves('trap:Tab', last, first)
    await keys.moves('trap:Shift + Tab', first, last)
    await keys.sets('trap:Escape', first, () => keys.one('#ih-trap-status').textContent !== trapped, true)

    const card = keys.one('#ih-drag-card')
    const place = () => (card.style.translate || '0px').replace(/^(\S+)$/, '$1 0px')
    press(card, 'ArrowRight')
    assert.equal(place(), '0px 0px', 'The card stays until it is picked up')
    const pickUp = label => { press(card, label); press(card, 'ArrowRight') }
    await keys.check('card:Space', pickUp, place, '16px 0px')
    await keys.sets('card:ArrowDown', card, place, '16px 16px')
    await keys.sets('card:ArrowRight', card, place, '32px 16px')
    await keys.sets('card:ArrowLeft', card, place, '16px 16px')
    await keys.sets('card:ArrowUp', card, place, '16px 0px')
    await keys.sets('card:Escape', card, place, '0px 0px')
    await keys.check('card:Enter', pickUp, place, '16px 0px')
    press(card, 'Enter')
    press(card, 'ArrowRight')
    assert.equal(place(), '16px 0px', 'The card stays where it was dropped')

    const holder = keys.one('#ih-longpress-btn')
    const presses = () => Number(keys.one('#ih-longpress-status').textContent.match(/\d+/)[0])
    for (const [index, id] of ['hold:Enter', 'hold:Space'].entries()) {
      await keys.check(id, async (label) => { press(holder, label); await settle(520) }, presses, index + 1)
      holder.dispatchEvent(new KeyboardEvent('keyup', { key: id.endsWith('Space') ? ' ' : 'Enter', bubbles: true }))
    }
  },

  'settings-showcase': keys => tabKeys(keys),
  'dashboard-showcase': seriesChartKeys,

  async 'data-workbench'(keys) {
    const page = name => keys.all('.pagination-item').find(item => item.textContent.trim() === name)
    const open = () => keys.one('.pagination-item[aria-current="page"]').textContent.trim()
    const last = keys.all('.pagination-item').map(item => item.textContent.trim()).filter(name => /^\d+$/.test(name)).at(-1)
    await keys.sets('ArrowRight', page('1'), open, '2')
    await keys.sets('ArrowLeft', page('2'), open, '1')
    await keys.sets('End', page('1'), open, last)
    await keys.sets('Home', page(last), open, '1')
  },

  async 'month-picker'(keys) {
    const month = name => keys.one(`.month-picker-cell[aria-label="${name}"]`)
    const at = () => document.activeElement.getAttribute('aria-label')
    await keys.moves('ArrowRight', month('February 2026'), month('March 2026'))
    await keys.moves('ArrowLeft', month('March 2026'), month('February 2026'))
    await keys.moves('ArrowDown', month('February 2026'), month('May 2026'))
    await keys.moves('ArrowUp', month('May 2026'), month('February 2026'))
    await keys.moves('End', month('February 2026'), month('December 2026'))
    await keys.moves('Home', month('December 2026'), month('January 2026'))
    await keys.sets('PageDown', month('January 2026'), at, 'January 2027')
    await keys.sets('PageUp', month('January 2027'), at, 'January 2026')
  },

  async 'week-picker'(keys) {
    const at = () => document.activeElement.getAttribute('aria-label').replace(/ \(W\d+\)$/, '')
    // The second example has no first and last week.
    keys.one('.week-picker-day[aria-label^="Wednesday, January 7, 2026"]', keys.all('um-week-picker')[1]).focus()
    for (const [id, expected] of [
      ['ArrowRight', 'Thursday, January 8, 2026'], ['ArrowLeft', 'Wednesday, January 7, 2026'],
      ['ArrowDown', 'Wednesday, January 14, 2026'], ['ArrowUp', 'Wednesday, January 7, 2026'],
      ['End', 'Sunday, January 11, 2026'], ['Home', 'Monday, January 5, 2026'],
      ['PageDown', 'Thursday, February 5, 2026'], ['PageUp', 'Monday, January 5, 2026'],
      ['Shift + PageDown', 'Tuesday, January 5, 2027'], ['Shift + PageUp', 'Monday, January 5, 2026'],
    ]) await keys.check(id, label => press(document.activeElement, label), at, expected)
  },

  async 'duration-field'(keys) {
    const [hours, minutes] = keys.all('.duration-field-part')
    const total = () => Number(hours.value) * 60 + Number(minutes.value)
    const start = total()
    const step = 15
    await keys.sets('ArrowUp', minutes, total, start + step)
    await keys.sets('ArrowDown', minutes, total, start)
    await keys.sets('ArrowUp', hours, total, start + 60)
    await keys.sets('ArrowDown', hours, total, start)
    await keys.sets('PageUp', minutes, total, start + 60)
    await keys.sets('PageDown', minutes, total, start)
    hours.setSelectionRange(hours.value.length, hours.value.length)
    await keys.moves('ArrowRight', hours, minutes)
    minutes.setSelectionRange(0, 0)
    await keys.moves('ArrowLeft', minutes, hours)
  },

  async 'image-cropper'(keys) {
    const root = keys.one('#demo-cropper')
    await loadsPicture(keys.one('img', root))
    const frame = () => keys.one('.image-cropper-frame', root)
    const at = () => [frame().style.insetInlineStart, frame().style.insetBlockStart].map(side => Math.round(Number.parseFloat(side))).join()
    // The picture starts with the largest frame. A smaller one has room to move in both directions.
    const width = keys.one('.image-cropper-size', root)
    width.value = '40'
    width.dispatchEvent(new window.Event('input', { bubbles: true }))
    await settle()
    const [left, top] = at().split(',').map(Number)
    await keys.sets('ArrowRight', frame(), at, `${left + 1},${top}`)
    await keys.sets('ArrowLeft', frame(), at, `${left},${top}`)
    await keys.sets('ArrowDown', frame(), at, `${left},${top + 1}`)
    await keys.sets('ArrowUp', frame(), at, `${left},${top}`)
    await keys.sets('Shift + ArrowRight', frame(), at, `${left + 10},${top}`)
    await keys.sets('Shift + ArrowLeft', frame(), at, `${left},${top}`)
    await keys.sets('Shift + ArrowDown', frame(), at, `${left},${top + 10}`)
    await keys.sets('Shift + ArrowUp', frame(), at, `${left},${top}`)
  },

  async 'image-annotator'(keys) {
    const root = keys.one('#demo-annotator')
    await loadsPicture(keys.one('img', root))
    const note = keys.one('.image-annotator-note-input', root)
    const marks = () => keys.all('.image-annotator-item', root)
    note.value = 'Scratch'
    note.dispatchEvent(new window.InputEvent('input', { bubbles: true }))
    await keys.sets('Enter', note, () => marks().some(mark => mark.textContent === 'Scratch'), true)
    const picture = () => keys.one('svg', root).innerHTML
    const arrow = () => marks()[0]
    for (const modifier of ['', 'Shift + ']) {
      for (const [there, back] of [['ArrowRight', 'ArrowLeft'], ['ArrowDown', 'ArrowUp']]) {
        const start = picture()
        await keys.sets(modifier + there, arrow(), () => picture() === start, false)
        await keys.sets(modifier + back, arrow(), () => picture() === start, true)
      }
    }
  },

  async 'text-editor'(keys) {
    const root = keys.one('#te-main')
    const surface = keys.one('.text-editor-surface', root)
    await rowKeys(keys, 'toolbar:', keys.all('.text-editor-tool', root), true)
    const word = () => {
      const text = document.createTreeWalker(surface, NodeFilter.SHOW_TEXT).nextNode()
      document.getSelection().setBaseAndExtent(text, 0, text, 7)
      document.dispatchEvent(new window.Event('selectionchange'))
    }
    const has = selector => () => Boolean(surface.querySelector(selector))
    const startsWith = tag => () => surface.querySelector(tag)?.textContent.startsWith('Welcome') ?? false
    surface.focus()
    word()
    await keys.sets('Ctrl/Cmd + B', surface, startsWith('strong'), true)
    await keys.sets('Ctrl/Cmd + Z', surface, startsWith('strong'), false)
    await keys.sets('Ctrl/Cmd + Y', surface, startsWith('strong'), true)
    press(surface, 'Ctrl/Cmd + Z')
    await settle()
    await keys.sets('Ctrl/Cmd + Shift + Z', surface, startsWith('strong'), true)
    word()
    await keys.sets('Ctrl/Cmd + I', surface, has('em'), true)
    word()
    const items = tag => () => keys.all(`${tag} > li`, surface).some(item => item.textContent.startsWith('Welcome'))
    await keys.sets('Ctrl/Cmd + Shift + 8', surface, items('ul'), true)
    word()
    await keys.sets('Ctrl/Cmd + Shift + 7', surface, items('ol'), true)
    word()
    const bar = keys.one('.text-editor-link-bar', root)
    await keys.sets('Ctrl/Cmd + K', surface, () => bar.hidden, false)
    const address = keys.one('.text-editor-link-url', bar)
    await keys.sets('link:Escape', address, () => bar.hidden && document.activeElement === surface, true)
    word()
    press(surface, 'Ctrl/Cmd + K')
    await settle()
    address.value = 'https://example.edu/start'
    address.dispatchEvent(new window.InputEvent('input', { bubbles: true }))
    await keys.sets('link:Enter', address, has('a[href="https://example.edu/start"]'), true)
  },

  async 'markdown-editor'(keys) {
    const root = keys.one('#md-main')
    await rowKeys(keys, 'toolbar:', keys.all('.markdown-editor-tool', root), true)
    const field = keys.one('textarea', root)
    const word = () => { const from = field.value.indexOf('Course'); field.focus(); field.setSelectionRange(from, from + 6) }
    word()
    await keys.sets('Ctrl/Cmd + B', field, () => field.value.includes('**Course**'), true)
    word()
    await keys.sets('Ctrl/Cmd + I', field, () => /(?:\*{3}|_)Course|\*\*[*_]Course/.test(field.value), true)
    word()
    await keys.sets('Ctrl/Cmd + K', field, () => field.value.includes('[Course]('), true)
  },

  async 'code-field'(keys) {
    const long = keys.one('#cf-long textarea')
    const line = () => long.value.slice(0, long.selectionStart).split('\n').length
    const problems = keys.all('#cf-long .code-field-diagnostic-button').map(button => Number(button.getAttribute('aria-label').match(/line (\d+)/)[1]))
    long.setSelectionRange(0, 0)
    await keys.sets('F8', long, line, problems[0])
    long.setSelectionRange(long.value.length, long.value.length)
    document.dispatchEvent(new window.Event('selectionchange'))
    await keys.sets('Shift + F8', long, line, problems.at(-1))

    const field = keys.one('#cf-tab textarea')
    const start = field.value
    const from = start.indexOf('"course"')
    field.focus()
    field.setSelectionRange(from, from)
    const indent = () => field.value.split('\n')[1].search(/\S/)
    const width = indent()
    await keys.sets('indent:Tab', field, () => indent() > width, true)
    await keys.sets('indent:Shift + Tab', field, indent, width)
    await keys.check('indent:Escape', () => press(field, 'Escape'), () => {
      const taken = press(field, 'Tab').defaultPrevented
      if (taken) press(field, 'Shift + Tab')
      return taken
    }, false)
  },

  async 'form-wizard'(keys) {
    const root = keys.one('#fw-main')
    for (const input of keys.all('input, select, textarea', root)) {
      input.value = input.type === 'email' ? 'anna@edu.ua' : input.localName === 'select' ? input.options[0].value : 'CS-21'
      input.dispatchEvent(new window.InputEvent('input', { bubbles: true }))
    }
    const next = () => keys.all('.form-wizard-button', root).at(-1)
    next().click()
    await settle(20)
    next().click()
    await settle(20)
    const reached = keys.all('.form-wizard-step-trigger', root).filter(step => !step.disabled && step.getAttribute('aria-disabled') !== 'true')
    assert.equal(reached.length, 3, 'Every step was opened once')
    await rowKeys(keys, '', reached)
  },

  async 'tag-input'(keys) {
    const root = keys.one('um-tag-input')
    const input = keys.one('.tag-input-input', root)
    const tags = () => keys.all('.tag-input-remove', root)
    const count = () => tags().length
    const add = async (id, address) => {
      input.focus()
      input.value = address
      input.dispatchEvent(new window.InputEvent('input', { bubbles: true, data: 'a', inputType: 'insertText' }))
      const before = count()
      await keys.sets(id, input, count, before + 1)
    }
    await add('Enter', 'ivan@edu.ua')
    await add('Enter', 'olha@edu.ua')
    await keys.moves('ArrowLeft', input, tags().at(-1))
    await keys.moves('tag:ArrowLeft', tags().at(-1), tags().at(-2))
    await keys.moves('tag:ArrowRight', tags().at(-2), tags().at(-1))
    await keys.moves('tag:ArrowRight', tags().at(-1), input)
    const start = count()
    await keys.sets('Backspace', input, count, start - 1)
    await keys.sets('tag:Delete', tags().at(-1), count, start - 2)
    await keys.sets('tag:Backspace', tags().at(-1), count, start - 3)
  },

  'country-picker': catalogPickerKeys,
  'language-picker': catalogPickerKeys,
  'time-zone-picker': catalogPickerKeys,
  'currency-picker': catalogPickerKeys,

  async 'emoji-picker'(keys) {
    const host = keys.one('um-emoji-picker')
    const button = keys.one('.emoji-picker-trigger', host)
    const panel = keys.one('.emoji-picker-panel', host)
    await keys.sets('button:ArrowDown', button, () => isOpen(panel), true)
    await keys.sets('Escape', keys.one('.emoji-picker-search', panel), () => !isOpen(panel) && document.activeElement === button, true)
    await keys.sets('button:ArrowUp', button, () => isOpen(panel), true)
    const search = keys.one('.emoji-picker-search', panel)
    const cells = () => keys.all('.emoji-picker-cell', panel)
    await keys.sets('search:ArrowDown', search, () => document.activeElement.classList.contains('emoji-picker-cell'), true)
    const at = () => cells().indexOf(document.activeElement)
    const go = (id, expected) => keys.check(id, label => press(document.activeElement, label), at, expected)
    cells()[0].focus()
    await go('grid:ArrowRight', 1)
    await go('grid:ArrowLeft', 0)
    const columns = 8
    await go('grid:End', columns - 1)
    await go('grid:Home', 0)
    await go('grid:ArrowDown', columns)
    await go('grid:ArrowUp', 0)
    await go('grid:Ctrl + End', cells().length - 1)
    await go('grid:Ctrl + Home', 0)
    const tabs = keys.all('.emoji-picker-tab', panel)
    const opened = index => () => document.activeElement === tabs[index] && tabs[index].getAttribute('aria-selected')
    await keys.sets('category:ArrowRight', tabs[0], opened(1), 'true')
    await keys.sets('category:ArrowLeft', tabs[1], opened(0), 'true')
    await keys.sets('category:End', tabs[0], opened(tabs.length - 1), 'true')
    await keys.sets('category:Home', tabs.at(-1), opened(0), 'true')
    search.focus()
    search.value = 'heart'
    search.dispatchEvent(new window.InputEvent('input', { bubbles: true }))
    await settle()
    const found = cells()[0].getAttribute('aria-label')
    await keys.sets('search:Enter', search, () => !isOpen(panel) && button.textContent.includes(found), true)
  },

  async 'mention-field'(keys) {
    const field = keys.one('.mention-field-input')
    const popup = keys.one('.mention-field-popup')
    const options = () => keys.all('.mention-field-option', popup)
    const active = () => options().findIndex(option => option.id === field.getAttribute('aria-activedescendant'))
    const isExpanded = () => field.getAttribute('aria-expanded')
    const type = async () => {
      field.focus()
      // A mention that Escape dismissed stays closed until the text changes.
      for (const text of ['', '@']) {
        field.value = text
        field.setSelectionRange(text.length, text.length)
        field.dispatchEvent(new window.InputEvent('input', { bubbles: true, data: text, inputType: 'insertText' }))
        await settle(60)
      }
      assert.equal(isExpanded(), 'true', 'The suggestions are open')
    }
    await type()
    await keys.sets('ArrowDown', field, active, 1)
    await keys.sets('ArrowUp', field, active, 0)
    await keys.sets('Escape', field, () => `${isExpanded()} ${field.value}`, 'false @')
    for (const key of ['Enter', 'Tab']) {
      await type()
      await keys.sets(key, field, () => isExpanded() === 'false' && field.value.length > 2, true)
    }
    // The key selects the whole mention, then the browser deletes the selection.
    const mention = field.value.trimEnd()
    const chosen = () => field.value.slice(field.selectionStart, field.selectionEnd)
    for (const [key, caret] of [['Backspace', mention.length], ['Delete', 0]]) {
      field.setSelectionRange(caret, caret)
      await keys.sets(key, field, chosen, mention)
      assert.equal(press(field, 'x').defaultPrevented, false)
    }
  },

  async histogram(keys) { await zoomKeys(keys, keys.one('#hist-main .chart-cursor')); await seriesChartKeys(keys) },
  async 'live-chart'(keys) { await zoomKeys(keys, keys.one('#live-main .chart-cursor')); await seriesChartKeys(keys) },
  async 'interactive-chart'(keys) { await zoomKeys(keys, keys.one('#interactive-main .chart-cursor')); await seriesChartKeys(keys) },
  gauge: seriesChartKeys,
  async 'scatter-chart'(keys) { await zoomKeys(keys, keys.one('#scatter-main .chart-cursor'), true); await plotKeys(keys, scatterPath) },
  async 'chart-zoom'(keys) { await zoomKeys(keys, keys.one('#zoom-scatter .chart-cursor'), true); await plotKeys(keys, scatterPath) },
  'funnel-chart': keys => plotKeys(keys, funnelPath),
  'chart-export': keys => plotKeys(keys, funnelPath),
  async treemap(keys) {
    await zoomKeys(keys, keys.one('#treemap-main .chart-cursor'), true)
    await plotKeys(keys, [['ArrowRight', 3], ['ArrowRight', 6], ['ArrowDown', 7], ['ArrowUp', 6], ['ArrowLeft', 3], ['End', 7], ['Home', 0]])
  },

  async 'relative-time'(keys) {
    const time = keys.one('time.relative-time')
    time.focus()
    await settle()
    const hint = () => !time.parentElement.closest('[data-dismissed]')
    assert.ok(keys.one('[role="tooltip"]', time.parentElement).textContent, 'The time has an exact date')
    await keys.sets('Escape', time, hint, false)
    assert.equal(document.activeElement, time)
  },

  async 'reaction-bar'(keys) {
    const root = keys.one('#rb-main')
    root.reactions = [{ id: 'thumbs-up', count: 2, names: ['Olena', 'Taras'] }, { id: 'heart', count: 1, names: ['Iryna'] }]
      .map(item => ({ ...root.availableReactions.find(option => option.id === item.id), ...item }))
    await settle()
    await rowKeys(keys, '', keys.all('.reaction-chip, .reaction-bar-add', root), true)
    const add = keys.one('.reaction-bar-add', root)
    add.click()
    await settle()
    const options = keys.all('.reaction-picker-option', root)
    await rowKeys(keys, 'picker:', options, true)
    await keys.sets('picker:Escape', options[0], () => `${add.getAttribute('aria-expanded')} ${document.activeElement === add}`, 'false true')
    const chip = keys.one('.reaction-chip-wrapper:has([role="tooltip"]) .reaction-chip', root)
    chip.focus()
    await keys.sets('Escape', chip, () => chip.closest('.reaction-chip-wrapper').hasAttribute('data-dismissed'), true)
  },

  async 'org-chart'(keys) {
    const root = keys.one('um-org-chart')
    const person = name => keys.all('.org-chart-node', root).find(node => node.textContent.includes(name))
    const shown = () => keys.all('.org-chart-node', root).filter(node => node.getClientRects().length)
    const isExpanded = name => () => person(name).getAttribute('aria-expanded')
    await keys.moves('ArrowDown', shown()[0], shown()[1])
    await keys.moves('ArrowUp', shown()[1], shown()[0])
    await keys.sets('ArrowLeft', person('Taras Melnyk'), isExpanded('Taras Melnyk'), 'false')
    await keys.sets('ArrowRight', person('Taras Melnyk'), isExpanded('Taras Melnyk'), 'true')
    await keys.moves('ArrowRight', person('Taras Melnyk'), person('Iryna Bondar'))
    await keys.moves('ArrowLeft', person('Iryna Bondar'), person('Taras Melnyk'))
    await keys.moves('End', shown()[0], shown().at(-1))
    await keys.moves('Home', shown().at(-1), shown()[0])
    await keys.moves('A–Z', shown()[0], person('Maksym Savchenko'), 'm')
    const chosen = name => () => person(name).getAttribute('aria-selected')
    await keys.sets('Enter', person('Iryna Bondar'), chosen('Iryna Bondar'), 'true')
    await keys.sets('Space', person('Maksym Savchenko'), chosen('Maksym Savchenko'), 'true')
    press(person('Taras Melnyk'), 'ArrowLeft')
    await settle()
    await keys.sets('*', person('Taras Melnyk'), isExpanded('Taras Melnyk'), 'true')
  },

  async 'flow-diagram'(keys) {
    const root = keys.one('um-flow-diagram')
    const all = keys.all('.flow-diagram-node', root)
    const step = title => all.find(node => keys.one('.flow-diagram-node-label', node).textContent === title)
    await keys.moves('ArrowRight', step('Purchase request'), step('Department chair'))
    await keys.moves('ArrowLeft', step('Department chair'), step('Purchase request'))
    await keys.moves('ArrowDown', step('Legal review'), step('Budget control'))
    await keys.moves('ArrowUp', step('Budget control'), step('Legal review'))
    await keys.moves('End', all[0], all.at(-1))
    await keys.moves('Home', all.at(-1), all[0])
  },

  async 'json-viewer'(keys) {
    const root = keys.one('#demo-json-main')
    const nodes = () => keys.all('.json-viewer-node', root)
    const state = () => nodes()[0].getAttribute('aria-expanded')
    await keys.moves('ArrowDown', nodes()[0], nodes()[1])
    await keys.moves('ArrowUp', nodes()[1], nodes()[0])
    await keys.moves('ArrowRight', nodes()[0], nodes()[1])
    await keys.moves('ArrowLeft', nodes()[1], nodes()[0])
    await keys.moves('End', nodes()[0], nodes().at(-1))
    await keys.moves('Home', nodes().at(-1), nodes()[0])
    await keys.sets('ArrowLeft', nodes()[0], state, 'false')
    await keys.sets('ArrowRight', nodes()[0], state, 'true')
    await keys.sets('Enter', nodes()[0], state, 'false')
    await keys.sets('Space', nodes()[0], state, 'true')
    const inner = () => nodes().filter(node => node.getAttribute('aria-level') === '2' && node.hasAttribute('aria-expanded'))
    for (const node of inner()) if (node.getAttribute('aria-expanded') === 'true') press(node, 'ArrowLeft')
    await settle()
    await keys.sets('*', inner()[0], () => inner().every(node => node.getAttribute('aria-expanded') === 'true'), true)
    // Space belongs to the typed letters for a moment after them.
    await keys.moves('A–Z', nodes()[0], nodes()[2], 'v')
  },

  async 'comment-thread'(keys) {
    const root = keys.one('um-comment-thread')
    const comments = () => keys.all('.comment-thread-action[aria-label^="Reply"]', root).length
    const write = (field, text) => {
      field.focus()
      field.value = text
      field.dispatchEvent(new window.InputEvent('input', { bubbles: true }))
    }
    const field = keys.one('.comment-thread-input', root)
    const before = comments()
    write(field, 'See you on Monday')
    await keys.sets('Ctrl/Cmd + Enter', field, comments, before + 1)
    const reply = keys.one('.comment-thread-action[aria-label="Reply: Olena Kovalenko"]', root)
    reply.click()
    await settle()
    const answer = () => keys.all('.comment-thread-input', root).find(input => input.getAttribute('aria-label').includes('Olena Kovalenko'))
    await keys.sets('Escape', answer(), () => Boolean(answer()), false)
  },

  async 'seat-map'(keys) {
    const root = keys.one('um-seat-map')
    const seat = name => keys.one(`.seat-map-item[aria-label*=", ${name},"]`, root)
    const all = keys.all('.seat-map-item', root)
    await keys.moves('ArrowRight', seat('A1'), seat('A2'))
    await keys.moves('ArrowLeft', seat('A2'), seat('A1'))
    await keys.moves('ArrowDown', seat('A1'), seat('B1'))
    await keys.moves('ArrowUp', seat('B1'), seat('A1'))
    await keys.moves('End', all[0], all.at(-1))
    await keys.moves('Home', all.at(-1), all[0])
    const zoom = () => Number.parseInt(keys.one('.seat-map-zoom-label', root).textContent)
    await keys.sets('+', all[0], () => zoom() > 100, true)
    await keys.sets('-', all[0], zoom, 100)
    await keys.sets('=', all[0], () => zoom() > 100, true)
    await keys.sets('0', all[0], zoom, 100)
  },

  'event-calendar': keys => scheduleKeys(keys, {
    root: keys.one('#ec-main'),
    item: 'algebra@2026-09-15',
    walk: [
      ['ArrowDown', 'algebra@2026-09-15', 'seminar@2026-09-15'], ['ArrowUp', 'seminar@2026-09-15', 'algebra@2026-09-15'],
      ['ArrowRight', 'algebra@2026-09-15', 'hackathon@2026-09-16'], ['ArrowLeft', 'algebra@2026-09-15', 'conf@2026-09-14'],
      ['End', 'algebra@2026-09-15', 'hackathon@2026-09-15'], ['Home', 'algebra@2026-09-15', 'day:2026-09-15'],
    ],
    drops: [
      ['lifted:ArrowDown', '2026-09-15T09:30'], ['lifted:ArrowUp', '2026-09-15T09:00'],
      ['lifted:ArrowRight', '2026-09-16T09:00'], ['lifted:ArrowLeft', '2026-09-15T09:00'],
    ],
    resizes: [['lifted:Shift + ArrowDown', '09:00 AM–11:00 AM'], ['lifted:Shift + ArrowUp', '09:00 AM–10:30 AM']],
  }),

  timetable: keys => scheduleKeys(keys, {
    root: keys.one('#tt-main'),
    item: 'hist',
    walk: [
      ['ArrowDown', 'alg', 'phys'], ['ArrowUp', 'phys', 'alg'], ['ArrowRight', 'alg', 'prog'], ['ArrowLeft', 'prog', 'alg'],
      ['End', 'alg', 'phys'], ['Home', 'phys', 'alg'],
    ],
    drops: [
      ['lifted:ArrowDown', 'wed / p2'], ['lifted:ArrowUp', 'wed / p1'], ['lifted:ArrowRight', 'thu / p1'], ['lifted:ArrowLeft', 'wed / p1'],
    ],
  }),

  'gantt-chart': keys => scheduleKeys(keys, {
    root: keys.one('#gc-main'),
    item: 'slides',
    walk: [['ArrowDown', 'slides', 'review'], ['ArrowUp', 'slides', 'syllabus'], ['End', 'slides', 'launch'], ['Home', 'slides', 'syllabus']],
    drops: [
      ['lifted:ArrowRight', '2026-09-06..2026-09-11'], ['lifted:ArrowLeft', '2026-09-05..2026-09-10'],
      ['lifted:Shift + ArrowRight', '2026-09-05..2026-09-11'], ['lifted:Shift + ArrowLeft', '2026-09-05..2026-09-10'],
    ],
  }),

  'resource-planner': keys => scheduleKeys(keys, {
    root: keys.one('#rp-main'),
    item: 'al-3',
    walk: [
      ['ArrowRight', 'al-1', 'al-2'], ['ArrowLeft', 'al-2', 'al-1'], ['End', 'al-1', 'al-2'], ['Home', 'al-2', 'al-1'],
      ['ArrowDown', 'al-3', 'al-4'], ['ArrowUp', 'al-3', 'al-1'],
    ],
    drops: [
      ['lifted:ArrowDown', 'olena (2026-09-15T11:00)'], ['lifted:ArrowUp', 'lab-305 (2026-09-15T11:00)'],
      ['lifted:ArrowRight', 'lab-305 (2026-09-15T11:30)'], ['lifted:ArrowLeft', 'lab-305 (2026-09-15T11:00)'],
    ],
  }),

  async 'agenda-list'(keys) {
    const events = keys.all('#ag-main .agenda-list-item-btn')
    const day = event => event.getAttribute('aria-label').match(/\w+day, \w+ \d+/)[0]
    const days = [...new Set(events.map(day))]
    const [first, second] = days.map(name => events.filter(event => day(event) === name))
    await keys.moves('ArrowDown', first.at(-1), second[0])
    await keys.moves('ArrowUp', second[0], first.at(-1))
    await keys.moves('ArrowRight', first[0], second[0])
    await keys.moves('ArrowLeft', second[0], first[0])
    await keys.moves('End', second[0], second.at(-1))
    await keys.moves('Home', second.at(-1), second[0])
  },

  async 'app-frame'(keys) {
    await rowKeys(keys, '', keys.all('#demo-app-frame .bottom-nav-item'))
    const button = keys.one('#demo-app-frame .app-frame-menu-toggle')
    const close = keys.one('#demo-app-frame .app-frame-drawer-close')
    setPhoneWidth(true)
    button.focus()
    button.click()
    await settle()
    const last = keys.all('.nav-link', close.closest('.app-frame-sidebar')).at(-1)
    await keys.moves('menu:Tab', last, close)
    await keys.moves('menu:Shift + Tab', close, last)
    await keys.sets('menu:Escape', close, () => `${button.getAttribute('aria-expanded')} ${document.activeElement === button}`, 'false true')
  },

  'bottom-nav': keys => rowKeys(keys, '', keys.all('#demo-bottom-nav .bottom-nav-item'), true),

  async 'tab-bar'(keys) {
    const root = keys.one('#demo-tab-bar')
    const list = keys.one('.tab-bar-list', root)
    // Without a layout every tab is as wide as the bar. Here four of them fit, the limit of this example.
    const box = list.getBoundingClientRect()
    list.getBoundingClientRect = () => ({ ...box, width: 900, right: 900 })
    root.setAttribute('max-visible', '5')
    await settle()
    const tabs = () => keys.all('.tab-bar-tab', root).filter(tab => tab.getClientRects().length)
    const names = () => tabs().map(tab => tab.dataset.value).join()
    const open = () => document.activeElement.getAttribute('aria-selected') === 'true' && document.activeElement.dataset.value
    const [first, second] = names().split(',')
    const last = names().split(',').at(-1)
    await keys.sets('ArrowRight', tabs()[0], open, second)
    await keys.sets('ArrowLeft', tabs()[1], open, first)
    await keys.sets('End', tabs()[0], open, last)
    await keys.sets('Home', tabs().at(-1), open, first)
    const order = names().split(',')
    press(tabs()[0], 'ArrowRight')
    await settle()
    const moved = [order[0], order[2], order[1], ...order.slice(3)].join()
    await keys.sets('Alt + ArrowRight', tabs()[1], names, moved)
    await keys.sets('Alt + ArrowLeft', tabs()[2], names, order.join())
    const has = value => () => keys.all('.tab-bar-tab', root).some(tab => tab.dataset.value === value)
    await keys.sets('Delete', tabs()[1], has(order[1]), false)
    await keys.sets('Backspace', tabs()[1], has(order[2]), false)

    root.setAttribute('max-visible', '2')
    await settle()
    const button = keys.one('.tab-bar-more-trigger', root)
    const items = () => keys.all('.tab-bar-more-item', root).filter(item => item.getClientRects().length)
    const isExpanded = () => button.getAttribute('aria-expanded')
    await keys.sets('button:ArrowDown', button, () => `${isExpanded()} ${document.activeElement === items()[0]}`, 'true true')
    await keys.moves('menu:ArrowDown', items()[0], items()[1])
    await keys.moves('menu:ArrowUp', items()[1], items()[0])
    await keys.moves('menu:End', items()[0], items().at(-1))
    await keys.moves('menu:Home', items().at(-1), items()[0])
    await keys.sets('menu:Escape', items()[0], () => `${isExpanded()} ${document.activeElement === button}`, 'false true')
    await keys.sets('button:ArrowUp', button, () => `${isExpanded()} ${document.activeElement === items().at(-1)}`, 'true true')
    await keys.sets('menu:Tab', items()[0], isExpanded, 'false')
    for (const key of ['Delete', 'Backspace']) {
      if (isExpanded() !== 'true') button.click()
      await settle()
      const item = items().at(-1)
      await keys.sets(`menu:${key}`, item, has(item.dataset.value), false)
    }
  },

  async 'mega-menu'(keys) {
    const root = keys.one('#demo-mega-menu')
    const bar = keys.all('.mega-menu-trigger, .mega-menu-top-link', root)
    await rowKeys(keys, '', bar, true)
    const isExpanded = item => () => item.getAttribute('aria-expanded')
    await keys.sets('ArrowDown', bar[0], () => `${isExpanded(bar[0])()} ${document.activeElement.classList.contains('mega-menu-link')}`, 'true true')
    await keys.sets('Escape', document.activeElement, () => `${isExpanded(bar[0])()} ${document.activeElement === bar[0]}`, 'false true')
    bar[0].click()
    await settle()
    await keys.sets('ArrowRight', bar[0], isExpanded(bar[1]), 'true')
  },

  async 'account-switcher'(keys) {
    const root = keys.one('#demo-account-switcher')
    const button = keys.one('.account-switcher-trigger', root)
    const search = keys.one('.account-switcher-search', root)
    const isExpanded = () => button.getAttribute('aria-expanded')
    await keys.sets('button:ArrowDown', button, isExpanded, 'true')
    await keys.sets('Escape', search, () => `${isExpanded()} ${document.activeElement === button}`, 'false true')
    await keys.sets('button:ArrowUp', button, isExpanded, 'true')
    const items = keys.all('.account-switcher-option, .account-switcher-action', root)
    await keys.moves('search:ArrowDown', search, items[0])
    await keys.moves('list:ArrowDown', items[0], items[1])
    await keys.moves('list:ArrowUp', items[1], items[0])
    await keys.moves('list:End', items[0], items.at(-1))
    await keys.moves('list:ArrowUp', items.at(-1), items.at(-2))
    const first = () => [search, items[0]].includes(document.activeElement)
    await keys.sets('list:Home', items.at(-1), first, true)
  },

  async 'help-panel'(keys) {
    const root = keys.one('#demo-help-panel')
    const search = keys.one('.help-panel-search', root)
    await keys.sets('Escape', search, () => search.isConnected && search.getClientRects().length > 0, false)
  },

  async 'notification-center'(keys) {
    const button = keys.one('.notification-center-trigger')
    button.focus()
    button.click()
    await settle()
    const tabs = keys.all('.notification-center-tab')
    const open = index => () => document.activeElement === tabs[index] && tabs[index].getAttribute('aria-selected')
    await keys.sets('ArrowRight', tabs[0], open(1), 'true')
    await keys.sets('ArrowLeft', tabs[1], open(0), 'true')
    await keys.sets('End', tabs[0], open(1), 'true')
    await keys.sets('Home', tabs[1], open(0), 'true')
    await keys.sets('Escape', tabs[0], () => `${button.getAttribute('aria-expanded')} ${document.activeElement === button}`, 'false true')
  },

  async 'selection-bar'(keys) {
    keys.one('#sb-add').click()
    await settle()
    const shown = () => Number(keys.one('#sb-web').getAttribute('count')) > 0
    await keys.sets('Escape', keys.one('#sb-add'), shown, false)
  },

  async 'confirm-popover'(keys) {
    const button = keys.one('#cp-web .showcase__trigger')
    button.focus()
    button.click()
    await settle()
    const [cancel, confirm] = [keys.one('.confirm-popover-cancel'), keys.one('.confirm-popover-confirm')]
    await keys.moves('Tab', confirm, cancel)
    await keys.moves('Shift + Tab', cancel, confirm)
    await keys.sets('Escape', cancel, () => `${button.getAttribute('aria-expanded')} ${document.activeElement === button}`, 'false true')
  },

  async 'swipe-actions'(keys) {
    const root = keys.one('.swipe-actions')
    const button = keys.one('.swipe-actions-menu-trigger', root)
    const menu = keys.one('.swipe-actions-menu', root)
    await keys.sets('button:ArrowDown', button, () => isOpen(menu), true)
    press(document.activeElement, 'Escape')
    await settle()
    await keys.sets('button:ArrowUp', button, () => isOpen(menu), true)
    press(document.activeElement, 'Escape')
    await settle()
    await menuKeys(keys, { button, menu })
    const host = keys.one('#sa-web')
    const ran = []
    host.addEventListener('um-action', event => ran.push(event.detail))
    for (const [index, key] of ['Enter', 'Space'].entries()) {
      if (!isOpen(menu)) button.click()
      await settle()
      await keys.sets(`menu:${key}`, keys.one('[role="menuitem"]', menu), () => ran.length > index && !isOpen(menu), true)
    }
    const surface = keys.one('.swipe-actions-surface', root)
    for (const [type, clientX] of [['pointerdown', 200], ['pointermove', 150], ['pointermove', 60], ['pointerup', 60]]) {
      const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX, clientY: 10 })
      Object.defineProperties(event, { pointerId: { value: 1 }, pointerType: { value: 'touch' }, isPrimary: { value: true } })
      surface.dispatchEvent(event)
    }
    await settle()
    await keys.sets('swiped:Escape', button, () => root.dataset.revealed, 'none')
  },

  async 'shortcut-sheet'(keys) {
    const opener = keys.one('#ss-open')
    const dialog = keys.one('dialog.shortcut-sheet')
    await keys.sets('?', opener, () => dialog.open, true)
    await trapsTab(keys, dialog)
    await keys.check('Escape', () => escapeDialog(dialog, keys.one('.modal-close-btn', dialog)), () => !dialog.open && document.activeElement === opener, true)
  },

  async 'session-warning'(keys) {
    keys.one('#sw-open').click()
    await settle()
    const dialog = keys.one('dialog.session-warning')
    const [first] = await trapsTab(keys, dialog)
    escapeDialog(dialog, first)
    await settle()
    assert.equal(dialog.open, true, 'Escape leaves the choice to the person')
  },

  async 'cookie-consent'(keys) {
    keys.one('#cc-open').click()
    await settle()
    const dialog = keys.one('dialog.cookie-consent')
    const [first] = await trapsTab(keys, dialog)
    await keys.check('Escape', () => escapeDialog(dialog, first), () => dialog.open, false)
  },

  async locale(keys) {
    const root = keys.one('[data-own-text]')
    const pages = keys.all('.pagination-item', root)
    const open = () => keys.one('.pagination-item[aria-current="page"]', root).textContent.trim()
    const page = name => pages.find(item => item.textContent.trim() === name)
    const numbers = pages.map(item => item.textContent.trim()).filter(name => /^\d+$/.test(name))
    const start = open()
    const next = String(Number(start) + 1)
    await keys.sets('pages:ArrowRight', page(start), open, next)
    await keys.sets('pages:ArrowLeft', page(next), open, start)
    await keys.sets('pages:End', page(start), open, numbers.at(-1))
    await keys.sets('pages:Home', page(numbers.at(-1)), open, '1')
    await dateSegments(keys, root, 'date:')
  },

  async 'testing-helpers'(keys) {
    await tabKeys(keys, 'tabs:')
    await calendarKeys(keys, keys.one('.calendar-day[tabindex="0"]'), 'calendar:', [
      'ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'End', 'Home', 'PageDown', 'PageUp', 'Shift + PageDown', 'Shift + PageUp',
    ])
  },
}

/** Runs the proof of one component on its mounted preview and returns the ids of the keys it proved. */
export async function proveKeyboard(slug, root) {
  const keys = new Keys(root)
  await keyboardProofs[slug]?.(keys)
  return keys.proven
}

const plainKeys = ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown', 'Enter', 'Space', 'Escape', 'Backspace', 'Delete', '*', '+', '-', '0', 'F4', 'C', 'F', 'J', 'K', 'L', 'M']
const combinedKeys = [
  'Ctrl/Cmd + A', 'Ctrl/Cmd + K', 'Ctrl + Home', 'Ctrl + End', 'Alt + ArrowDown', 'Alt + ArrowUp',
  'Shift + ArrowDown', 'Shift + ArrowUp', 'Shift + Home', 'Shift + End', 'Shift + PageUp', 'Shift + PageDown',
]

/**
 * Presses every key on every kind of control, before and after the buttons of the preview are pressed, and returns
 * the keys the component took from the browser. A key that only moves focus without that is a native one.
 */
export async function findHandledKeys(root) {
  const handled = new Set()
  const seen = new Set()
  const scan = async () => {
    for (const control of root.querySelectorAll('button, input, select, textarea, a[href], summary, [tabindex]')) {
      // Look-alike controls are tried once. A name of its own or a container with a role can mean other keys.
      const name = /\d/.test(control.id) ? '' : control.id
      const kind = [control.localName, control.className, control.getAttribute('role'), Boolean(control.closest('[data-lifted]')), name, control.parentElement?.getAttribute('role')].join('.')
      if (seen.has(kind) || !control.isConnected) continue
      seen.add(kind)
      for (const label of [...plainKeys, ...combinedKeys]) {
        if (!control.isConnected) break
        if (press(control, label).defaultPrevented) handled.add(label)
        await Promise.resolve()
      }
    }
  }
  await scan()
  for (const button of [...root.querySelectorAll('button')].slice(0, 12)) {
    if (!button.isConnected || button.closest('[hidden]')) continue
    button.click()
    await settle(0)
    await scan()
  }
  return handled
}
