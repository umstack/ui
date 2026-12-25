/**
 * Edits like a browser does: changes the text at the selection, moves the caret, then sends `input`.
 * Text goes in one character at a time unless `whole` is set. Empty text deletes.
 */
export function typeInto(
  input: HTMLInputElement,
  text: string,
  options: { inputType?: string; whole?: boolean } = {},
) {
  const inputType = options.inputType ?? (text ? 'insertText' : 'deleteContentBackward')
  const whole = options.whole ?? inputType !== 'insertText'
  for (const part of whole ? [text] : text) {
    let start = input.selectionStart!
    let end = input.selectionEnd!
    if (!part && start === end) {
      if (inputType.endsWith('Forward')) end = Math.min(input.value.length, end + 1)
      else start = Math.max(0, start - 1)
    }
    const next = input.value.slice(0, start) + part + input.value.slice(end)
    const caret = start + part.length
    // Frameworks watch the `value` property of the element, and a browser edit does not go through it.
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, next)
    input.setSelectionRange(caret, caret)
    input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType, data: part || null }))
  }
}
