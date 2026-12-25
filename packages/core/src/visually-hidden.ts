export type VisuallyHiddenElement = 'span' | 'div'

export interface VisuallyHiddenOptions {
  /** When true, the hidden content becomes visibly styled on :focus or :focus-within (ideal for skip links). */
  focusable?: boolean
  /** Underlying element. Defaults to "span". */
  as?: VisuallyHiddenElement
}

export function normalizeVisuallyHiddenElement(as?: string | null): VisuallyHiddenElement {
  return as === 'div' ? 'div' : 'span'
}
