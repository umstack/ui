import { selectUploadFiles } from './upload.js'
import type { RejectedFile, UploadOptions } from './upload.js'

export interface PageDropOptions extends UploadOptions {
  /** Target to listen on. Defaults to `window` so files can be dropped anywhere on the page. */
  target?: EventTarget
  /** Disables drag-and-drop interception. */
  disabled?: boolean
  /** Called with accepted files after validation against `accept`, `multiple`, `maxFiles`, and `maxSize`. */
  onDrop?: (files: File[], event: DragEvent) => void
  /** Called when one or more dropped files fail type, size, or count checks. */
  onReject?: (rejected: RejectedFile[], event: DragEvent) => void
  /** Called when a file drag enters or leaves the page target so a visible drop overlay can be shown. */
  onDraggingChange?: (dragging: boolean) => void
}

function hasDraggedFiles(event: DragEvent): boolean {
  const transfer = event.dataTransfer
  if (!transfer) return false
  if (transfer.types && Array.from(transfer.types).includes('Files')) return true
  if (transfer.items && Array.from(transfer.items).some(item => item.kind === 'file')) return true
  return Boolean(transfer.files && transfer.files.length > 0)
}

/**
 * Listen for file drops anywhere on the page (or a custom target), filtering out non-file drags,
 * validating dropped files via `selectUploadFiles`, and reporting dragging state for a visible drop overlay.
 * Files that a nested drop zone such as FileUpload accepts stay with that zone.
 */
export function observePageDrop(options: PageDropOptions | (() => PageDropOptions)): () => void {
  if (typeof window === 'undefined') return () => {}

  const readOptions = (): PageDropOptions => (typeof options === 'function' ? options() : options)
  const target = readOptions().target ?? window
  const events = new AbortController()
  const { signal } = events

  let depth = 0
  let dragging = false

  const setDragging = (next: boolean, opts = readOptions()) => {
    if (dragging === next) return
    dragging = next
    opts.onDraggingChange?.(next)
  }

  const reset = () => {
    depth = 0
    setDragging(false)
  }

  target.addEventListener('dragenter', raw => {
    const event = raw as DragEvent
    const opts = readOptions()
    if (opts.disabled || !hasDraggedFiles(event)) return
    event.preventDefault()
    depth++
    setDragging(true, opts)
  }, { signal })

  target.addEventListener('dragover', raw => {
    const event = raw as DragEvent
    const opts = readOptions()
    if (opts.disabled || !hasDraggedFiles(event)) return
    event.preventDefault()
    if (event.dataTransfer) {
      try { event.dataTransfer.dropEffect = 'copy' } catch { /* read-only in some test shims */ }
    }
    if (!dragging) {
      depth = Math.max(1, depth)
      setDragging(true, opts)
    }
  }, { signal })

  target.addEventListener('dragleave', raw => {
    const event = raw as DragEvent
    if (!dragging) return
    depth = Math.max(0, depth - 1)
    const leftWindow = event.relatedTarget === null
      && (event.clientX <= 0 || event.clientY <= 0
        || event.clientX >= window.innerWidth || event.clientY >= window.innerHeight)
    if (depth === 0 || leftWindow) {
      depth = 0
      setDragging(false)
    }
  }, { signal })

  // Capture: the overlay also closes when a nested drop zone stops the event.
  target.addEventListener('drop', reset, { capture: true, signal })

  target.addEventListener('drop', raw => {
    const event = raw as DragEvent
    const opts = readOptions()
    // A drop zone inside the page that took the files has already prevented the default.
    if (opts.disabled || event.defaultPrevented || !hasDraggedFiles(event)) return
    event.preventDefault()

    const incoming = Array.from(event.dataTransfer?.files ?? [])
    if (incoming.length === 0) return

    const result = selectUploadFiles([], incoming, {
      accept: opts.accept,
      multiple: opts.multiple ?? true,
      maxFiles: opts.maxFiles,
      maxSize: opts.maxSize,
    })
    if (result.files.length > 0) opts.onDrop?.(result.files, event)
    if (result.rejected.length > 0) opts.onReject?.(result.rejected, event)
  }, { signal })

  window.addEventListener('blur', reset, { signal })

  return () => {
    events.abort()
    reset()
  }
}
