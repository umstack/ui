import type { ValidationBehavior } from './types.js'
import { selectUploadFiles } from './upload.js'

/** A picture or sound: a file in memory, or the address of one that is already stored. */
export type MediaFileSource = Blob | string

/** Common names of the types browsers record and draw. */
const extensions: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'audio/webm': 'webm',
  'audio/mp4': 'm4a',
  'audio/ogg': 'ogg',
  'audio/mpeg': 'mp3',
  'audio/wav': 'wav',
}

/** Wraps recorded or drawn data as a file with an honest type and extension. */
export function namedMediaFile(blob: Blob, stem: string, fallbackType: string): File {
  // A recorder answers `audio/webm;codecs=opus`. Servers and `accept` lists compare the plain type.
  const type = (blob.type || fallbackType).split(';')[0]!.trim().toLowerCase()
  const extension = extensions[type]
  return new File([blob], extension ? `${stem}.${extension}` : stem, { type })
}

export function mediaFileStem(source: MediaFileSource, fallback: string): string {
  const name = source instanceof File ? source.name : ''
  return name.replace(/\.[^.]*$/, '').trim() || fallback
}

export function mediaFileProblem(file: File, options: { accept: string; maxSize?: number }): 'type' | 'size' | undefined {
  const reason = selectUploadFiles([], [file], options).rejected[0]?.reason
  return reason === 'count' ? undefined : reason
}

/**
 * Object address of the one file a field shows. An address keeps the whole file in memory until it is
 * revoked, so it exists only while the field is connected and is revoked when another file takes its place.
 */
export class ObjectUrlSlot {
  private connected = false
  private current: { blob: Blob; url: string } | undefined

  open(): void { this.connected = true }

  close(): void {
    this.connected = false
    this.release()
  }

  /** Address for an element. A file has none before the field is connected, for example on a server. */
  urlOf(source: MediaFileSource | undefined): string {
    if (source !== undefined && typeof source !== 'string' && this.connected) {
      if (this.current?.blob !== source) {
        this.release()
        this.current = { blob: source, url: URL.createObjectURL(source) }
      }
      return this.current!.url
    }
    this.release()
    return typeof source === 'string' ? source : ''
  }

  private release(): void {
    if (this.current) URL.revokeObjectURL(this.current.url)
    this.current = undefined
  }
}

/**
 * Adds a file to the owning form while the browser collects its data, for a submit and for `new FormData(form)`.
 * `input` is the field's native file input; its `data-name` holds the field name. `undefined` adds nothing.
 */
export function connectFormFile(
  root: HTMLElement,
  signal: AbortSignal,
  input: () => HTMLInputElement | null,
  file: () => File | undefined,
): void {
  root.closest('form')?.addEventListener('formdata', event => {
    const control = input()
    const name = control?.dataset.name
    // `:disabled` also covers a disabled fieldset, exactly like native controls.
    if (!name || control.matches(':disabled')) return
    const value = file()
    if (value) event.formData.append(name, value)
  }, { signal })
}

/** What a native file input sends when nothing is chosen. Marks a stored file that the person removed. */
export function emptyFormFile(): File {
  return new File([], '', { type: 'application/octet-stream' })
}

/** Runs `leave` when the page goes away, and with `gone: false` when it is only no longer visible. */
export function connectPageLeave(signal: AbortSignal, leave: (gone: boolean) => void): void {
  window.addEventListener('pagehide', () => leave(true), { signal })
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') leave(false)
  }, { signal })
}

/** Moves focus to the first usable control when the focused one was just hidden or disabled. */
export function keepFieldFocus(root: HTMLElement, selectors: (focused: HTMLElement) => readonly string[]): void {
  const focused = document.activeElement
  if (!(focused instanceof HTMLElement) || !root.contains(focused)) return
  if (!focused.closest('[hidden]') && !focused.matches(':disabled')) return
  for (const selector of selectors(focused)) {
    const next = root.querySelector<HTMLElement>(`${selector}:not([hidden], :disabled)`)
    if (next) {
      next.focus()
      return
    }
  }
}

/**
 * Native validity of the file input. `blocker` is the reason why a file is not ready yet. It runs before
 * the change callback too, because the callback may submit the form at once.
 */
export function syncFileValidity(
  input: HTMLInputElement | null,
  view: { behavior: ValidationBehavior; inputRequired: boolean; blocker: string; labels: { required: string } },
): void {
  if (!input) return
  const native = view.behavior === 'native'
  input.required = native && view.inputRequired
  // The browser's own text asks to choose a file, but a photo, a recording or a mark is an answer too.
  input.setCustomValidity(native ? view.blocker || (view.inputRequired ? view.labels.required : '') : '')
}
