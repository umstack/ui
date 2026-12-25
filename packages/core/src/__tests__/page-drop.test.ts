import { afterEach, describe, expect, it, vi } from 'vitest'
import { observePageDrop } from '../page-drop.js'

function dragEvent(type: string, dataTransfer: Partial<DataTransfer> | null = null, init: Partial<DragEvent> = {}) {
  const event = new Event(type, { bubbles: true, cancelable: true }) as DragEvent
  Object.defineProperty(event, 'dataTransfer', { value: dataTransfer })
  Object.defineProperty(event, 'relatedTarget', { value: init.relatedTarget ?? null })
  Object.defineProperty(event, 'clientX', { value: init.clientX ?? 100 })
  Object.defineProperty(event, 'clientY', { value: init.clientY ?? 100 })
  return event
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('observePageDrop', () => {
  it('tracks nested dragenter/dragleave, ignores non-file drags, and validates accepted/rejected files', () => {
    const onDraggingChange = vi.fn()
    const onDrop = vi.fn()
    const onReject = vi.fn()

    const stop = observePageDrop({
      accept: 'image/*,.pdf',
      maxSize: 1024,
      onDraggingChange,
      onDrop,
      onReject,
    })

    // Non-file drag (text selection) must be ignored
    const textDrag = dragEvent('dragenter', { types: ['text/plain'] as unknown as readonly string[] })
    window.dispatchEvent(textDrag)
    expect(textDrag.defaultPrevented).toBe(false)
    expect(onDraggingChange).not.toHaveBeenCalled()

    // File drag enters twice (window + nested child) and leaves once -> still dragging
    const fileTransfer = { types: ['Files'] as unknown as readonly string[] }
    const enter1 = dragEvent('dragenter', fileTransfer)
    window.dispatchEvent(enter1)
    expect(enter1.defaultPrevented).toBe(true)
    expect(onDraggingChange).toHaveBeenLastCalledWith(true)

    window.dispatchEvent(dragEvent('dragenter', fileTransfer))
    window.dispatchEvent(dragEvent('dragleave', fileTransfer, { relatedTarget: document.body }))
    expect(onDraggingChange).toHaveBeenCalledTimes(1)

    // Drop mixed files: one valid image, one wrong type, one too large
    const ok = new File(['abc'], 'photo.png', { type: 'image/png' })
    const badType = new File(['hello'], 'notes.txt', { type: 'text/plain' })
    const tooBig = new File([new Uint8Array(2048)], 'big.pdf', { type: 'application/pdf' })

    const drop = dragEvent('drop', {
      types: ['Files'] as unknown as readonly string[],
      files: [ok, badType, tooBig] as unknown as FileList,
    })
    window.dispatchEvent(drop)
    expect(drop.defaultPrevented).toBe(true)
    expect(onDraggingChange).toHaveBeenLastCalledWith(false)
    expect(onDrop).toHaveBeenCalledTimes(1)
    expect(onDrop.mock.calls[0]![0]).toEqual([ok])
    expect(onReject).toHaveBeenCalledTimes(1)
    expect(onReject.mock.calls[0]![0]).toEqual([
      { file: badType, reason: 'type' },
      { file: tooBig, reason: 'size' },
    ])

    // Window blur resets active drag overlay
    window.dispatchEvent(dragEvent('dragenter', fileTransfer))
    expect(onDraggingChange).toHaveBeenLastCalledWith(true)
    window.dispatchEvent(new Event('blur'))
    expect(onDraggingChange).toHaveBeenLastCalledWith(false)

    stop()
  })

  it('leaves files to a drop zone inside the page and still closes the overlay', () => {
    const zone = document.createElement('div')
    document.body.append(zone)
    const onDrop = vi.fn()
    const onDraggingChange = vi.fn()
    const stop = observePageDrop({ onDrop, onDraggingChange })
    const transfer = { types: ['Files'], files: [new File(['x'], 'x.png')] as unknown as FileList }
    for (const take of [(event: Event) => event.preventDefault(), (event: Event) => event.stopPropagation()]) {
      zone.addEventListener('drop', take, { once: true })
      zone.dispatchEvent(dragEvent('dragenter', transfer))
      zone.dispatchEvent(dragEvent('drop', transfer))
      expect(onDraggingChange).toHaveBeenLastCalledWith(false)
    }
    expect(onDrop).not.toHaveBeenCalled()
    zone.dispatchEvent(dragEvent('drop', transfer))
    expect(onDrop).toHaveBeenCalledTimes(1)
    stop()
    zone.remove()
  })
})
