export type FormDraftStorageStatus = 'ok' | 'full' | 'blocked' | 'unavailable'

export type FormDraftStatus =
  | 'empty'
  | 'available'
  | 'restored'
  | 'discarded'
  | 'expired'
  | 'version-mismatch'
  | 'corrupted'

export interface FormDraftFilterOptions {
  /** Field names that must never be stored. */
  excludeFields?: readonly string[]
  /** Patterns matching field names that must never be stored. Pass `[]` to disable name heuristics (password/file inputs and File/Blob values are always excluded). */
  excludePatterns?: readonly RegExp[]
}

export interface FormDraftOptions<T> extends FormDraftFilterOptions {
  /** Storage key under which the draft envelope is persisted. */
  key: string
  /** Schema version. Drafts saved with a different version are discarded. Defaults to `1`. */
  version?: number | string
  /** Maximum age in milliseconds before a stored draft is discarded as expired. */
  maxAgeMs?: number
  /** Custom storage backend. Defaults to `window.localStorage`. */
  storage?: Storage | null
  /** Optional debounce delay in milliseconds for `save()`. Defaults to `0` (immediate). */
  debounceMs?: number
  /** Clock function returning epoch milliseconds. Defaults to `Date.now`. */
  now?: () => number
  /** Optional validator for parsed draft payloads. */
  validate?: (data: unknown) => data is T
}

export interface FormDraftSnapshot<T> {
  readonly status: FormDraftStatus
  readonly hasDraft: boolean
  readonly draft: T | null
  readonly savedAt: number | null
  readonly storageStatus: FormDraftStorageStatus
  readonly error: unknown
}

interface StoredDraftEnvelope {
  version: number | string
  savedAt: number
  data: unknown
}

const DEFAULT_EXCLUDE_PATTERNS: readonly RegExp[] = [
  /pass(?:word|wd|phrase|code)/i,
  /\b(?:cvv|cvc|csc|pin|secret|token)\b/i,
]

const SENSITIVE_AUTOCOMPLETE = new Set([
  'current-password',
  'new-password',
  'one-time-code',
  'cc-csc',
])

function isQuotaError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  const candidate = error as { name?: string; code?: number }
  return (
    candidate.name === 'QuotaExceededError' ||
    candidate.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    candidate.code === 22 ||
    candidate.code === 1014
  )
}

function isBinaryOrFile(value: unknown): boolean {
  if (typeof File !== 'undefined' && value instanceof File) return true
  if (typeof FileList !== 'undefined' && value instanceof FileList) return true
  if (typeof Blob !== 'undefined' && value instanceof Blob) return true
  return false
}

function isExcludedName(
  name: string,
  excludedSet: ReadonlySet<string>,
  patterns: readonly RegExp[],
): boolean {
  if (excludedSet.has(name)) return true
  for (const pattern of patterns) {
    if (pattern.test(name)) return true
  }
  return false
}

function sanitizeValue(
  value: unknown,
  excludedSet: ReadonlySet<string>,
  patterns: readonly RegExp[],
): unknown {
  if (isBinaryOrFile(value)) return undefined
  if (Array.isArray(value)) {
    const cleaned: unknown[] = []
    for (const item of value) {
      if (isBinaryOrFile(item)) continue
      const next = sanitizeValue(item, excludedSet, patterns)
      if (next !== undefined) cleaned.push(next)
    }
    return cleaned
  }
  if (value && typeof value === 'object') {
    const prototype = Object.getPrototypeOf(value)
    if (prototype !== Object.prototype && prototype !== null) return value
    const out: Record<string, unknown> = {}
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      if (isExcludedName(key, excludedSet, patterns)) continue
      if (isBinaryOrFile(entry)) continue
      const next = sanitizeValue(entry, excludedSet, patterns)
      if (next !== undefined) out[key] = next
    }
    return out
  }
  return value
}

/**
 * Remove excluded field names and any `File`, `FileList`, or `Blob` values
 * before persisting a form draft.
 */
export function sanitizeFormDraft<T>(data: T, options: FormDraftFilterOptions = {}): T {
  const excludedSet = new Set(options.excludeFields ?? [])
  const patterns = options.excludePatterns ?? DEFAULT_EXCLUDE_PATTERNS
  return sanitizeValue(data, excludedSet, patterns) as T
}

function hasSensitiveAutocomplete(element: Element): boolean {
  const raw = element.getAttribute('autocomplete')
  if (!raw) return false
  for (const token of raw.trim().toLowerCase().split(/\s+/)) {
    if (SENSITIVE_AUTOCOMPLETE.has(token)) return true
  }
  return false
}

/**
 * Extract safe, draftable values from an HTMLFormElement, unconditionally
 * skipping password fields, file inputs, sensitive autocomplete tokens,
 * buttons, and elements marked with `data-draft-ignore`.
 */
export function extractSafeFormValues(
  form: HTMLFormElement,
  options: FormDraftFilterOptions = {},
): Record<string, string | boolean | string[]> {
  const excludedSet = new Set(options.excludeFields ?? [])
  const patterns = options.excludePatterns ?? DEFAULT_EXCLUDE_PATTERNS
  const result: Record<string, string | boolean | string[]> = {}
  const checkboxCounts = new Map<string, number>()

  for (const control of Array.from(form.elements)) {
    if (
      typeof HTMLInputElement !== 'undefined' &&
      control instanceof HTMLInputElement &&
      control.type.toLowerCase() === 'checkbox' &&
      control.name
    ) {
      checkboxCounts.set(control.name, (checkboxCounts.get(control.name) ?? 0) + 1)
    }
  }

  for (const control of Array.from(form.elements)) {
    const named = control as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    const name = named.name
    if (!name) continue
    if (control.hasAttribute('data-draft-ignore')) continue
    if (hasSensitiveAutocomplete(control)) continue
    if (isExcludedName(name, excludedSet, patterns)) continue

    if (typeof HTMLInputElement !== 'undefined' && control instanceof HTMLInputElement) {
      const type = control.type.toLowerCase()
      if (type === 'password' || type === 'file' || type === 'submit' || type === 'button' || type === 'reset' || type === 'image') {
        continue
      }
      if (type === 'checkbox') {
        if ((checkboxCounts.get(name) ?? 0) > 1) {
          const existing = Array.isArray(result[name]) ? (result[name] as string[]) : []
          if (control.checked) existing.push(control.value)
          result[name] = existing
        } else {
          result[name] = control.checked
        }
        continue
      }
      if (type === 'radio') {
        if (control.checked) result[name] = control.value
        continue
      }
      result[name] = control.value
      continue
    }

    if (typeof HTMLSelectElement !== 'undefined' && control instanceof HTMLSelectElement) {
      if (control.multiple) {
        result[name] = Array.from(control.selectedOptions, option => option.value)
      } else {
        result[name] = control.value
      }
      continue
    }

    if (typeof HTMLTextAreaElement !== 'undefined' && control instanceof HTMLTextAreaElement) {
      result[name] = control.value
    }
  }

  return result
}

function resolveStorage(custom: Storage | null | undefined): { storage: Storage | null; status: FormDraftStorageStatus; error: unknown } {
  if (custom === null) return { storage: null, status: 'unavailable', error: null }
  if (custom !== undefined) return { storage: custom, status: 'ok', error: null }
  if (typeof window === 'undefined') return { storage: null, status: 'unavailable', error: null }
  try {
    const local = window.localStorage
    return local ? { storage: local, status: 'ok', error: null } : { storage: null, status: 'unavailable', error: null }
  } catch (error) {
    return { storage: null, status: 'blocked', error }
  }
}

/**
 * Framework-independent controller that saves versioned, time-limited form drafts,
 * refuses to persist passwords or files, tolerates full or blocked storage, and
 * offers valid stored drafts for restoration on later visits.
 */
export class FormDraftController<T extends Record<string, unknown> = Record<string, unknown>> {
  private readonly key: string
  private readonly version: number | string
  private readonly maxAgeMs: number | undefined
  private readonly customStorage: Storage | null | undefined
  private readonly excludeFields: readonly string[] | undefined
  private readonly excludePatterns: readonly RegExp[] | undefined
  private readonly debounceMs: number
  private readonly now: () => number
  private readonly validate: ((data: unknown) => data is T) | undefined
  private readonly listeners = new Set<() => void>()
  private debounceTimer: ReturnType<typeof setTimeout> | undefined
  private pendingValues: T | undefined
  private disposed = false
  private snapshot: FormDraftSnapshot<T>

  constructor(options: FormDraftOptions<T>) {
    this.key = options.key
    this.version = options.version ?? 1
    this.maxAgeMs = options.maxAgeMs
    this.customStorage = options.storage
    this.excludeFields = options.excludeFields
    this.excludePatterns = options.excludePatterns
    this.debounceMs = Number.isFinite(options.debounceMs) && (options.debounceMs ?? 0) > 0 ? options.debounceMs! : 0
    this.now = options.now ?? (() => Date.now())
    this.validate = options.validate
    this.snapshot = {
      status: 'empty',
      hasDraft: false,
      draft: null,
      savedAt: null,
      storageStatus: 'unavailable',
      error: null,
    }
    this.refresh(false)
  }

  private emit(next: FormDraftSnapshot<T>, notify = true): void {
    this.snapshot = next
    if (notify && !this.disposed) {
      for (const listener of this.listeners) listener()
    }
  }

  private removeFromStorage(storage: Storage): void {
    try {
      storage.removeItem(this.key)
    } catch {
      // Ignore storage cleanup errors when blocked.
    }
  }

  getSnapshot(): FormDraftSnapshot<T> {
    return this.snapshot
  }

  /** Re-read storage and check whether a valid, unexpired, matching-version draft is available to offer. */
  refresh(notify = true): FormDraftSnapshot<T> {
    const resolved = resolveStorage(this.customStorage)
    if (!resolved.storage) {
      this.emit({
        status: 'empty',
        hasDraft: false,
        draft: null,
        savedAt: null,
        storageStatus: resolved.status,
        error: resolved.error,
      }, notify)
      return this.snapshot
    }

    let raw: string | null
    try {
      raw = resolved.storage.getItem(this.key)
    } catch (error) {
      this.emit({
        status: 'empty',
        hasDraft: false,
        draft: null,
        savedAt: null,
        storageStatus: 'blocked',
        error,
      }, notify)
      return this.snapshot
    }

    if (raw === null) {
      this.emit({
        status: 'empty',
        hasDraft: false,
        draft: null,
        savedAt: null,
        storageStatus: 'ok',
        error: null,
      }, notify)
      return this.snapshot
    }

    let parsed: unknown
    try {
      parsed = JSON.parse(raw)
    } catch {
      this.removeFromStorage(resolved.storage)
      this.emit({
        status: 'corrupted',
        hasDraft: false,
        draft: null,
        savedAt: null,
        storageStatus: 'ok',
        error: null,
      }, notify)
      return this.snapshot
    }

    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !('version' in parsed) ||
      !('savedAt' in parsed) ||
      !('data' in parsed) ||
      typeof (parsed as StoredDraftEnvelope).savedAt !== 'number' ||
      !Number.isFinite((parsed as StoredDraftEnvelope).savedAt)
    ) {
      this.removeFromStorage(resolved.storage)
      this.emit({
        status: 'corrupted',
        hasDraft: false,
        draft: null,
        savedAt: null,
        storageStatus: 'ok',
        error: null,
      }, notify)
      return this.snapshot
    }

    const envelope = parsed as StoredDraftEnvelope
    if (envelope.version !== this.version) {
      this.removeFromStorage(resolved.storage)
      this.emit({
        status: 'version-mismatch',
        hasDraft: false,
        draft: null,
        savedAt: null,
        storageStatus: 'ok',
        error: null,
      }, notify)
      return this.snapshot
    }

    if (this.maxAgeMs !== undefined) {
      const age = this.now() - envelope.savedAt
      if (this.maxAgeMs <= 0 || age > this.maxAgeMs) {
        this.removeFromStorage(resolved.storage)
        this.emit({
          status: 'expired',
          hasDraft: false,
          draft: null,
          savedAt: null,
          storageStatus: 'ok',
          error: null,
        }, notify)
        return this.snapshot
      }
    }

    const sanitized = sanitizeFormDraft(envelope.data, {
      excludeFields: this.excludeFields,
      excludePatterns: this.excludePatterns,
    })

    if (this.validate && !this.validate(sanitized)) {
      this.removeFromStorage(resolved.storage)
      this.emit({
        status: 'corrupted',
        hasDraft: false,
        draft: null,
        savedAt: null,
        storageStatus: 'ok',
        error: null,
      }, notify)
      return this.snapshot
    }

    this.emit({
      status: 'available',
      hasDraft: true,
      draft: sanitized as T,
      savedAt: envelope.savedAt,
      storageStatus: 'ok',
      error: null,
    }, notify)
    return this.snapshot
  }

  /** Immediately sanitize and persist a draft payload. Returns `false` if storage is unavailable, full, or blocked. */
  saveNow(values: T): boolean {
    if (this.disposed) return false
    clearTimeout(this.debounceTimer)
    this.debounceTimer = undefined
    this.pendingValues = undefined

    const resolved = resolveStorage(this.customStorage)
    if (!resolved.storage) {
      this.emit({
        ...this.snapshot,
        storageStatus: resolved.status,
        error: resolved.error,
      })
      return false
    }

    const sanitized = sanitizeFormDraft(values, {
      excludeFields: this.excludeFields,
      excludePatterns: this.excludePatterns,
    })
    const savedAt = this.now()
    const envelope: StoredDraftEnvelope = {
      version: this.version,
      savedAt,
      data: sanitized,
    }

    try {
      resolved.storage.setItem(this.key, JSON.stringify(envelope))
      this.emit({
        ...this.snapshot,
        draft: sanitized,
        savedAt,
        storageStatus: 'ok',
        error: null,
      })
      return true
    } catch (error) {
      this.emit({
        ...this.snapshot,
        storageStatus: isQuotaError(error) ? 'full' : 'blocked',
        error,
      })
      return false
    }
  }

  /** Save a draft payload immediately or after `debounceMs`. */
  save(values: T): boolean {
    if (this.disposed) return false
    if (this.debounceMs <= 0) return this.saveNow(values)
    this.pendingValues = values
    clearTimeout(this.debounceTimer)
    this.debounceTimer = setTimeout(() => {
      const next = this.pendingValues
      this.debounceTimer = undefined
      this.pendingValues = undefined
      if (next !== undefined) this.saveNow(next)
    }, this.debounceMs)
    return true
  }

  /** Flush any pending debounced save immediately. */
  flush(): boolean {
    if (this.pendingValues === undefined) return false
    return this.saveNow(this.pendingValues)
  }

  /** Extract safe non-sensitive controls from an HTML form and save them as a draft. */
  saveForm(form: HTMLFormElement): boolean {
    const values = extractSafeFormValues(form, {
      excludeFields: this.excludeFields,
      excludePatterns: this.excludePatterns,
    })
    return this.save(values as unknown as T)
  }

  /** Accept the offered draft and return its sanitized values, or `null` if none is available. */
  restore(): T | null {
    if (this.disposed || !this.snapshot.hasDraft || this.snapshot.draft === null) return null
    const restored = this.snapshot.draft
    this.emit({
      ...this.snapshot,
      status: 'restored',
      hasDraft: false,
    })
    return restored
  }

  /** Reject and delete the offered draft from storage. */
  discard(): void {
    if (this.disposed) return
    clearTimeout(this.debounceTimer)
    this.debounceTimer = undefined
    this.pendingValues = undefined
    const resolved = resolveStorage(this.customStorage)
    if (resolved.storage) this.removeFromStorage(resolved.storage)
    this.emit({
      status: 'discarded',
      hasDraft: false,
      draft: null,
      savedAt: null,
      storageStatus: resolved.status,
      error: resolved.error,
    })
  }

  /** Clear the stored draft (for example after a successful form submission). */
  clear(): void {
    if (this.disposed) return
    clearTimeout(this.debounceTimer)
    this.debounceTimer = undefined
    this.pendingValues = undefined
    const resolved = resolveStorage(this.customStorage)
    if (resolved.storage) this.removeFromStorage(resolved.storage)
    this.emit({
      status: 'empty',
      hasDraft: false,
      draft: null,
      savedAt: null,
      storageStatus: resolved.status,
      error: resolved.error,
    })
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  dispose(): void {
    if (this.disposed) return
    this.disposed = true
    clearTimeout(this.debounceTimer)
    this.debounceTimer = undefined
    this.pendingValues = undefined
    this.listeners.clear()
  }
}

export function createFormDraft<T extends Record<string, unknown> = Record<string, unknown>>(
  options: FormDraftOptions<T>,
): FormDraftController<T> {
  return new FormDraftController(options)
}
