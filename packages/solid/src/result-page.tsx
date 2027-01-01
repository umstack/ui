import '@umstack/core/css/result-page'
import { children, createMemo, createUniqueId, For, merge, omit, onSettled, untrack } from 'solid-js'
import { dynamic, type JSX } from '@solidjs/web'
import {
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

export interface ResultPageProps
  extends ResultPageOptions,
    Omit<JSX.HTMLAttributes<HTMLElement>, keyof ResultPageOptions | 'ref'> {
  icon?: JSX.Element
  actions?: JSX.Element
  children?: JSX.Element
  ref?: (element: HTMLElement) => void
}

export interface ErrorPageProps
  extends ErrorPageOptions,
    Omit<JSX.HTMLAttributes<HTMLElement>, keyof ErrorPageOptions | 'ref'> {
  icon?: JSX.Element
  actions?: JSX.Element
  children?: JSX.Element
  ref?: (element: HTMLElement) => void
}

function ResultPageShell(props: {
  view: () => ResultPageView
  connection: Pick<ErrorPageOptions, 'code' | 'focusTitle' | 'onReconnect'>
  icon?: JSX.Element
  actions?: JSX.Element
  children?: JSX.Element
  class?: JSX.HTMLAttributes<HTMLElement>['class']
  ref?: (element: HTMLElement) => void
  rest: JSX.HTMLAttributes<HTMLElement>
}) {
  const id = createUniqueId()
  const Heading = dynamic(() => `h${props.view().headingLevel}` as const)
  const icon = children(() => props.icon)
  const actions = children(() => [props.actions, props.children])
  const hasActions = () => actions.toArray().some(node => node != null && node !== '' && typeof node !== 'boolean')
  let root!: HTMLElement

  onSettled(() => connectResultPage(root, () => untrack(() => props.connection)))

  return (
    <section
      {...props.rest}
      ref={node => { root = node; untrack(() => props.ref?.(node)) }}
      class={['result-page', props.class]}
      data-status={props.view().status}
      data-tone={props.view().tone}
      data-size={props.view().size}
      data-variant={props.view().variant}
      role={props.view().role}
      aria-labelledby={`${id}-title`}
      aria-describedby={props.view().description ? `${id}-description` : undefined}
    >
      <div class="result-page-icon" aria-hidden="true">
        {icon() ?? (
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <For each={props.view().iconPaths}>{d => <path d={d} />}</For>
          </svg>
        )}
      </div>
      {props.view().code && <span class="result-page-code">{props.view().code}</span>}
      <div class="result-page-body">
        <Heading id={`${id}-title`} class="result-page-title" tabindex={props.connection.focusTitle ? -1 : undefined}>{props.view().title}</Heading>
        {props.view().description && (
          <p id={`${id}-description`} class="result-page-description">{props.view().description}</p>
        )}
        {props.view().details && <p class="result-page-details">{props.view().details}</p>}
      </div>
      {hasActions() && (
        <div class="result-page-actions">{actions()}</div>
      )}
    </section>
  )
}

export function ResultPage(props: ResultPageProps) {
  const contextI18n = useI18n()
  const options = merge(props, { get i18n() { return props.i18n ?? contextI18n() } })
  const rest = omit(
    props,
    'status', 'title', 'description', 'code', 'details', 'headingLevel', 'size', 'variant',
    'live', 'i18n', 'focusTitle', 'icon', 'actions', 'children', 'class', 'ref',
  )
  const view = createMemo(() => resolveResultPage(options))
  return (
    <ResultPageShell
      view={view}
      connection={{ focusTitle: props.focusTitle }}
      icon={props.icon}
      actions={props.actions}
      class={props.class}
      ref={props.ref}
      rest={rest}
    >
      {props.children}
    </ResultPageShell>
  )
}

export function ErrorPage(props: ErrorPageProps) {
  const contextI18n = useI18n()
  const options = merge(props, { get i18n() { return props.i18n ?? contextI18n() } })
  const rest = omit(
    props,
    'code', 'title', 'description', 'details', 'referenceId', 'headingLevel', 'size', 'variant',
    'labels', 'i18n', 'focusTitle', 'onReconnect', 'icon', 'actions', 'children', 'class', 'ref',
  )
  const view = createMemo(() => resolveErrorPage(options))
  return (
    <ResultPageShell
      view={view}
      connection={props}
      icon={props.icon}
      actions={props.actions}
      class={props.class}
      ref={props.ref}
      rest={rest}
    >
      {props.children}
    </ResultPageShell>
  )
}
