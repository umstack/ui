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

export const statusDotPresets: Readonly<Record<StatusDotStatus, { label: string; tone: SemanticColor; shape: StatusDotShape }>> = {
  default: { label: 'Neutral', tone: 'default', shape: 'ring' },
  online: { label: 'Online', tone: 'success', shape: 'solid' },
  offline: { label: 'Offline', tone: 'default', shape: 'ring' },
  busy: { label: 'Busy', tone: 'danger', shape: 'bar' },
  away: { label: 'Away', tone: 'warning', shape: 'diamond' },
  success: { label: 'Success', tone: 'success', shape: 'check' },
  warning: { label: 'Warning', tone: 'warning', shape: 'triangle' },
  danger: { label: 'Error', tone: 'danger', shape: 'cross' },
  info: { label: 'Info', tone: 'primary', shape: 'info' },
}

const VALID_STATUSES = new Set<string>(Object.keys(statusDotPresets))

/** Resolve a status indicator so it always pairs a non-color shape and visible text with its tone. */
export function resolveStatusDot(options: StatusDotOptions = {}): StatusDotView {
  const status: StatusDotStatus = options.status && VALID_STATUSES.has(options.status)
    ? options.status
    : 'default'
  const preset = statusDotPresets[status]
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
