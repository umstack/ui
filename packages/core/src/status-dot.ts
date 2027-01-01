import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import type { SemanticColor, Size } from './types.js'

export type StatusDotStatus =
  | 'default'
  | 'online'
  | 'offline'
  | 'busy'
  | 'away'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'

export type StatusDotShape = 'solid' | 'ring' | 'bar' | 'diamond' | 'triangle' | 'check' | 'cross' | 'info'
export type StatusDotLive = boolean | 'polite' | 'assertive'

export interface StatusDotOptions {
  status?: StatusDotStatus
  label?: string
  size?: Size
  pulse?: boolean
  live?: StatusDotLive
  disableAnimation?: boolean
  /** Texts of the page's locale provider. The text options win over it. */
  i18n?: I18nContextValue
}

export interface StatusDotView {
  status: StatusDotStatus
  tone: SemanticColor
  shape: StatusDotShape
  label: string
  pulse: boolean
  ariaLive: 'polite' | 'assertive' | undefined
  role: 'status' | undefined
}

type StatusDotPresets = Readonly<Record<StatusDotStatus, { label: string; tone: SemanticColor; shape: StatusDotShape }>>

const statusDotTexts = /* @__PURE__ */ labelTable<StatusDotPresets>(({ t }) => ({
  default: { label: t('statusDot.default', 'Neutral'), tone: 'default', shape: 'ring' },
  online: { label: t('statusDot.online', 'Online'), tone: 'success', shape: 'solid' },
  offline: { label: t('statusDot.offline', 'Offline'), tone: 'default', shape: 'ring' },
  busy: { label: t('statusDot.busy', 'Busy'), tone: 'danger', shape: 'bar' },
  away: { label: t('statusDot.away', 'Away'), tone: 'warning', shape: 'diamond' },
  success: { label: t('statusDot.success', 'Success'), tone: 'success', shape: 'check' },
  warning: { label: t('statusDot.warning', 'Warning'), tone: 'warning', shape: 'triangle' },
  danger: { label: t('statusDot.danger', 'Error'), tone: 'danger', shape: 'cross' },
  info: { label: t('statusDot.info', 'Info'), tone: 'primary', shape: 'info' },
}))

/** The presets in English. The component takes the language of the page from its `i18n` option. */
export const statusDotPresets: StatusDotPresets = /* @__PURE__ */ statusDotTexts()

/** Resolve a status indicator so it always pairs a non-color shape and visible text with its tone. */
export function resolveStatusDot(options: StatusDotOptions = {}): StatusDotView {
  const status: StatusDotStatus = options.status && Object.prototype.hasOwnProperty.call(statusDotPresets, options.status)
    ? options.status
    : 'default'
  const preset = statusDotTexts(undefined, options.i18n)[status]
  const trimmed = options.label?.trim()
  const label = trimmed ? trimmed : preset.label
  const ariaLive = options.live === true
    ? 'polite'
    : options.live === 'polite' || options.live === 'assertive'
      ? options.live
      : undefined
  return {
    status,
    tone: preset.tone,
    shape: preset.shape,
    label,
    pulse: Boolean(options.pulse) && !options.disableAnimation,
    ariaLive,
    role: ariaLive ? 'status' : undefined,
  }
}
