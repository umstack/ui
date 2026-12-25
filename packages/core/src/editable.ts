const buttonLikeInputs = new Set(['button', 'checkbox', 'color', 'file', 'image', 'radio', 'range', 'reset', 'submit'])

/** Whether typing in the event's target edits text, so shortcuts and gestures must leave its keys alone. */
export function isEditable(event: Event): boolean {
  const target = event.composedPath()[0]
  if (!(target instanceof HTMLElement)) return false
  if (target instanceof HTMLInputElement) return !buttonLikeInputs.has(target.type)
  return target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement
    || target.isContentEditable || target.closest('[contenteditable=""], [contenteditable="true"]') !== null
}
