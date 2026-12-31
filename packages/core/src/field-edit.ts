/**
 * An edit that a controlled field shows while its owner decides.
 * Writing the old value back at once and the accepted one later would move the caret to the end on every key.
 */
export class PendingEdit<T> {
  private edit: { value: T } | undefined
  private owned: T | undefined

  constructor(owned: T | undefined, private readonly equal: (first: T, second: T) => boolean = Object.is) {
    this.owned = owned
  }

  /** The edit waiting for an answer, otherwise what the owner supplied. */
  read(owned: T): T { return this.edit ? this.edit.value : owned }

  request(value: T): void { this.edit = { value } }

  /** A new owner value answers the edit, whatever it is. */
  sync(owned: T | undefined): void {
    const same = owned === undefined || this.owned === undefined ? owned === this.owned : this.equal(owned, this.owned)
    this.owned = owned
    if (!same || (this.edit && owned !== undefined && this.equal(owned, this.edit.value))) this.edit = undefined
  }

  /** Forgets the edit. Returns true when there was one, so its text must be taken off the screen. */
  drop(): boolean {
    const waiting = this.edit !== undefined
    this.edit = undefined
    return waiting
  }
}

/** Returns a function that runs `settle` in a later task, after every framework has rendered the owner's answer. */
export function connectEditSettling(signal: AbortSignal, settle: () => void): () => void {
  let task: ReturnType<typeof setTimeout> | undefined
  signal.addEventListener('abort', () => clearTimeout(task), { once: true })
  return () => {
    clearTimeout(task)
    task = setTimeout(settle, 0)
  }
}

let renderHooks: WeakMap<HTMLElement, () => void> | undefined

/** Runs `hook` after each render of the field, for work that must not happen while a framework is rendering. */
export function connectFieldRender(root: HTMLElement, signal: AbortSignal, hook: () => void): void {
  const hooks = renderHooks ??= new WeakMap()
  hooks.set(root, hook)
  signal.addEventListener('abort', () => { if (hooks.get(root) === hook) hooks.delete(root) }, { once: true })
}

/** Called by the `sync` function that every adapter runs after a render. */
export function fieldRendered(root: HTMLElement): void { renderHooks?.get(root)?.() }

/**
 * Moves the focus once a render has added or removed elements. `find` returns nothing while the page is out of date:
 * Angular renders in a later task, so the first try can be too early.
 */
export function focusAfterRender(signal: AbortSignal, find: () => HTMLElement | null | undefined): void {
  const focus = () => {
    if (signal.aborted) return
    const target = find()
    if (target && target !== document.activeElement) target.focus()
  }
  queueMicrotask(focus)
  setTimeout(focus, 0)
}
