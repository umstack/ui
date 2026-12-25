import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CommandItem, CommandPaletteOptions } from '../src/command-palette.js'

export interface CommandPaletteContractProps extends CommandPaletteOptions {
  defaultOpen?: boolean
}

export interface CommandPaletteHarness {
  update(props: CommandPaletteContractProps): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

const commands: CommandItem[] = [
  { value: 'new', label: 'Новий документ', section: 'Документи', icon: 'M12 5v14M5 12h14', shortcut: 'ctrl+n' },
  { value: 'archive', label: 'Архів', section: 'Документи', disabled: true },
  { value: 'profile', label: 'Мій профіль', section: 'Налаштування', description: 'Імʼя та пошта', keywords: ['account'] },
  { value: 'theme', label: 'Dark theme', section: 'Налаштування' },
]

/** Mount one palette. `update` replaces every prop, the way an owner re-renders. */
export function commandPaletteContract(
  name: string,
  mount: (host: HTMLElement, props: CommandPaletteContractProps) => CommandPaletteHarness | Promise<CommandPaletteHarness>,
) {
  describe(`${name} command palette`, () => {
    let host: HTMLElement
    let opener: HTMLButtonElement
    let app: CommandPaletteHarness | undefined

    const dialog = () => host.querySelector<HTMLDialogElement>('dialog.command-palette')!
    const input = () => host.querySelector<HTMLInputElement>('[role="combobox"]')!
    const list = () => host.querySelector<HTMLElement>('[role="listbox"]')!
    const options = () => [...host.querySelectorAll<HTMLElement>('[role="option"]')]
    // The accessible name comes from content, so everything except the label must stay hidden.
    const accessibleName = (option: Element | null) => {
      const copy = option?.cloneNode(true) as Element | undefined
      copy?.querySelectorAll('[aria-hidden="true"]').forEach(node => node.remove())
      return copy?.textContent?.trim()
    }
    const names = () => options().map(accessibleName)
    const active = () => {
      const id = input().getAttribute('aria-activedescendant')
      return id ? accessibleName(document.getElementById(id)) : undefined
    }
    const status = () => host.querySelector('[role="status"]')!.textContent!.trim()

    const start = async (props: CommandPaletteContractProps) => {
      app = await mount(host, { items: commands, ...props })
      await app.flush()
    }
    const press = async (init: KeyboardEventInit, target: EventTarget = input()) => {
      const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, composed: true, ...init })
      target.dispatchEvent(event)
      await app!.flush()
      return event
    }
    const type = async (query: string) => {
      input().value = query
      input().dispatchEvent(new Event('input', { bubbles: true }))
      await app!.flush()
    }
    /** Counts that follow each other quickly wait for the end of the interval. */
    const announceDelay = async () => {
      await vi.advanceTimersByTimeAsync(1000)
      await app!.flush()
    }
    const cancel = async () => {
      dialog().dispatchEvent(new Event('cancel', { cancelable: true }))
      await app!.flush()
    }

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      // jsdom keeps the dialog's open state but has no modal top layer.
      Object.defineProperties(HTMLDialogElement.prototype, {
        showModal: { configurable: true, value(this: HTMLDialogElement) { this.open = true } },
        close: {
          configurable: true,
          value(this: HTMLDialogElement) {
            if (!this.open) return
            this.open = false
            queueMicrotask(() => this.dispatchEvent(new Event('close')))
          },
        },
      })
      opener = document.createElement('button')
      host = document.createElement('div')
      document.body.append(opener, host)
      opener.focus()
    })
    afterEach(async () => {
      await app?.destroy()
      app = undefined
      Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal')
      Reflect.deleteProperty(HTMLDialogElement.prototype, 'close')
      document.body.replaceChildren()
      vi.useRealTimers()
    })

    it('opens and closes from its shortcut and stops listening after unmount', async () => {
      const onOpenChange = vi.fn()
      await start({ hotkey: 'ctrl+k', onOpenChange })
      expect(dialog().open).toBe(false)
      expect((await press({ key: 'л', code: 'KeyK', ctrlKey: true }, opener)).defaultPrevented).toBe(true)
      expect(dialog().open).toBe(true)
      expect(document.activeElement).toBe(input())
      await press({ key: 'k', code: 'KeyK', ctrlKey: true })
      expect(dialog().open).toBe(false)
      expect(document.activeElement).toBe(opener)
      expect(onOpenChange.mock.calls.map(([open]) => open)).toEqual([true, false])
      await app!.destroy()
      app = undefined
      expect((await (async () => {
        const event = new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true, cancelable: true })
        opener.dispatchEvent(event)
        return event
      })()).defaultPrevented).toBe(false)
    })

    it('ignores a shortcut without a modifier while the user types in a field', async () => {
      await start({ hotkey: '/' })
      const field = document.createElement('input')
      host.before(field)
      expect((await press({ key: '/' }, field)).defaultPrevented).toBe(false)
      expect(dialog().open).toBe(false)
      await press({ key: '/' }, opener)
      expect(dialog().open).toBe(true)
    })

    it('names the dialog and exposes groups, icons, hints and disabled commands', async () => {
      await start({ defaultOpen: true, label: 'Команди', closeLabel: 'Закрити' })
      expect(dialog().getAttribute('aria-label')).toBe('Команди')
      expect(input().getAttribute('aria-label')).toBe('Команди')
      expect(input().getAttribute('aria-controls')).toBe(list().id)
      expect(host.querySelector('[data-dialog-close]')!.getAttribute('aria-label')).toBe('Закрити')
      expect([...list().querySelectorAll('[role="group"]')].map(group => group.getAttribute('aria-label')))
        .toEqual(['Документи', 'Налаштування'])
      const [create, archive, profile] = options()
      expect(create!.querySelector('.command-palette-icon path')!.getAttribute('d')).toBe('M12 5v14M5 12h14')
      expect([...create!.querySelectorAll('kbd')].map(key => key.textContent)).toEqual(['Ctrl', 'N'])
      expect(create!.getAttribute('aria-keyshortcuts')).toBe('Control+N')
      expect(archive!.getAttribute('aria-disabled')).toBe('true')
      const description = document.getElementById(profile!.getAttribute('aria-describedby')!)!
      expect(description.textContent).toBe('Імʼя та пошта')
      // An explicit label would leave out visible text, which fails WCAG 2.5.3.
      expect(profile!.hasAttribute('aria-label')).toBe(false)
    })

    it('moves the announced result with the arrow keys, skips disabled commands and keeps focus in the field', async () => {
      await start({ defaultOpen: true })
      expect(active()).toBe('Новий документ')
      await press({ key: 'ArrowDown' })
      expect(active()).toBe('Мій профіль')
      expect(options().map(option => option.getAttribute('aria-selected'))).toEqual(['false', 'false', 'true', 'false'])
      await press({ key: 'ArrowDown' })
      await press({ key: 'ArrowDown' })
      expect(active()).toBe('Новий документ')
      await press({ key: 'ArrowUp' })
      expect(active()).toBe('Dark theme')
      expect(document.activeElement).toBe(input())
      const press2 = new MouseEvent('mousedown', { bubbles: true, cancelable: true })
      options()[0]!.dispatchEvent(press2)
      expect(press2.defaultPrevented).toBe(true)
    })

    it('finds Ukrainian labels in any case and hidden keywords, and announces the count', async () => {
      const onQueryChange = vi.fn()
      await start({ defaultOpen: true, onQueryChange, formatResults: count => `Знайдено: ${count}` })
      await type('МІЙ ПРОФ')
      expect(names()).toEqual(['Мій профіль'])
      expect(active()).toBe('Мій профіль')
      await announceDelay()
      expect(status()).toBe('Знайдено: 1')
      await type('account')
      expect(names()).toEqual(['Мій профіль'])
      expect(onQueryChange.mock.calls.map(([query]) => query)).toEqual(['МІЙ ПРОФ', 'account'])
    })

    it('shows empty and loading text instead of results', async () => {
      const props = { defaultOpen: true, items: commands, emptyContent: 'Нічого не знайдено', loadingContent: 'Завантаження…' }
      await start(props)
      await type('xyz')
      const message = host.querySelector<HTMLElement>('.command-palette-empty')!
      expect(message.hidden).toBe(false)
      expect(message.textContent!.trim()).toBe('Нічого не знайдено')
      await announceDelay()
      expect(status()).toBe('Нічого не знайдено')
      expect(list().hidden).toBe(true)
      expect(input().getAttribute('aria-expanded')).toBe('false')
      expect(input().hasAttribute('aria-activedescendant')).toBe(false)
      await app!.update({ ...props, items: [], loading: true })
      await app!.flush()
      expect(message.textContent!.trim()).toBe('Завантаження…')
      expect(list().getAttribute('aria-busy')).toBe('true')
    })

    it('does not run a stale result while new ones load, then highlights the first that arrives', async () => {
      const onAction = vi.fn()
      const props = { defaultOpen: true, filter: false as const, onAction }
      await start({ ...props, items: commands, loading: true })
      await type('звіт')
      expect(names()).toHaveLength(4)
      await press({ key: 'Enter' })
      expect(onAction).not.toHaveBeenCalled()
      const report = { value: 'report', label: 'Звіт за рік' }
      await app!.update({ ...props, items: [report], loading: false })
      await app!.flush()
      expect(active()).toBe('Звіт за рік')
      await press({ key: 'Enter' })
      expect(onAction).toHaveBeenCalledExactlyOnceWith('report', expect.objectContaining(report))
    })

    it('runs a command once, after closing and returning focus', async () => {
      const focused: (Element | null)[] = []
      const onAction = vi.fn(() => { focused.push(document.activeElement) })
      await start({ hotkey: 'ctrl+k', onAction })
      await press({ key: 'k', ctrlKey: true }, opener)
      await press({ key: 'Enter', repeat: true })
      await press({ key: 'Enter', isComposing: true })
      expect(onAction).not.toHaveBeenCalled()
      options()[1]!.click()
      await app!.flush()
      expect(onAction).not.toHaveBeenCalled()
      expect(dialog().open).toBe(true)
      options()[3]!.click()
      await app!.flush()
      expect(onAction).toHaveBeenCalledExactlyOnceWith('theme', expect.objectContaining({ label: 'Dark theme' }))
      expect(focused).toEqual([opener])
      expect(dialog().open).toBe(false)
    })

    it('stays open after a command when closeOnSelect is off', async () => {
      const onAction = vi.fn()
      await start({ defaultOpen: true, closeOnSelect: false, onAction })
      await press({ key: 'Enter' })
      expect(onAction).toHaveBeenCalledOnce()
      expect(dialog().open).toBe(true)
      expect(document.activeElement).toBe(input())
    })

    it('starts each opening with a clean search', async () => {
      const onQueryChange = vi.fn()
      await start({ hotkey: 'ctrl+k', onQueryChange })
      await press({ key: 'k', ctrlKey: true }, opener)
      await type('dark')
      await cancel()
      expect(dialog().open).toBe(false)
      expect(document.activeElement).toBe(opener)
      await press({ key: 'k', ctrlKey: true }, opener)
      expect(input().value).toBe('')
      expect(names()).toHaveLength(4)
      expect(onQueryChange.mock.calls.map(([query]) => query)).toEqual(['dark', ''])
    })

    it('lets a controlled owner refuse and accept closing', async () => {
      const onOpenChange = vi.fn()
      const props = { items: commands, onOpenChange }
      await start({ ...props, open: true })
      await cancel()
      expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false)
      expect(dialog().open).toBe(true)
      await app!.update({ ...props, open: false })
      await app!.flush()
      expect(dialog().open).toBe(false)
      expect(document.activeElement).toBe(opener)
    })

    it('announces the first and the last count while the user types quickly, but shows an empty result at once', async () => {
      await start({ defaultOpen: true, formatResults: count => `Found: ${count}` })
      expect(status()).toBe('Found: 4')
      await type('dark')
      expect([names(), status()]).toEqual([['Dark theme'], 'Found: 4'])
      await type('xyz')
      expect(host.querySelector('.command-palette-empty')!.textContent!.trim()).toBe('No commands found')
      expect(status()).toBe('Found: 4')
      await vi.advanceTimersByTimeAsync(1000)
      await app!.flush()
      expect(status()).toBe('No commands found')
    })
  })
}
