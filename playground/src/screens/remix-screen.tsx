/** @jsxImportSource @remix-run/component */
import { on, ref, type Handle, type RemixNode } from '@remix-run/component'
import { Alert } from '@umstack/remix/alert'
import { Button } from '@umstack/remix/button'
import { EmptyState } from '@umstack/remix/empty-state'
import { Skeleton } from '@umstack/remix/skeleton'
import { loadScreen, nextLevel, screenTexts, type HeadingLevel, type LoadScreen, type ScreenLocale, type ScreenState } from './screen'
import './screen.css'

export interface ScreenFrameProps<T> {
  title: string
  subtitle: string
  emptyTitle: string
  emptyText: string
  /** News for the reader, such as "Saved". It is also announced. */
  message?: string
  locale: ScreenLocale
  headingLevel: HeadingLevel
  load: LoadScreen<T>
  onData: (data: T) => void
  children: RemixNode
}

/** Title, message line, and the loading, error and empty states of a screen. */
export function ScreenFrame<T>(handle: Handle<ScreenFrameProps<T>>) {
  let status: ScreenState<T>['status'] = 'loading'
  let section: HTMLElement | undefined
  let stop: (() => void) | undefined
  const start = () => {
    stop?.()
    stop = loadScreen(handle.props.load, handle.props.locale, state => {
      if (state.status === 'ready') handle.props.onData(state.data)
      status = state.status
      if (section) void handle.update()
    })
  }
  const retry = () => {
    // The button goes away, so the screen keeps the focus.
    section?.focus()
    start()
  }
  start()
  handle.signal.addEventListener('abort', () => stop?.())

  return () => {
    const { title, subtitle, emptyTitle, emptyText, message = '', locale, headingLevel, children } = handle.props
    const texts = screenTexts[locale]
    return (
      <section class="screen" aria-label={title} tabIndex={-1} mix={ref((node: HTMLElement) => { section = node })}>
        <header>
          <ScreenHeading level={headingLevel} class="screen-title">{title}</ScreenHeading>
          <p class="screen-text">{subtitle}</p>
        </header>
        <p class="screen-message" role="status">{status === 'ready' ? message : status === 'loading' ? texts.loading : ''}</p>
        {status === 'loading' ? (
          <div class="screen-stack" aria-hidden="true">
            <Skeleton><div class="screen-block" /></Skeleton>
            <Skeleton><div class="screen-block" /></Skeleton>
          </div>
        ) : null}
        {status === 'error' ? (
          <div class="screen-stack">
            <Alert setup={{ color: 'danger' }} title={texts.errorTitle}>{texts.errorText}</Alert>
            <div class="screen-row"><Button setup={{ color: 'primary' }} mix={on('click', retry)}>{texts.retry}</Button></div>
          </div>
        ) : null}
        {status === 'empty' ? (
          <EmptyState
            setup={{ headingLevel: nextLevel(headingLevel) }}
            title={emptyTitle}
            description={emptyText}
            action={<Button setup={{ color: 'primary' }} mix={on('click', retry)}>{texts.reload}</Button>}
          />
        ) : null}
        {status === 'ready' ? children : null}
      </section>
    )
  }
}

export function ScreenHeading(handle: Handle<{
  level: HeadingLevel
  class?: string
  /** Lets the screen move focus here after a step or a selection changes. */
  focusTarget?: boolean
  children: RemixNode
}>) {
  return () => {
    const { level, class: className = 'screen-heading', focusTarget, children } = handle.props
    const Heading = `h${level}` as const
    return <Heading class={className} tabIndex={focusTarget ? -1 : undefined} data-focus={focusTarget ? '' : undefined}>{children}</Heading>
  }
}
