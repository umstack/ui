import { vi } from 'vitest'

/** `form.reset()`, and then the task in which fields react to it: after the listeners that may still cancel it. */
export async function resetForm(form: HTMLFormElement): Promise<void> {
  form.reset()
  if (vi.isFakeTimers()) await vi.advanceTimersByTimeAsync(0)
  else await new Promise<void>(resolve => { setTimeout(resolve, 0) })
}
