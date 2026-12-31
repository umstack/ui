import '../register.js'
import { overlaysContract } from '../../../core/test-support/overlays-contract.js'

const kebab = (name: string) => name.replaceAll(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)

/** Switches that are on without the attribute: `false` is written out. */
const onByDefault = new Set(['hotkey', 'searchable', 'queue', 'dismissOnEscape', 'showArrow'])

/** Texts, numbers and switches are attributes; lists, functions and queues are properties, as in an application. */
function apply(element: HTMLElement, props: object) {
  for (const [name, value] of Object.entries(props) as [string, unknown][]) {
    if (name === 'onOpenChange') continue
    if (typeof value === 'object' || typeof value === 'function') {
      if (!(name in element)) throw new Error(`<${element.localName}> has no property ${name}`)
      Object.assign(element, { [name]: value })
    } else if (value === undefined || (value === false && !onByDefault.has(name))) {
      if (name in element && value === undefined) Object.assign(element, { [name]: undefined })
      element.removeAttribute(kebab(name))
    } else {
      element.setAttribute(kebab(name), value === true ? '' : String(value))
    }
  }
}

function mount<T extends object>(tag: string, content = '') {
  return (host: HTMLElement, initial: T) => {
    const element = document.createElement(tag)
    let props = initial
    apply(element, props)
    element.addEventListener('um-open-change', event => {
      (props as { onOpenChange?: (open: boolean) => void }).onOpenChange?.((event as CustomEvent<{ open: boolean }>).detail.open)
    })
    element.innerHTML = content
    host.append(element)
    return {
      update(next: T) { props = next; apply(element, props) },
      flush: () => Promise.resolve(),
      destroy: () => element.remove(),
    }
  }
}

overlaysContract('Web', {
  confirmPopover: mount('um-confirm-popover', '<button type="button">Видалити</button>'),
  selectionBar: mount('um-selection-bar'),
  unsavedChangesBar: mount('um-unsaved-changes-bar'),
  connectionBar: mount('um-connection-bar'),
  shortcutSheet: mount('um-shortcut-sheet'),
  sessionWarning: mount('um-session-warning'),
  cookieConsent: mount('um-cookie-consent'),
  notificationCenter: mount('um-notification-center'),
  swipeActions: mount('um-swipe-actions', '<span>Лист</span>'),
  pullToRefresh: mount('um-pull-to-refresh', '<p>Записи</p>'),
})
