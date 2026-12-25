import '@umstack/core/css/result-page'
import { createMemo, createUniqueId, For, omit, untrack } from 'solid-js'
import { dynamic, type JSX } from '@solidjs/web'
import {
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
  disableAnimation?: boolean
  icon?: JSX.Element
  actions?: JSX.Element
  children?: JSX.Element
  class?: JSX.HTMLAttributes<HTMLElement>['class']
  ref?: (element: HTMLElement) => void
  rest: JSX.HTMLAttributes<HTMLElement>
}) {
  const id = createUniqueId()
  const Heading = dynamic(() => `h${props.view().headingLevel}` as const)
  const hasActions = () => props.actions != null || props.children != null

  return (
    <section
      {...props.rest}
      ref={node => { untrack(() => props.ref?.(node)) }}
      class={['result-page', props.class]}
      data-status={props.view().status}
      data-tone={props.view().tone}
      data-size={props.view().size}
      data-variant={props.view().variant}
      data-disable-animation={props.disableAnimation ? '' : undefined}
      role={props.view().role}
      aria-labelledby={`${id}-title`}
      aria-describedby={props.view().description ? `${id}-description` : undefined}
    >
      <div class="result-page-icon" aria-hidden="true">
        {props.icon ?? (
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <For each={props.view().iconPaths}>{d => <path d={d} />}</For>
          </svg>
        )}
      </div>
      {props.view().code && <span class="result-page-code">{props.view().code}</span>}
      <div class="result-page-body">
        <Heading id={`${id}-title`} class="result-page-title">{props.view().title}</Heading>
        {props.view().description && (
          <p id={`${id}-description`} class="result-page-description">{props.view().description}</p>
        )}
        {props.view().details && <p class="result-page-details">{props.view().details}</p>}
      </div>
      {hasActions() && (
        <div class="result-page-actions">
          {props.actions}
          {props.children}
        </div>
      )}
    </section>
  )
}

export function ResultPage(props: ResultPageProps) {
  const rest = omit(
    props,
    'status', 'title', 'description', 'code', 'details', 'headingLevel', 'size', 'variant',
    'live', 'disableAnimation', 'icon', 'actions', 'children', 'class', 'ref',
  )
  const view = createMemo(() => resolveResultPage(props))
  return (
    <ResultPageShell
      view={view}
      disableAnimation={props.disableAnimation}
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
  const rest = omit(
    props,
    'code', 'title', 'description', 'details', 'referenceId', 'headingLevel', 'size', 'variant',
    'disableAnimation', 'labels', 'icon', 'actions', 'children', 'class', 'ref',
  )
  const view = createMemo(() => resolveErrorPage(props))
  return (
    <ResultPageShell
      view={view}
      disableAnimation={props.disableAnimation}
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
