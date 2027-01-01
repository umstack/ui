import '@umstack/core/css/result-page'
import { ref } from '@remix-run/component'
import type { Handle, MixValue, RemixNode } from '@remix-run/component'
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
  bind: MixValue<HTMLElement>,
  view: ResultPageView,
  props: { id?: string; focusTitle?: boolean; icon?: RemixNode; actions?: RemixNode; children?: RemixNode; class?: string; mix?: MixValue<HTMLElement> },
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
      role={view.role}
      aria-labelledby={titleId}
      aria-describedby={view.description ? descId : undefined}
      mix={[bind, props.mix]}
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
        <Heading id={titleId} class="result-page-title" tabIndex={props.focusTitle ? -1 : undefined}>{view.title}</Heading>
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

const bindPage = (getOptions: Parameters<typeof connectResultPage>[1]) =>
  ref((node: HTMLElement, signal: AbortSignal) => {
    signal.addEventListener('abort', connectResultPage(node, getOptions), { once: true })
  })

export function ResultPage(handle: Handle<ResultPageProps>) {
  const contextI18n = useI18n(handle)
  const options = () => ({ ...handle.props, i18n: handle.props.i18n ?? contextI18n() })
  const prefix = `${handle.id}-result-page`
  const bind = bindPage(() => ({ focusTitle: handle.props.focusTitle }))
  return () => renderShell(prefix, bind, resolveResultPage(options()), handle.props)
}

export function ErrorPage(handle: Handle<ErrorPageProps>) {
  const contextI18n = useI18n(handle)
  const options = () => ({ ...handle.props, i18n: handle.props.i18n ?? contextI18n() })
  const prefix = `${handle.id}-error-page`
  const bind = bindPage(() => handle.props)
  return () => renderShell(prefix, bind, resolveErrorPage(options()), handle.props)
}
