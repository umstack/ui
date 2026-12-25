import { supportsCommandInvoker, type BrowserFeatureEnv } from './browser-features.js'

export type DialogCommand = 'show-modal' | 'close' | 'request-close'
export type PopoverCommand = 'show-popover' | 'hide-popover' | 'toggle-popover'
export type InvokerCommand = DialogCommand | PopoverCommand | `--${string}`

export interface CommandEventLike extends Event {
  readonly command: string
  readonly source: Element | null
}

export interface CommandInvokerFallbackOptions {
  /** Force the delegated click fallback even when native commandfor is supported. */
  forceFallback?: boolean
  env?: BrowserFeatureEnv
}

export interface CommandInvokerFallbackHandle {
  readonly mode: 'native' | 'fallback'
  dispose: () => void
}

/** Returns declarative HTML attributes for opening or closing a native `<dialog>` without script. */
export function dialogCommandAttributes(
  targetId: string,
  command: DialogCommand = 'show-modal',
): { readonly commandfor: string; readonly command: DialogCommand } {
  return { commandfor: targetId, command }
}

/** Returns declarative HTML attributes for invoking a native popover without script. */
export function popoverCommandAttributes(
  targetId: string,
  command: PopoverCommand = 'toggle-popover',
): { readonly commandfor: string; readonly command: PopoverCommand } {
  return { commandfor: targetId, command }
}

/** Dispatches a cancelable `command` event carrying `command` and `source` on `target`. */
export function dispatchCommandEvent(target: Element, command: string, source: Element | null): boolean {
  const CommandCtor = (globalThis as { CommandEvent?: new (type: string, init: { command: string; source: Element | null; cancelable: boolean }) => Event }).CommandEvent
  let event: Event
  if (typeof CommandCtor === 'function') {
    event = new CommandCtor('command', { command, source, cancelable: true })
  } else {
    event = new Event('command', { cancelable: true })
    Object.defineProperty(event, 'command', { value: command, enumerable: true })
    Object.defineProperty(event, 'source', { value: source, enumerable: true })
  }
  return target.dispatchEvent(event)
}

const dialogCommands = new Set<string>(['show-modal', 'close', 'request-close'] satisfies DialogCommand[])
const popoverCommands = new Set<string>(['show-popover', 'hide-popover', 'toggle-popover'] satisfies PopoverCommand[])

/** The command a button asks of `target`, or `undefined` where the browser would ignore it too. */
function resolveCommand(target: Element, value: string | null): string | undefined {
  if (value?.startsWith('--')) return value
  const command = value?.toLowerCase() ?? ''
  if (target.localName === 'dialog' && dialogCommands.has(command)) return command
  return target.hasAttribute('popover') && popoverCommands.has(command) ? command : undefined
}

function findTarget(root: Document | Element | ShadowRoot, id: string): Element | null {
  if (!id) return null
  if ('getElementById' in root && typeof root.getElementById === 'function') {
    return root.getElementById(id)
  }
  const doc = root.ownerDocument
  const found = doc?.getElementById(id)
  if (found && root.contains(found)) return found
  // Escape CSS identifier safely for scoped queries.
  const escaped = typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
    ? CSS.escape(id)
    : id.replaceAll(/([^\w-])/g, '\\$1')
  return root.querySelector(`#${escaped}`)
}

function invokeFallbackCommand(target: Element, command: string, button: HTMLButtonElement): void {
  if (!dispatchCommandEvent(target, command, button) || !target.isConnected) return
  const returnValue = button.hasAttribute('value') ? button.value : undefined
  if (target.localName === 'dialog') {
    const dialog = target as HTMLDialogElement & { requestClose?: (returnValue?: string) => void }
    if (command === 'show-modal') {
      if (!dialog.open && typeof dialog.showModal === 'function') dialog.showModal()
      return
    }
    if (command === 'close') {
      if (dialog.open && typeof dialog.close === 'function') dialog.close(returnValue)
      return
    }
    if (command === 'request-close') {
      if (!dialog.open) return
      if (typeof dialog.requestClose === 'function') {
        dialog.requestClose(returnValue)
      } else {
        const proceed = dialog.dispatchEvent(new Event('cancel', { cancelable: true }))
        if (proceed && typeof dialog.close === 'function') dialog.close(returnValue)
      }
      return
    }
  }

  const popover = target as HTMLElement & {
    showPopover?: (options?: { source?: HTMLElement }) => void
    hidePopover?: () => void
    togglePopover?: (options?: { source?: HTMLElement }) => boolean
  }
  if (command === 'show-popover') {
    try { popover.showPopover?.({ source: button }) } catch { /* popover unsupported */ }
  } else if (command === 'hide-popover') {
    try { popover.hidePopover?.() } catch { /* popover unsupported */ }
  } else if (command === 'toggle-popover') {
    try { popover.togglePopover?.({ source: button }) } catch { /* popover unsupported */ }
  }
}

/**
 * Progressive-enhancement fallback for `<button commandfor="..." command="...">`.
 * When the browser supports native Invoker Commands, attaches no click listener.
 * Otherwise delegates clicks inside `root` to the matching dialog or popover action.
 *
 * Chrome 135 to 138 know commands but not `request-close`. Use `close` there: a dialog of this
 * library treats both as a request that its owner can refuse.
 */
export function connectCommandInvokerFallback(
  root: Document | Element | ShadowRoot | null = typeof document !== 'undefined' ? document : null,
  options: CommandInvokerFallbackOptions = {},
): CommandInvokerFallbackHandle {
  const useNative = !options.forceFallback && supportsCommandInvoker(options.env)
  if (useNative || !root) {
    return { mode: useNative ? 'native' : 'fallback', dispose: () => {} }
  }

  const onClick = (event: Event) => {
    if (event.defaultPrevented || !(event.target instanceof Element)) return
    const button = event.target.closest<HTMLButtonElement>('button[commandfor][command]')
    if (!button || button.disabled) return
    if (button.form) {
      const type = button.getAttribute('type')?.toLowerCase()
      if (type === 'submit' || type === 'reset') return
      if (type !== 'button') {
        // Without a type it neither submits the form nor runs the command, as in browsers with commands.
        event.preventDefault()
        return
      }
    }
    const target = findTarget(root, button.getAttribute('commandfor') ?? '')
    const command = target ? resolveCommand(target, button.getAttribute('command')) : undefined
    if (!target || !command) return
    invokeFallbackCommand(target, command, button)
  }

  root.addEventListener('click', onClick)
  return {
    mode: 'fallback',
    dispose: () => root.removeEventListener('click', onClick),
  }
}
