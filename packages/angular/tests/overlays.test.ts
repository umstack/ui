import '@angular/compiler'
import { createComponent, provideZonelessChangeDetection } from '@angular/core'
import type { OutputRef, Type } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { UmConfirmPopover } from '../dist/confirm-popover.js'
import { UmConnectionBar } from '../dist/connection-bar.js'
import { UmCookieConsent } from '../dist/cookie-consent.js'
import { UmNotificationCenter } from '../dist/notification-center.js'
import { UmPullToRefresh } from '../dist/pull-to-refresh.js'
import { UmSelectionBar } from '../dist/selection-bar.js'
import { UmSessionWarning } from '../dist/session-warning.js'
import { UmShortcutSheet } from '../dist/shortcut-sheet.js'
import { UmSwipeActions } from '../dist/swipe-actions.js'
import { UmUnsavedChangesBar } from '../dist/unsaved-changes-bar.js'
import { overlaysContract } from '../../core/test-support/overlays-contract.js'

type Values = Record<string, unknown>
type Callback = ((...values: unknown[]) => unknown) | undefined

/** Angular outputs return nothing, so callbacks that may return a promise are inputs: `[saveAction]` next to `(save)`. */
const actions = new Set(['onConfirm', 'onSave', 'onRetry', 'onExtend', 'onSignOut', 'onRefresh'])
/** How the value of an output becomes the arguments that the other adapters pass. */
const unpack: Record<string, (event: never) => unknown[]> = {
  action: (event: { id: string; action: unknown }) => [event.id, event.action],
  markRead: (event: { id: string; read: boolean }) => [event.id, event.read],
}

function mount<T extends object>(component: Type<unknown>, content?: [tag: string, text: string]) {
  return async (host: HTMLElement, initial: T) => {
    const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
    const node = content && Object.assign(document.createElement(content[0]), { textContent: content[1] })
    const target = document.createElement('div')
    host.append(target)
    const ref = createComponent(component, { environmentInjector: app.injector, hostElement: target, projectableNodes: node && [[node]] })
    let props = initial as Values
    const emitted = new Set<string>()
    const cookies = component === UmCookieConsent
    const apply = (next: T) => {
      props = next as Values
      for (const [name, value] of Object.entries(props)) {
        if (!/^on[A-Z]/.test(name)) ref.setInput(name, value)
        else if (actions.has(name) && !cookies) {
          ref.setInput(`${name[2]!.toLowerCase()}${name.slice(3)}Action`, value && ((...values: unknown[]) => {
            if (!emitted.delete(name)) throw new Error(`(${name}) did not emit before its action`)
            return (value as NonNullable<Callback>)(...values)
          }))
        }
        else if (name === 'onSelectAll') ref.setInput('showSelectAll', Boolean(value))
      }
      app.tick()
    }
    for (const [name, output] of Object.entries(ref.instance as Record<string, OutputRef<never>>)) {
      if (typeof output?.subscribe !== 'function') continue
      const callback = `on${name[0]!.toUpperCase()}${name.slice(1)}`
      if (actions.has(callback) && !cookies) {
        output.subscribe(() => emitted.add(callback))
        continue
      }
      output.subscribe(event => {
        const choice = event as { preferences: unknown; choice: unknown }
        ;(props[callback] as Callback)?.(...cookies && name === 'save' ? [choice.preferences, choice.choice] : unpack[name]?.(event) ?? (event === undefined ? [] : [event]))
      })
    }
    app.attachView(ref.hostView)
    apply(initial)
    return {
      update: apply,
      flush: async () => { app.tick(); await Promise.resolve(); app.tick() },
      destroy: () => app.destroy(),
    }
  }
}

overlaysContract('Angular', {
  confirmPopover: mount(UmConfirmPopover, ['button', 'Видалити']),
  selectionBar: mount(UmSelectionBar),
  unsavedChangesBar: mount(UmUnsavedChangesBar),
  connectionBar: mount(UmConnectionBar),
  shortcutSheet: mount(UmShortcutSheet),
  sessionWarning: mount(UmSessionWarning),
  cookieConsent: mount(UmCookieConsent),
  notificationCenter: mount(UmNotificationCenter),
  swipeActions: mount(UmSwipeActions, ['span', 'Лист']),
  pullToRefresh: mount(UmPullToRefresh, ['p', 'Записи']),
})
