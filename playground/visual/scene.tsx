import type { Type } from '@angular/core'
import type { ReactNode } from 'react'

/** A real user action, performed by Playwright before the screenshot. */
export type Step =
  | { readonly hover: string }
  | { readonly click: string }
  | { readonly press: string }

export interface AngularScene {
  readonly imports: readonly Type<unknown>[]
  readonly template: string
}

/** What one `scenes/<stylesheet>[--<state>].tsx` file exports as its default. */
export interface Scene {
  readonly react: () => ReactNode
  /** HTML, or a function for content that needs code. */
  readonly web: string | ((root: HTMLElement) => void)
  /** Only for components whose CSS depends on parent and child order: Angular adds host elements between them. */
  readonly angular?: () => Promise<AngularScene>
  /**
   * Every renderer is compared with the same image, so adapters cannot drift apart unnoticed. A renderer listed here
   * already looks different and has an image of its own. Remove it from the list once the difference is fixed.
   */
  readonly own?: readonly ('web' | 'angular')[]
  /** Selectors must match exactly one element in every renderer. */
  readonly steps?: readonly Step[]
  /** Set for content outside the page flow, such as a dialog. The image is then the whole viewport of this size. */
  readonly viewport?: { readonly width: number; readonly height: number }
}

/** The part of a scene that the Playwright spec reads from the page. */
export type SceneActions = Pick<Scene, 'steps' | 'viewport'>

export const colors = ['default', 'primary', 'secondary', 'success', 'warning', 'danger'] as const
export const sizes = ['sm', 'md', 'lg'] as const

/** Joins one HTML string per value. */
export const each = <T,>(values: readonly T[], render: (value: T) => string) => values.map(render).join('')

export const Row = ({ children }: { children: ReactNode }) => <div className="v-row">{children}</div>
export const Col = ({ children }: { children: ReactNode }) => <div className="v-col">{children}</div>
export const Pair = ({ children }: { children: ReactNode }) => <div className="v-pair">{children}</div>
export const row = (...html: string[]) => `<div class="v-row">${html.join('')}</div>`
export const col = (...html: string[]) => `<div class="v-col">${html.join('')}</div>`
export const pair = (...html: string[]) => `<div class="v-pair">${html.join('')}</div>`
