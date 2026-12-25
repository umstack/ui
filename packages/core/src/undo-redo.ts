export interface UndoRedoOptions<T> {
  /** Maximum number of past snapshots to retain. Defaults to `100`. */
  limit?: number
  /** Consecutive edits within this window (ms) are grouped into one undo step. Defaults to `500` (`0` disables grouping). */
  groupWindowMs?: number
  /** Equality check to ignore no-op updates. Defaults to `Object.is`. */
  isEqual?: (a: T, b: T) => boolean
  /** Clock function returning milliseconds. Defaults to `Date.now`. */
  now?: () => number
}

export interface UndoRedoSetOptions {
  /** Set `false` to force a new history step even within `groupWindowMs`. */
  group?: boolean
  /** Separate grouping bucket (for example, field name). Different keys start a new step. */
  groupKey?: string
}

export interface UndoRedoSnapshot<T> {
  readonly value: T
  readonly canUndo: boolean
  readonly canRedo: boolean
  readonly pastCount: number
  readonly futureCount: number
}

/**
 * Undo/redo history controller with bounded stack size and automatic grouping
 * of rapid sequential changes.
 */
export class UndoRedoController<T> {
  private readonly limit: number
  private readonly groupWindowMs: number
  private readonly isEqual: (a: T, b: T) => boolean
  private readonly now: () => number
  private past: T[] = []
  private present: T
  private future: T[] = []
  private lastGroupAt: number | null = null
  private lastGroupKey: string | undefined
  private readonly listeners = new Set<() => void>()
  private snapshot: UndoRedoSnapshot<T>

  constructor(initialValue: T, options: UndoRedoOptions<T> = {}) {
    this.limit = Number.isFinite(options.limit) && (options.limit ?? 100) >= 0 ? Math.floor(options.limit!) : 100
    this.groupWindowMs = Number.isFinite(options.groupWindowMs) && (options.groupWindowMs ?? 500) >= 0
      ? options.groupWindowMs!
      : 500
    this.isEqual = options.isEqual ?? Object.is
    this.now = options.now ?? (() => Date.now())
    this.present = initialValue
    this.snapshot = this.buildSnapshot()
  }

  private buildSnapshot(): UndoRedoSnapshot<T> {
    return {
      value: this.present,
      canUndo: this.past.length > 0,
      canRedo: this.future.length > 0,
      pastCount: this.past.length,
      futureCount: this.future.length,
    }
  }

  private emit(): void {
    this.snapshot = this.buildSnapshot()
    for (const listener of this.listeners) listener()
  }

  getSnapshot(): UndoRedoSnapshot<T> {
    return this.snapshot
  }

  set(next: T | ((previous: T) => T), options: UndoRedoSetOptions = {}): void {
    const resolved = typeof next === 'function' ? (next as (previous: T) => T)(this.present) : next
    if (this.isEqual(this.present, resolved)) return

    const timestamp = this.now()
    const allowGroup = options.group !== false && this.groupWindowMs > 0
    const sameBucket =
      allowGroup &&
      this.lastGroupAt !== null &&
      timestamp - this.lastGroupAt <= this.groupWindowMs &&
      options.groupKey === this.lastGroupKey &&
      this.past.length > 0

    if (!sameBucket) {
      if (this.limit > 0) {
        this.past.push(this.present)
        if (this.past.length > this.limit) {
          this.past.splice(0, this.past.length - this.limit)
        }
      }
    }

    this.present = resolved
    this.future = []
    this.lastGroupAt = allowGroup ? timestamp : null
    this.lastGroupKey = allowGroup ? options.groupKey : undefined
    this.emit()
  }

  undo(): T {
    if (this.past.length === 0) return this.present
    const previous = this.past.pop()!
    this.future.unshift(this.present)
    this.present = previous
    this.lastGroupAt = null
    this.lastGroupKey = undefined
    this.emit()
    return this.present
  }

  redo(): T {
    if (this.future.length === 0) return this.present
    const next = this.future.shift()!
    if (this.limit > 0) {
      this.past.push(this.present)
      if (this.past.length > this.limit) {
        this.past.splice(0, this.past.length - this.limit)
      }
    }
    this.present = next
    this.lastGroupAt = null
    this.lastGroupKey = undefined
    this.emit()
    return this.present
  }

  /** Close the current grouping window so the next change creates a separate undo step. */
  commitGroup(): void {
    this.lastGroupAt = null
    this.lastGroupKey = undefined
  }

  /** Replace current value and clear both undo and redo stacks. */
  reset(nextValue: T): void {
    this.past = []
    this.future = []
    this.present = nextValue
    this.lastGroupAt = null
    this.lastGroupKey = undefined
    this.emit()
  }

  /** Keep current value while clearing undo and redo history. */
  clearHistory(): void {
    if (this.past.length === 0 && this.future.length === 0) return
    this.past = []
    this.future = []
    this.lastGroupAt = null
    this.lastGroupKey = undefined
    this.emit()
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  dispose(): void {
    this.listeners.clear()
  }
}

export function createUndoRedo<T>(initialValue: T, options?: UndoRedoOptions<T>): UndoRedoController<T> {
  return new UndoRedoController(initialValue, options)
}
