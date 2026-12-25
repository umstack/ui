import { inlineArrowStep } from './direction.js'

/**
 * Arrow, Home and End keys of a toolbar with one tab stop. Calls `select` with the index that owns the tab stop now,
 * then moves the focus. Returns false when the key is not a toolbar key.
 */
export function moveToolbarFocus(
  event: KeyboardEvent,
  root: HTMLElement,
  buttons: readonly HTMLButtonElement[],
  select: (index: number) => void,
): boolean {
  const index = buttons.findIndex(button => event.target instanceof Node && button.contains(event.target))
  if (index < 0) return false
  const step = inlineArrowStep(event.key, root)
  let next: number
  if (event.key === 'Home') next = 0
  else if (event.key === 'End') next = buttons.length - 1
  else if (step !== undefined) next = (index + step + buttons.length) % buttons.length
  else return false
  event.preventDefault()
  select(next)
  buttons[next]!.focus()
  return true
}
