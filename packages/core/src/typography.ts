export const typographySizes = ['xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl'] as const
export type TypographySize = (typeof typographySizes)[number]
export type TypographyWeight = 'regular' | 'medium' | 'semibold' | 'bold'
export type TypographyTone = 'default' | 'muted' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger'
export type TypographyAlign = 'start' | 'center' | 'end'
export type TypographyWrap = 'normal' | 'balance' | 'pretty' | 'nowrap'
export type TextElement = 'p' | 'span' | 'div' | 'label' | 'strong' | 'em' | 'small'
export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6

export interface TypographyBaseOptions {
  /** Shared visual size scale across both Text and Heading. */
  size?: TypographySize
  weight?: TypographyWeight
  tone?: TypographyTone
  align?: TypographyAlign
  /** Single-line ellipsis truncation. */
  truncate?: boolean
  /** Multi-line truncation line count. */
  clamp?: number
  wrap?: TypographyWrap
}

export interface TextOptions extends TypographyBaseOptions {
  /** Underlying semantic HTML element. Defaults to "p". */
  as?: TextElement
}

export interface HeadingOptions extends TypographyBaseOptions {
  /** Semantic outline heading level (h1-h6), independent from visual size. Defaults to 2. */
  level?: HeadingLevel
}

const HEADING_DEFAULT_SIZES: Readonly<Record<HeadingLevel, TypographySize>> = {
  1: '3xl',
  2: '2xl',
  3: 'xl',
  4: 'lg',
  5: 'md',
  6: 'sm',
}

export function normalizeHeadingLevel(level?: number | string | null): HeadingLevel {
  if (level === undefined || level === null || level === '') return 2
  const numeric = typeof level === 'number' ? level : Number(level)
  if (!Number.isFinite(numeric)) return 2
  const clamped = Math.max(1, Math.min(6, Math.round(numeric)))
  return clamped as HeadingLevel
}

export function defaultHeadingSize(level: HeadingLevel): TypographySize {
  return HEADING_DEFAULT_SIZES[level]
}

/** Resolves the visual size for a Heading: explicit `size` overrides the level default. */
export function resolveHeadingSize(level: HeadingLevel, size?: TypographySize): TypographySize {
  return size ?? defaultHeadingSize(level)
}

export function normalizeTextElement(as?: string | null): TextElement {
  switch (as) {
    case 'span':
    case 'div':
    case 'label':
    case 'strong':
    case 'em':
    case 'small':
    case 'p':
      return as
    default:
      return 'p'
  }
}

export function typographyStyle({ clamp }: { clamp?: number }): Record<'--typography-clamp', string | undefined> {
  if (clamp === undefined || !Number.isFinite(clamp) || clamp < 1) {
    return { '--typography-clamp': undefined }
  }
  return { '--typography-clamp': String(Math.floor(clamp)) }
}
