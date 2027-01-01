import type { I18nContextValue } from './i18n/context.js'
import { englishI18n, labelTable } from './i18n/labels.js'
import type { SemanticColor } from './types.js'

export type ResultStatus = 'success' | 'error' | 'waiting' | 'warning' | 'info'
export type ErrorPageCode = '403' | '404' | '500' | 'offline'
export type ResultHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6

export interface ResultPageOptions {
  status?: ResultStatus
  title?: string
  description?: string
  code?: string
  details?: string
  headingLevel?: ResultHeadingLevel
  size?: 'default' | 'compact'
  variant?: 'plain' | 'card'
  /** Announces the whole result when it changes on a page that stays open. */
  live?: boolean
  /** Moves the focus to the heading when the result replaces the page or the form that had it. */
  focusTitle?: boolean
  /** Texts of the page's locale provider. The text options win over it. */
  i18n?: I18nContextValue
}

export interface ErrorPagePreset {
  badge: string
  title: string
  description: string
  status: ResultStatus
  iconKey: ErrorPageCode
}

export interface ErrorPageLabels {
  '403'?: Partial<Pick<ErrorPagePreset, 'badge' | 'title' | 'description'>>
  '404'?: Partial<Pick<ErrorPagePreset, 'badge' | 'title' | 'description'>>
  '500'?: Partial<Pick<ErrorPagePreset, 'badge' | 'title' | 'description'>>
  offline?: Partial<Pick<ErrorPagePreset, 'badge' | 'title' | 'description'>>
  referencePrefix?: string
}

export interface ErrorPageOptions {
  code?: ErrorPageCode
  title?: string
  description?: string
  details?: string
  referenceId?: string
  headingLevel?: ResultHeadingLevel
  size?: 'default' | 'compact'
  variant?: 'plain' | 'card'
  labels?: ErrorPageLabels
  /** Moves the focus to the heading when the error replaces the page that had it. */
  focusTitle?: boolean
  /** Called when the browser reports that the connection is back. Only for `code="offline"`. */
  onReconnect?: () => void
  /** Texts of the page's locale provider. The text options win over it. */
  i18n?: I18nContextValue
}

export interface ResultPageView {
  status: ResultStatus
  tone: SemanticColor
  title: string
  description: string | undefined
  code: string | undefined
  details: string | undefined
  headingLevel: ResultHeadingLevel
  size: 'default' | 'compact'
  variant: 'plain' | 'card'
  iconPaths: readonly string[]
  role: 'status' | undefined
}

type ResultStatusPresets = Readonly<Record<ResultStatus, { title: string; tone: SemanticColor; iconPaths: readonly string[] }>>

const statusTexts = /* @__PURE__ */ labelTable<ResultStatusPresets>(({ t }) => ({
  success: {
    title: t('resultPage.success', 'Done'),
    tone: 'success',
    iconPaths: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z', 'm9 12 2 2 4-4'],
  },
  error: {
    title: t('resultPage.error', 'Something went wrong'),
    tone: 'danger',
    iconPaths: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z', 'm15 9-6 6', 'm9 9 6 6'],
  },
  waiting: {
    title: t('resultPage.waiting', 'Waiting'),
    tone: 'primary',
    iconPaths: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z', 'M12 6v6l4 2'],
  },
  warning: {
    title: t('resultPage.warning', 'Attention needed'),
    tone: 'warning',
    iconPaths: ['M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z', 'M12 9v4', 'M12 17h.01'],
  },
  info: {
    title: t('resultPage.info', 'Information'),
    tone: 'primary',
    iconPaths: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z', 'M12 16v-4', 'M12 8h.01'],
  },
}))

/** The result presets in English. Components take the language of the page from their `i18n` option. */
export const resultStatusPresets: ResultStatusPresets = /* @__PURE__ */ statusTexts()

const errorTexts = /* @__PURE__ */ labelTable<Readonly<Record<ErrorPageCode, ErrorPagePreset>>>(({ t }) => ({
  '403': {
    badge: '403',
    title: t('resultPage.deniedTitle', 'Access denied'),
    description: t('resultPage.deniedDescription', 'You do not have permission to view this page.'),
    status: 'error',
    iconKey: '403',
  },
  '404': {
    badge: '404',
    title: t('resultPage.notFoundTitle', 'Page not found'),
    description: t('resultPage.notFoundDescription', 'The page you are looking for does not exist or has been moved.'),
    status: 'info',
    iconKey: '404',
  },
  '500': {
    badge: '500',
    title: t('resultPage.serverTitle', 'Server error'),
    description: t('resultPage.serverDescription', 'Something went wrong on our side. Try again in a moment.'),
    status: 'error',
    iconKey: '500',
  },
  offline: {
    badge: t('resultPage.offlineBadge', 'Offline'),
    title: t('resultPage.offlineTitle', 'No connection'),
    description: t('resultPage.offlineDescription', 'Check your internet connection and try again.'),
    status: 'warning',
    iconKey: 'offline',
  },
}))

/** The error presets in English. Components take the language of the page from their `i18n` option. */
export const errorPagePresets: Readonly<Record<ErrorPageCode, ErrorPagePreset>> = /* @__PURE__ */ errorTexts()

const errorIconPaths: Readonly<Record<ErrorPageCode, readonly string[]>> = {
  '403': ['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z', 'M9 12h6', 'M12 9v6'],
  '404': ['M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z', 'm21 21-4.35-4.35', 'M8 11h6'],
  '500': ['M2 6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6Z', 'M2 16a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-2Z', 'M6 8h.01', 'M6 17h.01'],
  offline: ['M2 2l20 20', 'M8.5 16.5a5 5 0 0 1 7 0', 'M5 12.859a10 10 0 0 1 5.17-2.69', 'M19 12.859a10 10 0 0 0-2.007-1.523', 'M12 20h.01'],
}

function clampHeadingLevel(level: number | undefined, fallback: ResultHeadingLevel): ResultHeadingLevel {
  if (level === 1 || level === 2 || level === 3 || level === 4 || level === 5 || level === 6) return level
  return fallback
}

/** Resolve ResultPage options into a normalized render model. */
export function resolveResultPage(options: ResultPageOptions = {}): ResultPageView {
  const status: ResultStatus = options.status && Object.prototype.hasOwnProperty.call(resultStatusPresets, options.status)
    ? options.status
    : 'info'
  const preset = statusTexts(undefined, options.i18n)[status]
  return {
    status,
    tone: preset.tone,
    title: options.title !== undefined && options.title.trim() ? options.title : preset.title,
    description: options.description?.trim() ? options.description : undefined,
    code: options.code?.trim() ? options.code : undefined,
    details: options.details?.trim() ? options.details : undefined,
    headingLevel: clampHeadingLevel(options.headingLevel, 2),
    size: options.size === 'compact' ? 'compact' : 'default',
    variant: options.variant === 'card' ? 'card' : 'plain',
    iconPaths: preset.iconPaths,
    role: options.live ? 'status' : undefined,
  }
}

/** Resolve ErrorPage options (403, 404, 500, offline) into the shared ResultPage view model. */
export function resolveErrorPage(options: ErrorPageOptions = {}): ResultPageView {
  const code: ErrorPageCode = options.code && Object.prototype.hasOwnProperty.call(errorPagePresets, options.code)
    ? options.code
    : '404'
  const { i18n = englishI18n } = options
  const preset = errorTexts(undefined, i18n)[code]
  const customPreset = options.labels?.[code]
  const statusPreset = resultStatusPresets[preset.status]
  const refPrefix = options.labels?.referencePrefix ?? i18n.t('resultPage.referencePrefix', 'Reference ID:')
  const detailParts: string[] = []
  if (options.details?.trim()) detailParts.push(options.details.trim())
  if (options.referenceId?.trim()) detailParts.push(`${refPrefix} ${options.referenceId.trim()}`)

  return {
    status: preset.status,
    tone: statusPreset.tone,
    title: options.title?.trim() || customPreset?.title || preset.title,
    description: options.description?.trim() || customPreset?.description || preset.description,
    code: customPreset?.badge ?? preset.badge,
    details: detailParts.length > 0 ? detailParts.join(' · ') : undefined,
    headingLevel: clampHeadingLevel(options.headingLevel, 1),
    size: options.size === 'compact' ? 'compact' : 'default',
    variant: options.variant === 'card' ? 'card' : 'plain',
    iconPaths: errorIconPaths[code],
    role: undefined,
  }
}

/**
 * Focuses the heading once and reports a restored connection. The browser only knows about the network, not about
 * your server, so `onReconnect` should repeat the request rather than assume that it works. Returns the cleanup function.
 */
export function connectResultPage(
  root: HTMLElement,
  getOptions: () => Pick<ErrorPageOptions, 'code' | 'focusTitle' | 'onReconnect'>,
): () => void {
  if (getOptions().focusTitle) root.querySelector<HTMLElement>('.result-page-title')?.focus()
  const onOnline = () => {
    const { code, onReconnect } = getOptions()
    if (code === 'offline') onReconnect?.()
  }
  window.addEventListener('online', onOnline)
  return () => window.removeEventListener('online', onOnline)
}
