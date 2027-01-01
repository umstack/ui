import '@umstack/core/css/result-page'
import { useEffect, useId, useRef, type HTMLAttributes, type ReactNode, type Ref } from 'react'
import {
  cls,
  connectResultPage,
  resolveErrorPage,
  resolveResultPage,
  type ErrorPageOptions,
  type ResultPageOptions,
  type ResultPageView,
} from '@umstack/core'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'

export type {
  ErrorPageCode,
  ErrorPageLabels,
  ErrorPageOptions,
  ErrorPagePreset,
  ResultHeadingLevel,
  ResultPageOptions,
  ResultPageView,
  ResultStatus,
} from '@umstack/core'

export interface ResultPageProps
  extends ResultPageOptions,
    Omit<HTMLAttributes<HTMLElement>, keyof ResultPageOptions> {
  icon?: ReactNode
  actions?: ReactNode
  children?: ReactNode
  ref?: Ref<HTMLElement>
}

export interface ErrorPageProps
  extends ErrorPageOptions,
    Omit<HTMLAttributes<HTMLElement>, keyof ErrorPageOptions> {
  icon?: ReactNode
  actions?: ReactNode
  children?: ReactNode
  ref?: Ref<HTMLElement>
}

function ResultPageShell({
  view,
  code,
  focusTitle,
  onReconnect,
  icon,
  actions,
  children,
  className,
  ref,
  rest,
}: {
  view: ResultPageView
  code?: ErrorPageOptions['code']
  focusTitle?: boolean
  onReconnect?: () => void
  icon?: ReactNode
  actions?: ReactNode
  children?: ReactNode
  className?: string
  ref?: Ref<HTMLElement>
  rest: HTMLAttributes<HTMLElement>
}) {
  const id = useId()
  const Heading = `h${view.headingLevel}` as 'h1'
  const rootRef = useRef<HTMLElement>(null)
  const mergedRef = useMergedRef(rootRef, ref)
  const latest = useRef({ code, focusTitle, onReconnect })

  useEffect(() => { latest.current = { code, focusTitle, onReconnect } })
  useEffect(() => connectResultPage(rootRef.current!, () => latest.current), [])

  return (
    <section
      {...rest}
      ref={mergedRef}
      className={cls('result-page', className)}
      data-status={view.status}
      data-tone={view.tone}
      data-size={view.size}
      data-variant={view.variant}
      role={view.role}
      aria-labelledby={`${id}-title`}
      aria-describedby={view.description ? `${id}-description` : undefined}
    >
      <div className="result-page-icon" aria-hidden="true">
        {icon ?? (
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {view.iconPaths.map(d => <path key={d} d={d} />)}
          </svg>
        )}
      </div>
      {view.code && <span className="result-page-code">{view.code}</span>}
      <div className="result-page-body">
        <Heading id={`${id}-title`} className="result-page-title" tabIndex={focusTitle ? -1 : undefined}>{view.title}</Heading>
        {view.description && (
          <p id={`${id}-description`} className="result-page-description">{view.description}</p>
        )}
        {view.details && <p className="result-page-details">{view.details}</p>}
      </div>
      {(actions || children) && (
        <div className="result-page-actions">
          {actions}
          {children}
        </div>
      )}
    </section>
  )
}

export function ResultPage(props: ResultPageProps) {
  const {
    status, title, description, code, details, headingLevel, size, variant, live, i18n,
    focusTitle, icon, actions, children, className, ref, ...rest
  } = props
  const contextI18n = useI18n()
  const view = resolveResultPage({ status, title, description, code, details, headingLevel, size, variant, live, i18n: i18n ?? contextI18n })
  return (
    <ResultPageShell
      view={view}
      focusTitle={focusTitle}
      icon={icon}
      actions={actions}
      className={className}
      ref={ref}
      rest={rest}
    >
      {children}
    </ResultPageShell>
  )
}

export function ErrorPage(props: ErrorPageProps) {
  const {
    code, title, description, details, referenceId, headingLevel, size, variant,
    labels, i18n, focusTitle, onReconnect, icon, actions, children, className, ref, ...rest
  } = props
  const contextI18n = useI18n()
  const view = resolveErrorPage({
    code, title, description, details, referenceId, headingLevel, size, variant, labels, i18n: i18n ?? contextI18n,
  })
  return (
    <ResultPageShell
      view={view}
      code={code}
      focusTitle={focusTitle}
      onReconnect={onReconnect}
      icon={icon}
      actions={actions}
      className={className}
      ref={ref}
      rest={rest}
    >
      {children}
    </ResultPageShell>
  )
}
