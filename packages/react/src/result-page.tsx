import '@umstack/core/css/result-page'
import { useId, type HTMLAttributes, type ReactNode, type Ref } from 'react'
import {
  cls,
  resolveErrorPage,
  resolveResultPage,
  type ErrorPageOptions,
  type ResultPageOptions,
  type ResultPageView,
} from '@umstack/core'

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
  disableAnimation,
  icon,
  actions,
  children,
  className,
  ref,
  rest,
}: {
  view: ResultPageView
  disableAnimation?: boolean
  icon?: ReactNode
  actions?: ReactNode
  children?: ReactNode
  className?: string
  ref?: Ref<HTMLElement>
  rest: HTMLAttributes<HTMLElement>
}) {
  const id = useId()
  const Heading = `h${view.headingLevel}` as 'h1'
  const hasActions = actions != null || children != null

  return (
    <section
      {...rest}
      ref={ref}
      className={cls('result-page', className)}
      data-status={view.status}
      data-tone={view.tone}
      data-size={view.size}
      data-variant={view.variant}
      data-disable-animation={disableAnimation ? '' : undefined}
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
        <Heading id={`${id}-title`} className="result-page-title">{view.title}</Heading>
        {view.description && (
          <p id={`${id}-description`} className="result-page-description">{view.description}</p>
        )}
        {view.details && <p className="result-page-details">{view.details}</p>}
      </div>
      {hasActions && (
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
    status, title, description, code, details, headingLevel, size, variant, live,
    disableAnimation, icon, actions, children, className, ref, ...rest
  } = props
  const view = resolveResultPage({ status, title, description, code, details, headingLevel, size, variant, live, disableAnimation })
  return (
    <ResultPageShell
      view={view}
      disableAnimation={disableAnimation}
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
    disableAnimation, labels, icon, actions, children, className, ref, ...rest
  } = props
  const view = resolveErrorPage({ code, title, description, details, referenceId, headingLevel, size, variant, disableAnimation, labels })
  return (
    <ResultPageShell
      view={view}
      disableAnimation={disableAnimation}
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
