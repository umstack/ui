import { describeHotkey, isApple, matchesHotkey } from './hotkey.js'

/** Matches an editing shortcut in `bindHotkey` syntax, such as `mod+b` or `mod+shift+7`. */
export function matchesShortcut(event: KeyboardEvent, shortcut: string): boolean {
  // Windows reports AltGr as Ctrl+Alt, other systems only as AltGraph. It types a character either way.
  if (event.altKey || event.getModifierState?.('AltGraph')) return false
  const digit = /^mod\+shift\+(\d)$/.exec(shortcut)?.[1]
  if (digit) {
    // Shift turns a digit key into a symbol that differs between layouts, so only the key itself is reliable.
    const mod = isApple() ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey
    return mod && event.shiftKey && (event.code ? event.code === `Digit${digit}` : event.key === digit)
  }
  return matchesHotkey(shortcut, event)
}

/** Text of a shortcut for a tooltip. Servers and the first render show the names of a PC keyboard. */
export function shortcutText(shortcut: string, live: boolean): string {
  if (!shortcut) return ''
  if (live) return describeHotkey(shortcut).keys.join(isApple() ? '' : '+')
  return shortcut.split('+').map(part => part === 'mod' ? 'Ctrl' : part[0]!.toUpperCase() + part.slice(1)).join('+')
}
