import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { chooseMenuItem, closeDialog, dismissToast, fillField, openDialog } from '../src/testing.js'
import { click, pressKey, settle } from '../src/testing-user.js'
import { prepareParityPage, type HtmlParityHarness } from './html-parity.js'
import { trackPageResources } from './page-resources.js'

interface Overlay {
  /** The documented example, when it has another name. */
  example?: string
  open: (container: HTMLElement, flush: Flush) => unknown
  /** `turn` lets a check close the overlay in more than one way. */
  close: (container: HTMLElement, flush: Flush, turn: number) => unknown
}
type Flush = () => void | Promise<void>

const button = (container: HTMLElement, text: string) =>
  [...container.querySelectorAll<HTMLElement>('button, [aria-expanded]')].find(node => node.textContent?.trim() === text)!
const press = (container: HTMLElement, text: string) => click(button(container, text), text)
const escape = () => pressKey(document.activeElement ?? document.body, 'Escape')

/** Starts a wait of the component without its length: 100 real waits would take a minute. */
function withoutDelay(action: () => void) {
  const start = globalThis.setTimeout
  const timers = vi.spyOn(globalThis, 'setTimeout').mockImplementation(((handler: () => void) => start(handler)) as typeof setTimeout)
  try { action() } finally { timers.mockRestore() }
}

/** Every documented component that opens something above the page. */
const overlays: Record<string, Overlay> = {
  modal: {
    open: (container, flush) => openDialog(container, 'Open modal', { flush }),
    close: (container, flush, turn) => closeDialog(container, { method: turn % 2 ? 'button' : 'escape', flush }),
  },
  drawer: {
    open: (container, flush) => openDialog(container, 'Open drawer', { flush }),
    close: (container, flush, turn) => closeDialog(container, { method: turn % 2 ? 'button' : 'escape', flush }),
  },
  'alert-dialog': {
    open: (container, flush) => openDialog(container, 'Review removal', { flush }),
    close: (container, flush, turn) => closeDialog(container, { button: turn % 2 ? 'Keep draft' : 'Remove draft', flush }),
  },
  'command-palette': {
    open: (container, flush) => openDialog(container, 'Search commands', { flush }),
    close: (container, flush) => closeDialog(container, { method: 'escape', flush }),
  },
  popover: {
    open: container => press(container, 'Course details'),
    close: container => press(container, 'Course details'),
  },
  dropdown: {
    open: container => press(container, 'Course actions'),
    close: (container, flush, turn) => turn % 2 ? press(container, 'Course actions') : chooseMenuItem(container, 'View course', { flush }),
  },
  tooltip: {
    open: container => button(container, 'Export roster').focus(),
    close: container => button(container, 'Export roster').blur(),
  },
  'hover-card': {
    open: container => withoutDelay(() => container.querySelector('a')!.focus()),
    close: (container, _flush, turn) => {
      if (turn % 2) escape()
      withoutDelay(() => container.querySelector('a')!.blur())
    },
  },
  'context-menu': {
    open: container => container.querySelector('a')!.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, composed: true, button: 2, clientX: 20, clientY: 20 })),
    close: escape,
  },
  menubar: {
    open: container => click(container.querySelector('.menubar-item')!, 'The first menu'),
    close: escape,
  },
  // Not only the pointer: F4 and Escape are how a person without a mouse uses the calendar.
  'date-picker-keyboard': {
    example: 'date-picker',
    open: container => {
      const field = container.querySelector<HTMLElement>('.date-picker-input, .date-input-segment')!
      field.focus()
      pressKey(field, 'F4')
    },
    close: container => {
      escape()
      expect(container.contains(document.activeElement), 'the focus stays in the date picker').toBe(true)
    },
  },
  'date-picker': {
    open: container => click(container.querySelector('.date-picker-selector-button')!, 'Open calendar'),
    // The adapters open on this month or on the month of the first allowed day; both show 1 October.
    close: (container, _flush, turn) => turn % 2 ? escape() : click(container.querySelector('[data-date="2026-10-01"], [aria-label="2026-10-01"]')!, '1 October'),
  },
  'rich-select': {
    open: container => click(container.querySelector('.catalog-picker-trigger')!, 'Course teacher'),
    close: (container, _flush, turn) => turn % 2 ? escape() : click(container.querySelector('[role="option"]')!, 'Olena Kovalenko'),
  },
  autocomplete: {
    open: (container, flush) => fillField(container, 'ky', { flush }),
    close: escape,
  },
  'multi-autocomplete': {
    open: (container, flush) => fillField(container, 'ky', { flush }),
    close: escape,
  },
  'tree-select': {
    open: container => click(container.querySelector('.tree-select-trigger')!, 'The tree select'),
    close: escape,
  },
  'phone-field': {
    open: container => click(container.querySelector('.phone-field-country')!, 'The country'),
    close: escape,
  },
  kanban: {
    open: container => click(container.querySelector('.kanban-control[aria-haspopup="menu"]')!, 'The menu of a card'),
    close: escape,
  },
  'product-tour': {
    open: container => press(container, 'Show me around'),
    close: escape,
  },
  'feature-hint': {
    open: container => press(container, 'Export grades'),
    close: escape,
  },
  toaster: {
    open: container => press(container, 'Save'),
    close: (container, flush) => dismissToast(container, 'Saved', { flush }),
  },
  'image-gallery': {
    open: container => click(container.querySelector('.image-gallery-thumb')!, 'The picture'),
    close: (container, flush, turn) => turn % 2 ? closeDialog(container, { method: 'escape', flush }) : click(container.querySelector('.image-gallery-close')!, 'Close'),
  },
  'shortcut-sheet': {
    open: () => pressKey(document.body, '?'),
    close: (container, flush, turn) => closeDialog(container, { method: turn % 2 ? 'button' : 'escape', flush }),
  },
  'gantt-chart': {
    open: container => click(container.querySelector('.gantt-menu-btn')!, 'The menu of a task'),
    close: escape,
  },
  'resource-planner': {
    open: container => click(container.querySelector('.planner-menu-btn')!, 'The menu of an allocation'),
    close: escape,
  },
  ...Object.fromEntries(['country-picker', 'currency-picker', 'language-picker', 'time-zone-picker'].map(name => [name, {
    open: container => click(container.querySelector('.catalog-picker-trigger')!, 'The picker'),
    close: escape,
  } satisfies Overlay])),
  timetable: {
    open: container => click(container.querySelector('.timetable-menu-btn')!, 'The menu of a lesson'),
    close: escape,
  },
}

/** The examples of these cannot open the overlay a second time. */
const openedOnce: Record<string, string> = {
  'cookie-consent': 'asks once, until the application forgets the choice',
  'event-calendar': 'has a menu only for a day with more events than fit',
  'session-warning': 'is opened by the application when the session ends soon',
}

const htmlDirectory = resolve(import.meta.dirname, 'html-parity')

/** The documented examples that render a dialog or a popover. `toast` only shows the region that `toaster` fills. */
const documentedOverlays = () => readdirSync(htmlDirectory)
  .filter(file => file.endsWith('.html') && file !== 'toast.html' && /<dialog|popover="/.test(readFileSync(resolve(htmlDirectory, file), 'utf8')))
  .map(file => file.slice(0, -'.html'.length))

/** What is open now. A check that never opens its overlay would find no leak either. */
const openOverlays = () => [...document.querySelectorAll('dialog, [popover], .toast')].filter(element =>
  element.matches('.toast-region') ? false : element.matches('.toast') || element.hasAttribute('open') || element.matches(':popover-open'))

/** Opens and closes every overlay 100 times and compares what the page holds before and after. */
export function overlayMemoryContract<Module>(
  adapter: string,
  cases: Record<string, unknown>,
  mount: (example: Module) => HtmlParityHarness | Promise<HtmlParityHarness>,
) {
  describe(`${adapter} overlays opened and closed 100 times`, () => {
    let page: ReturnType<typeof trackPageResources>
    let mounted: HtmlParityHarness | undefined

    beforeEach(() => prepareParityPage())
    // jsdom has no layout, and a tour skips an element without a size.
    beforeEach(() => {
      const size = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(10, 10, 100, 40))
      return () => size.mockRestore()
    })
    beforeEach(() => { page = trackPageResources() })
    afterEach(async () => {
      await mounted?.destroy()
      mounted = undefined
      page.stop()
    })

    it('includes every documented overlay', () => {
      expect(documentedOverlays().filter(name => !overlays[name] && !openedOnce[name]), 'add these to `overlays` in overlay-memory-contract.ts').toEqual([])
    })

    it.each(Object.entries(overlays))('%s leaves nothing behind', async (name, { example = name, open, close }) => {
      const show = async () => {
        mounted = await mount(cases[example] as Module)
        await mounted.flush()
        return mounted
      }
      const cycle = async ({ container, flush }: HtmlParityHarness, times: number) => {
        for (let turn = 0; turn < times; turn++) {
          await open(container, flush)
          await settle(flush)
          await vi.waitFor(() => expect(openOverlays(), 'the overlay opens').not.toEqual([]), { interval: 1 })
          await close(container, flush, turn)
          await settle(flush)
          await vi.waitFor(() => expect(openOverlays(), 'the overlay closes').toEqual([]), { interval: 1 })
          // A person needs more than one turn of the event loop for this, and Remix counts the updates in one turn.
          await new Promise(done => setTimeout(done))
          // Nothing is drawn here, so no animation ends by itself.
          for (const ripple of document.querySelectorAll('.ripple')) ripple.dispatchEvent(new Event('animationend'))
        }
      }
      // A component may look at the focus again in the next frame.
      const rest = async () => {
        for (let frame = 0; frame < 2; frame++) await new Promise(requestAnimationFrame)
        return page.read()
      }
      const leavePage = async (view: HtmlParityHarness) => {
        await view.destroy()
        mounted = undefined
        document.body.replaceChildren()
        await settle()
      }

      // A framework sets some things up once, on the first use.
      const first = await show()
      await cycle(first, 2)
      await leavePage(first)
      const empty = await rest()

      const view = await show()
      await cycle(view, 2)
      const before = await rest()
      await cycle(view, 100)
      expect(await rest(), 'after 100 more times').toEqual(before)

      await leavePage(view)
      expect(await rest(), 'after the component left the page').toEqual(empty)
      // The country list of PhoneField alone takes 4 seconds on a busy computer.
    }, 30_000)
  })
}
