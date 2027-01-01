import { connectFieldLifecycle, redirectProxyFocus } from './field-lifecycle.js'

export interface DatePickerFieldBinding {
  /** The browser refused the empty required field: show the message. */
  invalid(): void
  /** The form was reset and nobody cancelled it: restore the start value, hide the message, and return the value to show. */
  reset(): string
}

/**
 * Validation and reset of a date picker whose field cannot be typed in. Browsers do not validate a read-only input, so
 * `.date-picker-proxy` carries `required`, and the focus it gets from the browser goes on to `.date-picker-input`.
 * Returns cleanup.
 */
export function connectDatePickerField(root: HTMLElement, binding: DatePickerFieldBinding): () => void {
  const events = new AbortController()
  const { signal } = events
  redirectProxyFocus(root, '.date-picker-proxy', signal, () => root.querySelector<HTMLInputElement>('.date-picker-input'))
  connectFieldLifecycle(root, signal, {
    leave() {},
    invalid: () => binding.invalid(),
    reset() {
      const value = binding.reset()
      // The browser emptied both inputs or put their `value` attribute back, which a framework does not notice.
      for (const input of root.querySelectorAll<HTMLInputElement>('.date-picker-input, .date-picker-proxy')) input.value = value
    },
    noValidateChange() {},
  })
  return () => events.abort()
}
