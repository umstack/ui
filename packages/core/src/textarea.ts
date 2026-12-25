/** A value that a person typed, with the selection that belonged to it. */
export interface TypedText {
  value: string
  start: number
  end: number
}

/** A textarea reports line ends as `\n` only, so the state must compare the same text. */
export const normalizeLineEnds = (value: string): string => value.includes('\r') ? value.replace(/\r\n?/g, '\n') : value

export const readTyped = (textarea: HTMLTextAreaElement): TypedText =>
  ({ value: textarea.value, start: textarea.selectionStart, end: textarea.selectionEnd })

/** Shows the accepted value. Setting it moves the caret to the end, so the selection is put back. */
export function writeTextarea(textarea: HTMLTextAreaElement, value: string, typed: TypedText | undefined): void {
  if (textarea.value === value) return
  const { selectionStart, selectionEnd } = typed?.value === value
    ? { selectionStart: typed.start, selectionEnd: typed.end }
    : textarea
  textarea.value = value
  if (document.activeElement === textarea) textarea.setSelectionRange(selectionStart, selectionEnd)
}

/**
 * Edits the text as if the person had typed it: the browser's own undo keeps working, and one `input` event follows.
 * Returns false when the result would be longer than `maxlength`.
 */
export function editTextarea(textarea: HTMLTextAreaElement, next: string, selectionStart: number, selectionEnd: number): boolean {
  const { value, maxLength } = textarea
  if (maxLength >= 0 && next.length > maxLength && next.length > value.length) return false
  textarea.focus()
  if (next !== value) {
    let start = 0
    while (start < value.length && start < next.length && value[start] === next[start]) start++
    let end = 0
    while (end < value.length - start && end < next.length - start && value.at(-1 - end) === next.at(-1 - end)) end++
    const text = next.slice(start, next.length - end)
    textarea.setSelectionRange(start, value.length - end)
    // Deprecated, and still the only way to edit a field without clearing its undo history.
    const native = text ? document.execCommand?.('insertText', false, text) : document.execCommand?.('delete')
    if (!native || textarea.value !== next) {
      textarea.value = next
      textarea.setSelectionRange(selectionStart, selectionEnd)
      textarea.dispatchEvent(new Event('input', { bubbles: true }))
    }
  }
  textarea.setSelectionRange(selectionStart, selectionEnd)
  return true
}
