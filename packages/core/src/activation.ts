/**
 * Keydown handler that clicks a focused item on Enter or Space, for item roles
 * (`menuitem`, `option`) on elements the browser does not activate itself.
 * Keys pressed on a control inside the item stay with that control. A held key clicks once, like a button.
 */
export function clickOnActivationKey(
  event: Pick<KeyboardEvent, 'key' | 'repeat' | 'target' | 'currentTarget' | 'preventDefault'>,
): void {
  if (event.key !== 'Enter' && event.key !== ' ') return
  const item = event.currentTarget
  if (item !== event.target || !(item instanceof HTMLElement)) return
  event.preventDefault()
  if (!event.repeat) item.click()
}

/**
 * Whether a click on a navigation item selects it. A disabled item is stopped. A link that the browser
 * opens elsewhere (Ctrl, ⌘, Shift, Alt, or another button) stays with the browser: this page does not change.
 */
export function acceptsSelection(event: Pick<Event, 'target' | 'preventDefault'>, disabled = false): boolean {
  if (disabled) {
    event.preventDefault()
    return false
  }
  const link = event.target instanceof Element ? event.target.closest('a[href]') : null
  const { button, ctrlKey, metaKey, shiftKey, altKey } = event as Partial<MouseEvent>
  return !link || !(button || ctrlKey || metaKey || shiftKey || altKey)
}
