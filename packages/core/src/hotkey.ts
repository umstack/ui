import { callListener } from './call-listener.js'

export interface HotkeyOptions {
  /** Listen on this target instead of the document. */
  target?: EventTarget
  /** Read on every key press, so a binding can be switched off without resubscribing. */
  disabled?: () => boolean
  /** Prevent the browser action for a matching key. Defaults to true. */
  preventDefault?: boolean
  /** Also run while a text field has focus. Combinations with Mod, Ctrl, Meta or Alt, and Escape, always do. */
  allowInInput?: boolean
}

interface ParsedHotkey {
  key: string
  ctrl: boolean
  meta: boolean
  alt: boolean
  shift: boolean
}

const aliases: Record<string, string> = {
  esc: 'escape', space: ' ', plus: '+', up: 'arrowup', down: 'arrowdown', left: 'arrowleft', right: 'arrowright',
}

export const isApple = () => typeof navigator !== 'undefined' && /mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent)

function parseHotkey(hotkey: string): ParsedHotkey {
  const parts = hotkey.toLowerCase().split('+').map(part => part.trim())
  const key = parts.pop() ?? ''
  const modifiers = new Set(parts)
  const mod = modifiers.has('mod')
  return {
    key: aliases[key] ?? key,
    ctrl: modifiers.has('ctrl') || (mod && !isApple()),
    meta: modifiers.has('meta') || (mod && isApple()),
    alt: modifiers.has('alt'),
    shift: modifiers.has('shift'),
  }
}

export interface HotkeyHint {
  /** One visible label per key, in the order the platform writes them. */
  keys: string[]
  /** Value for `aria-keyshortcuts`. */
  ariaKeyShortcuts: string
}

// rtl: arrows are printed on the keys, so their labels never mirror.
const keyNames: Record<string, [label: string, aria: string]> = {
  ' ': ['Space', 'Space'], '+': ['+', 'Plus'], escape: ['Esc', 'Escape'], enter: ['↵', 'Enter'], tab: ['Tab', 'Tab'],
  backspace: ['⌫', 'Backspace'], delete: ['Del', 'Delete'], home: ['Home', 'Home'], end: ['End', 'End'],
  pageup: ['PgUp', 'PageUp'], pagedown: ['PgDn', 'PageDown'],
  arrowup: ['↑', 'ArrowUp'], arrowdown: ['↓', 'ArrowDown'], arrowleft: ['←', 'ArrowLeft'], arrowright: ['→', 'ArrowRight'],
}

/** Labels for a combination in `bindHotkey` syntax. Reads the platform, so call it in the browser. */
export function describeHotkey(hotkey: string): HotkeyHint {
  const { key, ctrl, meta, alt, shift } = parseHotkey(hotkey)
  const apple = isApple()
  const [label, aria] = keyNames[key] ?? [key.toUpperCase(), key.toUpperCase()]
  const modifiers: [held: boolean, label: string, aria: string][] = [
    [ctrl, apple ? '⌃' : 'Ctrl', 'Control'],
    [alt, apple ? '⌥' : 'Alt', 'Alt'],
    [shift, apple ? '⇧' : 'Shift', 'Shift'],
    [meta, apple ? '⌘' : 'Meta', 'Meta'],
  ]
  const held = modifiers.filter(([isHeld]) => isHeld)
  return {
    keys: [...held.map(([, name]) => name), label],
    ariaKeyShortcuts: [...held.map(([, , name]) => name), aria].join('+'),
  }
}

function matches(hotkey: ParsedHotkey, event: KeyboardEvent): boolean {
  if (event.ctrlKey !== hotkey.ctrl || event.metaKey !== hotkey.meta || event.altKey !== hotkey.alt) return false
  const key = event.key.toLowerCase()
  // A symbol such as "?" already implies the Shift state its layout needs.
  const symbol = hotkey.key.length === 1 && !/[a-z0-9 ]/.test(hotkey.key)
  if (!symbol && event.shiftKey !== hotkey.shift) return false
  if (key === hotkey.key) return true
  // Cyrillic and other non-Latin layouts report their own letter, so use the physical key.
  return key.length === 1 && key.charCodeAt(0) > 127 && event.code.toLowerCase() === `key${hotkey.key}`
}

/** Whether a key press is this combination, in `bindHotkey` syntax. */
export function matchesHotkey(hotkey: string, event: KeyboardEvent): boolean {
  return matches(parseHotkey(hotkey), event)
}

function isEditable(event: Event): boolean {
  const target = event.composedPath()[0]
  if (!(target instanceof HTMLElement)) return false
  if (target instanceof HTMLInputElement) {
    return !['button', 'checkbox', 'color', 'file', 'image', 'radio', 'range', 'reset', 'submit'].includes(target.type)
  }
  return target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement
    || target.isContentEditable || target.closest('[contenteditable=""], [contenteditable="true"]') !== null
}

interface HotkeyEntry {
  parsed: ParsedHotkey
  worksInInput: boolean
  options: HotkeyOptions
  listener: (event: KeyboardEvent) => void
}

interface HotkeyTargetRegistry {
  entries: Set<HotkeyEntry>
  onKeyDown: (value: Event) => void
}

const targetRegistries = new WeakMap<EventTarget, HotkeyTargetRegistry>()

function getTargetRegistry(target: EventTarget): HotkeyTargetRegistry {
  let registry = targetRegistries.get(target)
  if (registry) return registry
  const entries = new Set<HotkeyEntry>()
  const onKeyDown = (value: Event) => {
    const event = value as KeyboardEvent
    if (event.isComposing || event.repeat) return
    let editableChecked = false
    let editable = false
    for (const entry of [...entries]) {
      if (!entries.has(entry)) continue
      if (event.defaultPrevented || entry.options.disabled?.()) continue
      if (!matches(entry.parsed, event)) continue
      if (!entry.worksInInput) {
        if (!editableChecked) {
          editable = isEditable(event)
          editableChecked = true
        }
        if (editable) continue
      }
      if (entry.options.preventDefault !== false) event.preventDefault()
      callListener(entry.listener, event)
    }
  }
  target.addEventListener('keydown', onKeyDown)
  registry = { entries, onKeyDown }
  targetRegistries.set(target, registry)
  return registry
}

/** Run a listener for a combination such as `mod+k`, `shift+enter`, `escape` or `?`. Returns its cleanup. */
export function bindHotkey(hotkey: string, listener: (event: KeyboardEvent) => void, options: HotkeyOptions = {}): () => void {
  if (typeof document === 'undefined') return () => {}
  const parsed = parseHotkey(hotkey)
  const worksInInput = Boolean(options.allowInInput || parsed.ctrl || parsed.meta || parsed.alt || parsed.key === 'escape')
  const target = options.target ?? document
  const registry = getTargetRegistry(target)
  const entry: HotkeyEntry = { parsed, worksInInput, options, listener }
  registry.entries.add(entry)
  return () => {
    registry.entries.delete(entry)
    if (registry.entries.size === 0) {
      target.removeEventListener('keydown', registry.onKeyDown)
      if (targetRegistries.get(target) === registry) targetRegistries.delete(target)
    }
  }
}
