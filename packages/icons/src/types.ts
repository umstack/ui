export type IconNodeTag = 'path' | 'circle' | 'rect' | 'line' | 'polyline' | 'polygon'

export interface IconNode {
  readonly tag: IconNodeTag
  readonly attrs: Readonly<Record<string, string>>
}

export interface IconLicense {
  readonly spdx: 'MIT' | 'ISC'
  readonly author: string
  /** Where the shape comes from. The notices of other icon sets are in LICENSES.md. */
  readonly source: string
}

export interface IconDefinition {
  readonly name: string
  readonly viewBox: string
  readonly nodes: readonly IconNode[]
  /** When true, the icon flips horizontally in right-to-left layouts via `.um-mirror-rtl`. */
  readonly rtlMirror?: boolean
  readonly strokeWidth?: number
  readonly license: IconLicense
}

export interface IconRenderOptions {
  /** Width and height (number in px or CSS length, default `'1em'`). */
  readonly size?: number | string
  readonly strokeWidth?: number
  /** Accessible name. Omit for decorative icons (`aria-hidden="true"`). */
  readonly label?: string
  readonly className?: string
  /** Mirror directional icons in RTL when `icon.rtlMirror` is true (default `true`). */
  readonly mirrorRtl?: boolean
}
