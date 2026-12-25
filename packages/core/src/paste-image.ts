import { selectUploadFiles } from './upload.js'
import type { RejectedFile, UploadOptions } from './upload.js'

export interface PasteImageOptions extends UploadOptions {
  /** Target to listen on. Defaults to `document`. */
  target?: EventTarget
  /** Disables clipboard image interception. */
  disabled?: boolean
  /** Ignore paste events inside text inputs, textareas, and contenteditable elements. Defaults to `false`. */
  ignoreInputs?: boolean
  /** Prevent default paste handling when image files are found. Defaults to `true`. */
  preventDefault?: boolean
  /** Called with accepted pasted image files. */
  onPaste?: (files: File[], event: ClipboardEvent) => void
  /** Called when pasted image files fail `accept`, `maxSize`, or `maxFiles` checks. */
  onReject?: (rejected: RejectedFile[], event: ClipboardEvent) => void
}

const IMAGE_EXTENSION = /\.(png|jpe?g|gif|webp|avif|svg|bmp|ico|heic|heif)$/i

function isImageFile(file: File): boolean {
  if (file.type) return file.type.toLowerCase().startsWith('image/')
  return IMAGE_EXTENSION.test(file.name)
}

function isEditableTarget(event: Event): boolean {
  const target = event.composedPath()[0] ?? event.target
  if (!(target instanceof HTMLElement)) return false
  if (target instanceof HTMLInputElement) {
    return !['button', 'checkbox', 'color', 'file', 'image', 'radio', 'range', 'reset', 'submit'].includes(target.type)
  }
  return target instanceof HTMLTextAreaElement || target.isContentEditable
}

/** Extract image `File` objects from a clipboard `DataTransfer`, deduplicating `items` and `files`. */
export function extractClipboardImages(data: DataTransfer | null | undefined): File[] {
  if (!data) return []
  const images: File[] = []
  const seen = new Set<File>()

  const pushIfImage = (file: File | null | undefined) => {
    if (!file || seen.has(file) || !isImageFile(file)) return
    seen.add(file)
    images.push(file)
  }

  if (data.items && data.items.length > 0) {
    for (const item of Array.from(data.items)) {
      if (item.kind === 'file') {
        pushIfImage(item.getAsFile())
      }
    }
  }

  if (images.length === 0 && data.files && data.files.length > 0) {
    for (const file of Array.from(data.files)) {
      pushIfImage(file)
    }
  }

  return images
}

/**
 * Listen for pasted clipboard images (e.g. screenshots or copied graphics) and validate them.
 * Plain-text pastes pass through untouched without calling `preventDefault`.
 */
export function observePasteImage(options: PasteImageOptions | (() => PasteImageOptions)): () => void {
  if (typeof document === 'undefined') return () => {}

  const readOptions = (): PasteImageOptions => (typeof options === 'function' ? options() : options)
  const target = readOptions().target ?? document
  const events = new AbortController()
  const { signal } = events

  target.addEventListener('paste', raw => {
    const event = raw as ClipboardEvent
    const opts = readOptions()
    if (opts.disabled || event.defaultPrevented) return
    if (opts.ignoreInputs && isEditableTarget(event)) return

    const images = extractClipboardImages(event.clipboardData)
    if (images.length === 0) return

    if (opts.preventDefault !== false) event.preventDefault()

    const result = selectUploadFiles([], images, {
      accept: opts.accept ?? 'image/*',
      multiple: opts.multiple ?? true,
      maxFiles: opts.maxFiles,
      maxSize: opts.maxSize,
    })
    if (result.files.length > 0) opts.onPaste?.(result.files, event)
    if (result.rejected.length > 0) opts.onReject?.(result.rejected, event)
  }, { signal })

  return () => {
    events.abort()
  }
}
