export interface FieldLifecycleHandlers {
  /** Focus left the whole field, not just moved between its controls. */
  leave(): void
  /** The browser rejected a control during validation. */
  invalid(): void
  /** The owning form finished a native reset that nobody cancelled. */
  reset(): void
  /** Called on connect and again whenever the form's `novalidate` changes. */
  noValidateChange(noValidate: boolean): void
}

/** Focus, validation, reset, and `novalidate` handling shared by fields made of several native controls. */
export function connectFieldLifecycle(root: HTMLElement, signal: AbortSignal, handlers: FieldLifecycleHandlers): void {
  root.addEventListener('focusout', event => {
    if (event.relatedTarget instanceof Node && root.contains(event.relatedTarget)) return
    queueMicrotask(() => {
      // Opening a native picker or switching windows keeps the same active element.
      if (signal.aborted || root.contains(document.activeElement)) return
      handlers.leave()
    })
  }, { signal })
  // `invalid` does not bubble. The browser still focuses the field and shows its own message.
  root.addEventListener('invalid', () => handlers.invalid(), { capture: true, signal })

  const form = root.closest('form')
  if (!form) return
  const resets = new Set<ReturnType<typeof setTimeout>>()
  form.addEventListener('reset', event => {
    // Wait for later listeners, which may cancel, and for the browser's own reset.
    const task = setTimeout(() => {
      resets.delete(task)
      if (!event.defaultPrevented) handlers.reset()
    }, 0)
    resets.add(task)
  }, { signal })
  const observer = new MutationObserver(() => handlers.noValidateChange(form.noValidate))
  observer.observe(form, { attributes: true, attributeFilter: ['novalidate'] })
  signal.addEventListener('abort', () => {
    observer.disconnect()
    for (const task of resets) clearTimeout(task)
    resets.clear()
  }, { once: true })
  handlers.noValidateChange(form.noValidate)
}

/**
 * The browser focuses the first invalid control of a form, which can be the invisible proxy that carries the
 * validity of a composite field. Passes that focus on to a control the person can see and use.
 */
export function redirectProxyFocus(root: HTMLElement, selector: string, signal: AbortSignal, target: () => HTMLElement | null | undefined): void {
  root.addEventListener('focusin', event => {
    if (event.target instanceof Element && event.target.matches(selector)) target()?.focus()
  }, { signal })
}

/** Marks a control of a composite field as the one with the error, and points it to the error text. */
export function setFieldError(control: HTMLElement, errorId: string, invalid: boolean): void {
  const ids = (control.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(id => id && id !== errorId)
  if (invalid) ids.push(errorId)
  const describedBy = ids.join(' ')
  if (describedBy !== (control.getAttribute('aria-describedby') ?? '')) {
    if (describedBy) control.setAttribute('aria-describedby', describedBy)
    else control.removeAttribute('aria-describedby')
  }
  if (invalid && control.getAttribute('aria-invalid') !== 'true') control.setAttribute('aria-invalid', 'true')
  if (!invalid && control.hasAttribute('aria-invalid')) control.removeAttribute('aria-invalid')
}
