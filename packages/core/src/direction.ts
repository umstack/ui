/** Whether the nearest `dir` (or CSS `direction`) lays this element out right to left. */
export function isRtl(element: Element): boolean {
  return getComputedStyle(element).direction === 'rtl'
}

/**
 * Reading-order step for a horizontal arrow key inside `element`: 1 moves to the next item,
 * -1 to the previous one. Other keys return undefined without reading styles.
 */
export function inlineArrowStep(key: string, element: Element): 1 | -1 | undefined {
  if (key !== 'ArrowLeft' && key !== 'ArrowRight') return
  return (key === 'ArrowLeft') === isRtl(element) ? 1 : -1
}
