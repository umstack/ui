import { afterEach, describe, expect, it, vi } from 'vitest'
import { extractClipboardImages, observePasteImage } from '../paste-image.js'

function pasteEvent(clipboardData: Partial<DataTransfer> | null) {
  const event = new Event('paste', { bubbles: true, cancelable: true }) as ClipboardEvent
  Object.defineProperty(event, 'clipboardData', { value: clipboardData })
  return event
}

afterEach(() => {
  document.body.replaceChildren()
})

describe('observePasteImage', () => {
  it('extracts clipboard images without duplicates and leaves plain-text pastes untouched', () => {
    const png = new File(['img'], 'screenshot.png', { type: 'image/png' })
    const txt = new File(['hello'], 'readme.txt', { type: 'text/plain' })

    const fromItems = extractClipboardImages({
      items: [
        { kind: 'file', type: 'image/png', getAsFile: () => png },
        { kind: 'file', type: 'image/png', getAsFile: () => png },
        { kind: 'file', type: 'text/plain', getAsFile: () => txt },
      ] as unknown as DataTransferItemList,
      files: [png, txt] as unknown as FileList,
    } as DataTransfer)
    expect(fromItems).toEqual([png])

    const onPaste = vi.fn()
    const onReject = vi.fn()
    const stop = observePasteImage({ accept: 'image/png', maxSize: 100, onPaste, onReject })

    // Plain-text paste must NOT preventDefault or invoke callbacks
    const textPaste = pasteEvent({
      items: [{ kind: 'string', type: 'text/plain', getAsFile: () => null }] as unknown as DataTransferItemList,
      files: [] as unknown as FileList,
    })
    document.dispatchEvent(textPaste)
    expect(textPaste.defaultPrevented).toBe(false)
    expect(onPaste).not.toHaveBeenCalled()

    // Image paste prevents default and validates type/size
    const jpg = new File(['jpg'], 'photo.jpg', { type: 'image/jpeg' })
    const imgPaste = pasteEvent({
      items: [] as unknown as DataTransferItemList,
      files: [png, jpg] as unknown as FileList,
    })
    document.dispatchEvent(imgPaste)
    expect(imgPaste.defaultPrevented).toBe(true)
    expect(onPaste).toHaveBeenCalledTimes(1)
    expect(onPaste.mock.calls[0]![0]).toEqual([png])
    expect(onReject).toHaveBeenCalledTimes(1)
    expect(onReject.mock.calls[0]![0]).toEqual([{ file: jpg, reason: 'type' }])

    stop()
  })

  it('allows pasting images inside inputs by default and skips them when ignoreInputs is true', () => {
    const input = document.createElement('textarea')
    document.body.append(input)
    const png = new File(['img'], 'clip.png', { type: 'image/png' })

    const onPasteAllowed = vi.fn()
    const stopAllowed = observePasteImage({ onPaste: onPasteAllowed })
    input.dispatchEvent(pasteEvent({ files: [png] as unknown as FileList }))
    expect(onPasteAllowed).toHaveBeenCalledTimes(1)
    stopAllowed()

    const onPasteIgnored = vi.fn()
    const stopIgnored = observePasteImage({ ignoreInputs: true, onPaste: onPasteIgnored })
    const ev = pasteEvent({ files: [png] as unknown as FileList })
    input.dispatchEvent(ev)
    expect(ev.defaultPrevented).toBe(false)
    expect(onPasteIgnored).not.toHaveBeenCalled()
    stopIgnored()
  })

  it('lets a text field receive text that an office app copied together with its picture', () => {
    const field = document.createElement('textarea')
    document.body.append(field)
    const files = [new File(['img'], 'image.png', { type: 'image/png' })] as unknown as FileList
    const clipboard = { files, getData: (type: string) => (type === 'text/plain' ? 'Оцінка\t95' : '') }
    const onPaste = vi.fn()
    const stop = observePasteImage({ onPaste })

    const inField = pasteEvent(clipboard)
    field.dispatchEvent(inField)
    expect(inField.defaultPrevented).toBe(false)
    expect(onPaste).not.toHaveBeenCalled()

    document.body.dispatchEvent(pasteEvent(clipboard))
    expect(onPaste).toHaveBeenCalledTimes(1)
    stop()
  })
})
