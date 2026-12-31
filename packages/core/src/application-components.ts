import type { I18nContextValue } from './i18n/context.js'
import type { EmptyStateIllustrationName } from './empty-state-illustrations.js'
import type {
  ButtonVariant,
  KbdKey,
  Radius,
  SemanticColor,
  Shadow,
  Size,
} from './types.js'
export interface EmptyStateOptions {
  size?: 'default' | 'compact'
  variant?: 'framed' | 'unframed'
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6
  shadow?: Shadow
  illustration?: EmptyStateIllustrationName
  disableAnimation?: boolean
}
export type StatTone = SemanticColor | 'blue' | 'green' | 'purple'
export type StatDirection = 'up' | 'down' | 'neutral'
export interface StatOptions {
  tone?: StatTone
  variant?: 'card' | 'metric' | 'panel'
  direction?: StatDirection
  accentValue?: boolean
  disableAnimation?: boolean
}
export const statDirectionLabels: Record<StatDirection, string> = {
  up: 'Increasing: ',
  down: 'Decreasing: ',
  neutral: 'Unchanged: ',
}
export function statDirectionLabel(direction: StatDirection, i18n?: I18nContextValue): string {
  if (!i18n) return statDirectionLabels[direction]
  if (direction === 'up') return i18n.t('stat.increasing', statDirectionLabels.up)
  if (direction === 'down') return i18n.t('stat.decreasing', statDirectionLabels.down)
  return i18n.t('stat.unchanged', statDirectionLabels.neutral)
}
const defaultKbdLabels: Record<KbdKey, string> = {
  command: 'Command',
  shift: 'Shift',
  ctrl: 'Control',
  option: 'Option',
  enter: 'Enter',
  delete: 'Delete',
  escape: 'Escape',
  tab: 'Tab',
  capslock: 'Caps Lock',
  up: 'Up',
  right: 'Right',
  down: 'Down',
  left: 'Left',
  pageup: 'Page Up',
  pagedown: 'Page Down',
  home: 'Home',
  end: 'End',
  help: 'Help',
  space: 'Space',
}
export function kbdKeyLabel(key: KbdKey, i18n?: I18nContextValue): string {
  const fallback = defaultKbdLabels[key]
  return i18n ? i18n.t(`kbd.${key}`, fallback) : fallback
}
export const statDirectionSymbols: Record<StatDirection, string> = {
  up: '↑',
  down: '↓',
  neutral: '→',
}
export interface CopyButtonOptions {
  text: string
  label?: string
  pendingLabel?: string
  copiedLabel?: string
  errorLabel?: string
  disabled?: boolean
  title?: string
  variant?: ButtonVariant
  color?: SemanticColor
  size?: Size
  radius?: Radius
  iconOnly?: boolean
  disableAnimation?: boolean
  resetDelay?: number
  onCopy?: (text: string) => void
  onCopyError?: (error: unknown, text: string) => void
}
export interface NavLinkOptions {
  href?: string
  active?: boolean
  disabled?: boolean
  title?: string
  ariaLabel?: string
  size?: Size
  disableAnimation?: boolean
}
export interface StepperItemOptions {
  value: string
  error?: boolean
  completed?: boolean
  disabled?: boolean
  panelId?: string
  ariaLabel?: string
}
