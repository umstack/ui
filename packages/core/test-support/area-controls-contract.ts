import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ContextMenuItem, ContextMenuOptions } from '../src/context-menu.js'
import type { HoverCardOptions } from '../src/hover-card.js'
import type { MenubarItem, MenubarOptions } from '../src/menubar.js'
import type { RangeSliderOptions } from '../src/range-slider.js'
import type { SplitterOptions } from '../src/splitter.js'
import { mockPopover } from './popover.js'
import { renderOnServer } from './server-render.js'

export interface AreaTestView {
  container: HTMLElement
  update: (props: object) => Promise<void>
  flush: () => Promise<void>
  destroy: () => void | Promise<void>
}

type Mount<Options> = (props: Options, parent?: HTMLElement) => Promise<AreaTestView>

/** Each adapter puts the same content into the slots. */
export interface AreaMounts {
  /** `start` is `<a href="#files">Files</a>`, `end` is `<p>Editor</p>`. */
  Splitter: Mount<SplitterOptions>
  /** The trigger is `<a href="#olena">Olena</a>`, `content` is `<button type="button">Write</button>`. */
  HoverCard: Mount<HoverCardOptions>
  /** The area is `<button type="button" data-row="7">Report</button><input />`. */
  ContextMenu: Mount<ContextMenuOptions>
  RangeSlider: Mount<RangeSliderOptions>
  Menubar: Mount<MenubarOptions>
}

function pointer(type: string, target: Element, init: PointerEventInit = {}) {
  const event = new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, pointerId: 1, isPrimary: true, pointerType: 'mouse', ...init })
  target.dispatchEvent(event)
  return event
}
/** jsdom has no layout. */
function place(element: Element, left: number, top: number, width: number, height: number) {
  element.getBoundingClientRect = () => new DOMRect(left, top, width, height)
}

/** The same behavior of Splitter, HoverCard, ContextMenu, RangeSlider, and Menubar in all seven adapters. */
export function areaControlsContract(adapter: string, mounts: AreaMounts, { controlledRange = true }: { controlledRange?: boolean } = {}) {
  let view: AreaTestView | undefined
  let restore: () => void
  beforeEach(() => { restore = mockPopover() })
  afterEach(async () => {
    await view?.destroy()
    view = undefined
    document.body.replaceChildren()
    document.dir = ''
    vi.useRealTimers()
    restore()
  })
  const one = <E extends HTMLElement>(selector: string) => view!.container.querySelector<E>(selector)!
  const key = async (name: string, init: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, composed: true, ...init })
    document.activeElement!.dispatchEvent(event)
    await view!.flush()
    return event
  }

  describe(`${adapter} Splitter`, () => {
    const setup = async (props: SplitterOptions = {}) => {
      view = await mounts.Splitter({ label: 'Size of the file list', ...props })
      await view.flush()
      place(one('.splitter'), 0, 0, 410, 210)
      place(one('.splitter-handle'), 200, 0, 10, 10)
    }
    const handle = () => one('.splitter-handle')
    const now = () => Number(handle().getAttribute('aria-valuenow'))
    const drag = async (from: [number, number], to: [number, number], init: PointerEventInit = {}) => {
      pointer('pointerdown', handle(), { ...init, clientX: from[0], clientY: from[1] })
      pointer('pointermove', handle(), { ...init, clientX: to[0], clientY: to[1] })
      pointer('pointerup', handle(), { ...init, clientX: to[0], clientY: to[1] })
      await view!.flush()
    }

    it('keeps the content of both panels and names the border between them', async () => {
      await setup({ defaultSize: 30 })
      expect(one('.splitter-start a').textContent).toBe('Files')
      expect(one('.splitter-end p').textContent).toBe('Editor')
      expect(handle().getAttribute('role')).toBe('separator')
      expect(handle().getAttribute('aria-label')).toBe('Size of the file list')
      expect(handle().getAttribute('aria-orientation')).toBe('vertical')
      expect(document.getElementById(handle().getAttribute('aria-controls')!)).toBe(one('.splitter-start'))
      expect([handle().getAttribute('aria-valuemin'), now(), handle().getAttribute('aria-valuemax')]).toEqual(['10', 30, '90'])
      expect(one('.splitter').style.getPropertyValue('--splitter-size')).toBe('30')
    })

    it('moves with the arrow keys inside its limits, and reports each size', async () => {
      const onSizeChange = vi.fn()
      const onSizeCommit = vi.fn()
      await setup({ minSize: 20, maxSize: 60, step: 10, onSizeChange, onSizeCommit })
      handle().focus()
      await key('ArrowRight')
      expect(now()).toBe(60)
      expect((await key('ArrowRight')).defaultPrevented).toBe(true)
      await key('Home')
      expect(now()).toBe(20)
      await key('ArrowDown')
      expect(now()).toBe(20)
      expect(onSizeChange.mock.calls).toEqual([[60], [20]])
      expect(onSizeCommit.mock.calls).toEqual([[60], [20]])
    })

    it('follows the reading direction', async () => {
      document.dir = 'rtl'
      document.body.style.direction = 'rtl'
      await setup()
      handle().focus()
      await key('ArrowLeft')
      expect(now()).toBe(55)
      await drag([200, 0], [160, 0])
      expect(now()).toBe(65)
      document.body.style.direction = ''
    })

    it('follows the pointer, and saves the size once at the end of the drag', async () => {
      const onSizeCommit = vi.fn()
      await setup({ onSizeCommit })
      await drag([205, 5], [285, 5])
      expect(now()).toBe(70)
      expect(onSizeCommit.mock.calls).toEqual([[70]])
      expect(one('.splitter').hasAttribute('data-dragging')).toBe(false)
      await view!.update({ orientation: 'vertical' })
      await drag([0, 100], [0, 60])
      expect(now()).toBe(50)
    })

    it('needs no drag: a press goes on to the next size', async () => {
      await setup({ minSize: 20, maxSize: 80 })
      const press = () => drag([200, 0], [201, 0])
      await press()
      expect(now()).toBe(80)
      await press()
      expect(now()).toBe(20)
      await press()
      expect(now()).toBe(50)
    })

    it('closes a collapsible panel, takes its links out of the Tab order, and opens it at the old size', async () => {
      await setup({ collapsible: true, defaultSize: 40 })
      handle().focus()
      await key('Enter')
      expect(now()).toBe(0)
      expect(one('.splitter-start').hasAttribute('inert')).toBe(true)
      expect(one('.splitter').dataset.collapsed).toBe('true')
      await key('Enter')
      expect(now()).toBe(40)
      expect(one('.splitter-start').hasAttribute('inert')).toBe(false)
      await key('Home')
      expect(now()).toBe(0)
      await key('ArrowRight')
      expect(now()).toBe(10)
    })

    it('shows the size of its owner, and does nothing when it is disabled', async () => {
      const onSizeChange = vi.fn()
      await setup({ size: 40, onSizeChange })
      handle().focus()
      await key('ArrowRight')
      expect(onSizeChange).toHaveBeenCalledWith(45)
      expect(now()).toBe(40)
      await view!.update({ size: 45 })
      expect(now()).toBe(45)
      await view!.update({ disabled: true })
      expect(handle().hasAttribute('tabindex')).toBe(false)
      onSizeChange.mockClear()
      await drag([200, 0], [280, 0])
      expect(onSizeChange).not.toHaveBeenCalled()
    })
  })

  describe(`${adapter} HoverCard`, () => {
    const setup = async (props: HoverCardOptions = {}) => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      view = await mounts.HoverCard({ label: 'About Olena', ...props })
      await view.flush()
    }
    const root = () => one('.hover-card')
    const link = () => one<HTMLAnchorElement>('.hover-card-trigger a')
    const isOpen = () => one('.hover-card-panel').matches(':popover-open')
    const wait = async (time: number) => {
      vi.advanceTimersByTime(time)
      await view!.flush()
    }

    it('opens after a rest of the pointer, stays open inside the card, and closes later', async () => {
      const onOpenChange = vi.fn()
      await setup({ onOpenChange })
      expect(isOpen()).toBe(false)
      expect(one('.hover-card-panel button').textContent).toBe('Write')
      pointer('pointerenter', root())
      await wait(499)
      expect(isOpen()).toBe(false)
      await wait(1)
      expect(isOpen()).toBe(true)
      const panel = one('.hover-card-panel')
      expect([panel.getAttribute('role'), panel.getAttribute('aria-label')]).toEqual(['group', 'About Olena'])
      expect(link().getAttribute('aria-details')).toBe(panel.id)
      pointer('pointerleave', root())
      await wait(200)
      pointer('pointerenter', root())
      await wait(1000)
      expect(isOpen()).toBe(true)
      pointer('pointerleave', root())
      await wait(250)
      expect(isOpen()).toBe(false)
      expect(onOpenChange.mock.calls).toEqual([[true], [false]])
    })

    it('leaves a finger and a press on the link alone', async () => {
      await setup()
      pointer('pointerenter', root(), { pointerType: 'touch' })
      await wait(1000)
      expect(isOpen()).toBe(false)
      pointer('pointerenter', root())
      await wait(300)
      pointer('pointerdown', link())
      await wait(1000)
      expect(isOpen()).toBe(false)
    })

    it('opens for the keyboard, and Escape closes it and returns to the link', async () => {
      await setup()
      link().focus()
      await wait(500)
      expect(isOpen()).toBe(true)
      one('.hover-card-panel button').focus()
      await wait(1000)
      expect(isOpen()).toBe(true)
      expect((await key('Escape')).defaultPrevented).toBe(true)
      expect(isOpen()).toBe(false)
      expect(document.activeElement).toBe(link())
      await wait(1000)
      expect(isOpen()).toBe(false)
    })

    it('is open when its owner says so, and never when it is disabled', async () => {
      await setup({ open: true })
      expect(isOpen()).toBe(true)
      pointer('pointerleave', root())
      await wait(1000)
      expect(isOpen()).toBe(true)
      await view!.update({ open: false })
      expect(isOpen()).toBe(false)
      await view!.update({ open: true, disabled: true })
      expect(isOpen()).toBe(false)
      expect(link().hasAttribute('aria-details')).toBe(false)
    })
  })

  describe(`${adapter} ContextMenu`, () => {
    const items: ContextMenuItem[] = [
      { key: 'open', label: 'Open', icon: '📂', shortcut: 'Enter' },
      { key: 'move', label: 'Move to', items: [{ key: 'archive', label: 'Archive' }, { key: 'trash', label: 'Trash' }] },
      { key: 'locked', label: 'Rename', disabled: true },
      { key: 'star', label: 'Star', checked: true },
      { key: 'delete', label: 'Delete', danger: true, separator: true },
    ]
    const setup = async (props: Partial<ContextMenuOptions> = {}) => {
      view = await mounts.ContextMenu({ items, label: 'Actions with the report', ...props })
      await view.flush()
    }
    const row = () => one('[data-row]')
    const popup = () => one('.context-menu-popup')
    const isOpen = () => popup().matches(':popover-open')
    const item = (name: string) => one(`[data-key="${name}"]`)
    const rightClick = async (target: Element, init: MouseEventInit = {}) => {
      const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, composed: true, button: 2, clientX: 40, clientY: 60, ...init })
      target.dispatchEvent(event)
      await view!.flush()
      return event
    }

    it('opens at the pointer with a right click, and tells what was pressed', async () => {
      const onAction = vi.fn()
      const onOpenChange = vi.fn()
      await setup({ onAction, onOpenChange })
      row().focus()
      expect((await rightClick(row())).defaultPrevented).toBe(true)
      expect(isOpen()).toBe(true)
      expect([popup().getAttribute('role'), popup().getAttribute('aria-label')]).toEqual(['menu', 'Actions with the report'])
      expect(popup().contains(document.activeElement)).toBe(true)
      expect(item('star').getAttribute('role')).toBe('menuitemcheckbox')
      expect(item('star').getAttribute('aria-checked')).toBe('true')
      item('delete').click()
      await view!.flush()
      expect(onAction.mock.calls).toEqual([[{ key: 'delete', target: row() }]])
      expect(isOpen()).toBe(false)
      expect(document.activeElement).toBe(row())
      expect(onOpenChange.mock.calls).toEqual([[true], [false]])
    })

    it('opens with Shift+F10 and works with the arrow keys, letters, and a submenu', async () => {
      const onAction = vi.fn()
      await setup({ onAction })
      row().focus()
      expect((await key('F10', { shiftKey: true })).defaultPrevented).toBe(true)
      expect(document.activeElement).toBe(item('open'))
      await key('ArrowUp')
      expect(document.activeElement).toBe(item('delete'))
      await key('Home')
      await key('ArrowDown')
      await key('ArrowDown')
      expect(document.activeElement).toBe(item('star'))
      await key('m')
      expect(document.activeElement).toBe(item('move'))
      expect(item('move').getAttribute('aria-expanded')).toBe('false')
      await key('ArrowRight')
      expect(item('move').getAttribute('aria-expanded')).toBe('true')
      expect(document.activeElement).toBe(item('archive'))
      expect(one('.context-menu-sub').getAttribute('aria-label')).toBe('Move to')
      await key('Escape')
      expect(isOpen()).toBe(true)
      expect(document.activeElement).toBe(item('move'))
      expect(one('.context-menu-sub')).toBeNull()
      await key('Enter')
      await key('End')
      await key('Enter')
      expect(onAction).toHaveBeenCalledWith({ key: 'trash', target: row() })
      expect(document.activeElement).toBe(row())
    })

    it('closes with Escape, Tab, and a press outside, but not with the press that opened it', async () => {
      await setup()
      row().focus()
      for (const close of [() => key('Escape'), () => key('Tab')]) {
        await rightClick(row())
        await close()
        expect(isOpen()).toBe(false)
        expect(document.activeElement).toBe(row())
      }
      pointer('pointerdown', row(), { button: 2 })
      await rightClick(row())
      pointer('pointerup', row(), { button: 2 })
      expect(isOpen()).toBe(true)
      pointer('pointerdown', document.body)
      pointer('pointerup', document.body)
      await view!.flush()
      expect(isOpen()).toBe(false)
    })

    it('leaves the menu of the browser in text fields, with Shift, and when it is disabled', async () => {
      await setup()
      expect((await rightClick(one('input'))).defaultPrevented).toBe(false)
      expect((await rightClick(row(), { shiftKey: true })).defaultPrevented).toBe(false)
      await view!.update({ disabled: true })
      expect((await rightClick(row())).defaultPrevented).toBe(false)
      expect(isOpen()).toBe(false)
    })

    it('opens with a long press of a finger, which does not click as well', async () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      await setup()
      const click = vi.fn()
      row().addEventListener('click', click)
      const finger = { pointerType: 'touch', clientX: 30, clientY: 40 }
      pointer('pointerdown', row(), finger)
      vi.advanceTimersByTime(500)
      await view!.flush()
      expect(isOpen()).toBe(true)
      expect((await rightClick(row())).defaultPrevented).toBe(true)
      pointer('pointerup', row(), finger)
      row().click()
      expect(click).not.toHaveBeenCalled()
      vi.advanceTimersByTime(0)
      expect(isOpen()).toBe(true)
      pointer('pointerdown', row(), { button: 0 })
      vi.advanceTimersByTime(500)
      expect(isOpen()).toBe(true)
    })

    it('shows text of the application as text, and updates an open menu', async () => {
      await setup()
      await rightClick(row())
      await view!.update({ items: [{ key: 'x', label: '<img src=x>' }] })
      expect(popup().querySelector('img')).toBeNull()
      expect(item('x').textContent).toBe('<img src=x>')
      await view!.update({ items: [] })
      expect(isOpen()).toBe(false)
    })
  })

  describe(`${adapter} Menubar`, () => {
    const items: MenubarItem[] = [
      { key: 'file', label: 'File', items: [{ key: 'new', label: 'New' }, { key: 'export', label: 'Export', items: [{ key: 'pdf', label: 'PDF' }] }] },
      { key: 'locked', label: 'Tools', disabled: true, items: [{ key: 'spelling', label: 'Spelling' }] },
      { key: 'view', label: 'View', items: [{ key: 'grid', label: 'Grid', checked: true }, { key: 'zoom', label: 'Zoom' }] },
      { key: 'help', label: 'Help', items: [{ key: 'about', label: 'About' }] },
    ]
    const setup = async (props: Partial<MenubarOptions> = {}) => {
      view = await mounts.Menubar({ items, label: 'Document', ...props })
      await view.flush()
    }
    const bar = (name: string) => one(`.menubar-item[data-key="${name}"]`)
    const item = (name: string) => one(`.context-menu-item[data-key="${name}"]`)
    const opened = () => [...view!.container.querySelectorAll('.menubar-popup')].filter(menu => menu.matches(':popover-open')).map(menu => menu.getAttribute('aria-label'))
    const stops = () => [...view!.container.querySelectorAll<HTMLElement>('.menubar-item')].filter(button => button.tabIndex === 0)
    const click = async (target: Element, detail = 1) => {
      target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, composed: true, detail }))
      await view!.flush()
    }

    it('is one Tab stop, and the arrow keys skip a menu that cannot open', async () => {
      await setup()
      expect([one('[role="menubar"]').getAttribute('aria-label'), bar('locked').getAttribute('aria-disabled')]).toEqual(['Document', 'true'])
      expect(stops()).toEqual([bar('file')])
      bar('file').focus()
      await key('ArrowRight')
      expect(document.activeElement).toBe(bar('view'))
      expect(stops()).toEqual([bar('view')])
      await key('End')
      await key('ArrowRight')
      expect(document.activeElement).toBe(bar('file'))
      await key('h')
      expect(document.activeElement).toBe(bar('help'))
      expect(opened()).toEqual([])
      document.dir = 'rtl'
      await key('ArrowRight')
      expect(document.activeElement).toBe(bar('view'))
    })

    it('opens with the keyboard, and Left and Right go on to the next menu', async () => {
      const onAction = vi.fn()
      const onOpenChange = vi.fn()
      await setup({ onAction, onOpenChange })
      bar('file').focus()
      await key('ArrowUp')
      expect(document.activeElement).toBe(item('export'))
      expect(bar('file').getAttribute('aria-expanded')).toBe('true')
      expect(one(`#${bar('file').getAttribute('aria-controls')}`).getAttribute('role')).toBe('menu')
      await key('ArrowRight')
      expect(document.activeElement).toBe(item('pdf'))
      await key('ArrowLeft')
      expect(document.activeElement).toBe(item('export'))
      await key('ArrowRight')
      await key('ArrowRight')
      expect(opened()).toEqual(['View'])
      expect(document.activeElement).toBe(item('grid'))
      await key('ArrowLeft')
      expect(document.activeElement).toBe(item('new'))
      await key('Escape')
      expect([opened(), document.activeElement]).toEqual([[], bar('file')])
      await key('Enter')
      await key('Enter')
      expect(onAction.mock.calls).toEqual([['new']])
      expect(document.activeElement).toBe(bar('file'))
      expect(onOpenChange.mock.calls).toEqual([[true], [false], [true], [false]])
    })

    it('opens with a press, follows the mouse to another menu, and closes with a press', async () => {
      await setup()
      pointer('pointermove', bar('view'))
      expect(opened()).toEqual([])
      await click(bar('file'))
      expect([opened(), document.activeElement]).toEqual([['File'], bar('file')])
      pointer('pointermove', bar('locked'))
      pointer('pointermove', bar('view'), { pointerType: 'touch' })
      expect(opened()).toEqual(['File'])
      pointer('pointermove', bar('view'))
      expect([opened(), document.activeElement]).toEqual([['View'], bar('view')])
      await key('ArrowDown')
      expect(document.activeElement).toBe(item('grid'))
      await click(bar('view'))
      expect(opened()).toEqual([])
      await click(bar('locked'))
      expect(opened()).toEqual([])
      await click(bar('help'), 0)
      expect(document.activeElement).toBe(item('about'))
      pointer('pointerdown', document.body)
      pointer('pointerup', document.body)
      await view!.flush()
      expect(opened()).toEqual([])
    })

    it('closes with Tab and Escape on the bar', async () => {
      await setup()
      for (const [name, isStopped] of [['Tab', false], ['Escape', true]] as const) {
        await click(bar('view'))
        expect((await key(name)).defaultPrevented).toBe(isStopped)
        expect([opened(), document.activeElement]).toEqual([[], bar('view')])
      }
      await click(bar('view'))
      await key('ArrowDown')
      expect((await key('Tab')).defaultPrevented).toBe(false)
      expect([opened(), document.activeElement]).toEqual([[], bar('view')])
    })

    it('keeps the open menu and the focus when its items change, and closes when the menu goes away', async () => {
      const onOpenChange = vi.fn()
      await setup({ onOpenChange })
      bar('view').focus()
      await key('ArrowDown')
      const grid = item('grid')
      await view!.update({ items: items.map(menu => menu.key === 'view' ? { ...menu, items: [{ key: 'grid', label: '<b>Grid</b>', checked: false }] } : menu) })
      expect(item('grid')).toBe(grid)
      expect([grid.textContent, grid.getAttribute('aria-checked'), document.activeElement]).toEqual(['<b>Grid</b>', 'false', grid])
      await view!.update({ items: items.slice(0, 1) })
      expect(opened()).toEqual([])
      expect(document.activeElement).toBe(bar('file'))
      expect(onOpenChange.mock.calls).toEqual([[true], [false]])
    })
  })

  describe(`${adapter} RangeSlider`, () => {
    let form: HTMLFormElement
    const setup = async (props: RangeSliderOptions = {}) => {
      form = document.createElement('form')
      document.body.append(form)
      view = await mounts.RangeSlider({ label: 'Price', startName: 'from', endName: 'to', ...props }, form)
      await view.flush()
      place(one('.range-slider-track'), 0, 0, 200, 20)
    }
    const handles = () => [...view!.container.querySelectorAll<HTMLInputElement>('input[type="range"]')]
    const values = () => handles().map(input => input.valueAsNumber)
    const sent = () => { const data = new FormData(form); return [data.get('from'), data.get('to')] }
    const move = async (index: number, value: number) => {
      const input = handles()[index]!
      input.value = String(value)
      input.dispatchEvent(new Event('input', { bubbles: true }))
      await view!.flush()
    }

    it('is a named group of two native handles, and sends both values', async () => {
      await setup({ defaultValue: [20, 80], showValue: true, formatOptions: { style: 'percent' }, locale: 'en-US', description: 'Per month' })
      expect(one('[role="group"]').getAttribute('aria-label')).toBe('Price')
      expect(handles().map(input => input.getAttribute('aria-label'))).toEqual(['From', 'To'])
      expect(handles().map(input => input.getAttribute('aria-valuetext'))).toEqual(['2,000%', '8,000%'])
      expect(one('.slider-value').textContent).toBe('2,000% – 8,000%')
      expect(document.getElementById(handles()[0]!.getAttribute('aria-describedby')!)!.textContent).toBe('Per month')
      expect(sent()).toEqual(['20', '80'])
    })

    it('does not let one handle pass the other', async () => {
      const onValueChange = vi.fn()
      await setup({ defaultValue: [20, 50], minDistance: 10, onValueChange })
      await move(0, 70)
      expect(values()).toEqual([40, 50])
      await move(1, 0)
      expect(values()).toEqual([40, 50])
      expect(onValueChange.mock.calls).toEqual([[[40, 50]]])
      expect(sent()).toEqual(['40', '50'])
    })

    it('moves the nearest handle to a press and drags it, also from right to left', async () => {
      const onValueCommit = vi.fn()
      await setup({ defaultValue: [20, 80], onValueCommit })
      const track = one('.range-slider-track')
      pointer('pointerdown', track, { clientX: 60 })
      expect(document.activeElement).toBe(handles()[0])
      pointer('pointermove', track, { clientX: 80 })
      pointer('pointerup', track, { clientX: 80 })
      await view!.flush()
      expect(values()).toEqual([40, 80])
      expect(onValueCommit.mock.calls).toEqual([[[40, 80]]])
      document.body.style.direction = 'rtl'
      pointer('pointerdown', track, { clientX: 20 })
      pointer('pointerup', track, { clientX: 20 })
      await view!.flush()
      document.body.style.direction = ''
      expect(values()).toEqual([40, 90])
    })

    it('takes the handle in the direction of the drag when both are at one place', async () => {
      await setup({ defaultValue: [50, 50] })
      const track = one('.range-slider-track')
      pointer('pointerdown', track, { clientX: 100 })
      pointer('pointermove', track, { clientX: 60 })
      pointer('pointerup', track, { clientX: 60 })
      await view!.flush()
      expect(values()).toEqual([30, 50])
    })

    it('waits for the direction of a finger, so that the page can scroll', async () => {
      await setup({ defaultValue: [20, 80] })
      const track = one('.range-slider-track')
      const finger = { pointerType: 'touch' }
      pointer('pointerdown', track, { ...finger, clientX: 80, clientY: 0 })
      pointer('pointermove', track, { ...finger, clientX: 82, clientY: 30 })
      pointer('pointercancel', track, finger)
      expect(values()).toEqual([20, 80])
      pointer('pointerdown', track, { ...finger, clientX: 80, clientY: 0 })
      pointer('pointerup', track, { ...finger, clientX: 80, clientY: 0 })
      await view!.flush()
      expect(values()).toEqual([40, 80])
    })

    it('returns to the first values on reset, and sends nothing when it is disabled', async () => {
      await setup({ defaultValue: [20, 80] })
      await move(0, 30)
      form.reset()
      await new Promise(resolve => setTimeout(resolve, 0))
      await view!.flush()
      expect(values()).toEqual([20, 80])
      await view!.update({ disabled: true })
      expect(sent()).toEqual([null, null])
    })

    it.runIf(controlledRange)('shows the values of its owner', async () => {
      const onValueChange = vi.fn()
      await setup({ value: [10, 20], onValueChange })
      await move(1, 60)
      expect(onValueChange).toHaveBeenCalledWith([10, 60])
      expect(values()).toEqual([10, 20])
      await view!.update({ value: [10, 60] })
      expect(values()).toEqual([10, 60])
    })
  })
}

export type SlottedName = 'Splitter' | 'HoverCard' | 'ContextMenu'
export const slottedSamples: Record<SlottedName, object> = {
  Splitter: { defaultSize: 30, orientation: 'vertical' },
  HoverCard: {},
  ContextMenu: { items: [{ key: 'open', label: 'Open' }] },
}
const slottedContent: Record<SlottedName, string[]> = { Splitter: ['a', 'p'], HoverCard: ['a', 'button'], ContextMenu: ['button', 'input'] }

/** Content in the slots comes from a server as it is, and the browser goes on with the same elements. */
export function areaServerContract(adapter: string, { render, hydrate, serverHasDocument }: {
  render: (name: SlottedName, props: object) => string | Promise<string>
  /** Angular renders on a server with a document of its own. */
  serverHasDocument?: boolean
  hydrate?: (container: HTMLElement, name: SlottedName, props: object) => Promise<Pick<AreaTestView, 'destroy' | 'flush'>>
}) {
  it.each(Object.keys(slottedSamples) as SlottedName[])(`${adapter} %s keeps the content of a server`, async name => {
    const complaints = [vi.spyOn(console, 'error').mockImplementation(() => {}), vi.spyOn(console, 'warn').mockImplementation(() => {})]
    const restore = mockPopover()
    const container = document.createElement('div')
    document.body.append(container)
    // Some of these files run with trusted types, where only a template takes a string.
    const template = document.createElement('template')
    template.innerHTML = await renderOnServer(() => render(name, slottedSamples[name]), serverHasDocument)
    container.append(template.content)
    const content = slottedContent[name].map(tag => {
      const found = container.querySelectorAll(tag)
      expect(found).toHaveLength(1)
      return found[0]
    })
    if (name === 'Splitter') {
      const splitter = container.querySelector<HTMLElement>('.splitter')!
      expect(splitter.dataset.orientation).toBe('vertical')
      expect(splitter.style.getPropertyValue('--splitter-size').trim()).toBe('30')
    } else expect(container.querySelector('[popover="manual"]')).not.toBeNull()
    const view = await hydrate?.(container, name, slottedSamples[name])
    await view?.flush()
    if (view) {
      expect(slottedContent[name].map(tag => container.querySelector(tag))).toEqual(content)
      expect(slottedContent[name].every((tag, index) => container.querySelector(tag) === content[index])).toBe(true)
      expect(container.querySelector('[role="separator"], [role="menu"], [role="group"]')).not.toBeNull()
    }
    expect(complaints.flatMap(spy => spy.mock.calls)).toEqual([])
    await view?.destroy()
    container.remove()
    restore()
    vi.restoreAllMocks()
  })
}
