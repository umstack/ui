import type { HTMLAttributes } from 'svelte/elements'
import type { HelpPanelOptions } from '@umstack/core'

export interface HelpPanelProps
  extends HelpPanelOptions, Omit<HTMLAttributes<HTMLElement>, 'children' | keyof HelpPanelOptions> {}

export { default as HelpPanel } from './HelpPanel.svelte'
export type {
  HelpPanelArticle,
  HelpPanelContext,
  HelpPanelLabels,
  HelpPanelLink,
  HelpPanelMode,
  HelpPanelOptions,
  HelpPanelShortcut,
} from '@umstack/core'
