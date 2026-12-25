import '@umstack/core/css/result-page'
import type { Handle, MixValue, RemixNode } from '@remix-run/component'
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

export interface ResultPageProps extends ResultPageOptions {
  id?: string
  icon?: RemixNode
  actions?: RemixNode
  children?: RemixNode
  class?: string
  mix?: MixValue<HTMLElement>
}

export interface ErrorPageProps extends ErrorPageOptions {
  id?: string
  icon?: RemixNode
  actions?: RemixNode
  children?: RemixNode
  class?: string
  mix?: MixValue<HTMLElement>
}

function renderShell(
  idPrefix: string,
  view: ResultPageView,
  props: { id?: string; disableAnimation?: boolean; icon?: RemixNode; actions?: RemixNode; children?: RemixNode; class?: string; mix?: MixValue<HTMLElement> },
) {
  const Heading = `h${view.headingLevel}` as 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'
  const titleId = `${idPrefix}-title`
  const descId = `${idPrefix}-description`
  const hasActions = props.actions != null || props.children != null

  return (
    <section
      id={props.id}
      class={cls('result-page', props.class)}
      data-status={view.status}
      data-tone={view.tone}
      data-size={view.size}
      data-variant={view.variant}
      data-disable-animation={props.disableAnimation ? '' : undefined}
      role={view.role}
      aria-labelledby={titleId}
      aria-describedby={view.description ? descId : undefined}
      mix={props.mix}
    >
      <div class="result-page-icon" aria-hidden="true">
        {props.icon ?? (
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {view.iconPaths.map(d => <path key={d} d={d} />)}
          </svg>
        )}
      </div>
      {view.code && <span class="result-page-code">{view.code}</span>}
      <div class="result-page-body">
        <Heading id={titleId} class="result-page-title">{view.title}</Heading>
        {view.description && <p id={descId} class="result-page-description">{view.description}</p>}
        {view.details && <p class="result-page-details">{view.details}</p>}
      </div>
      {hasActions && (
        <div class="result-page-actions">
          {props.actions}
          {props.children}
        </div>
      )}
    </section>
  )
}

export function ResultPage(handle: Handle<ResultPageProps>) {
  const prefix = `${handle.id}-result-page`
  return () => renderShell(prefix, resolveResultPage(handle.props), handle.props)
}

export function ErrorPage(handle: Handle<ErrorPageProps>) {
  const prefix = `${handle.id}-error-page`
  return () => renderShell(prefix, resolveErrorPage(handle.props), handle.props)
}
