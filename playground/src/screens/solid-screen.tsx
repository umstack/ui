/** @jsxImportSource @solidjs/web */
import { createSignal, onCleanup, onSettled, Show, untrack } from 'solid-js'
import { Dynamic, type JSX } from '@solidjs/web'
import { Alert } from '@umstack/solid/alert'
import { Button } from '@umstack/solid/button'
import { EmptyState } from '@umstack/solid/empty-state'
import { Skeleton } from '@umstack/solid/skeleton'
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
  children: JSX.Element
}

/** Title, message line, and the loading, error and empty states of a screen. */
export function ScreenFrame<T>(props: ScreenFrameProps<T>) {
  const texts = () => screenTexts[props.locale]
  const [status, setStatus] = createSignal<ScreenState<T>['status']>('loading')
  let section!: HTMLElement
  let stop: (() => void) | undefined
  const start = () => untrack(() => {
    stop?.()
    stop = loadScreen(props.load, props.locale, state => {
      if (state.status === 'ready') props.onData(state.data)
      setStatus(state.status)
    })
  })
  onSettled(start)
  onCleanup(() => stop?.())
  const retry = () => {
    // The button goes away, so the screen keeps the focus.
    section.focus()
    start()
  }

  return (
    <section ref={section} class="screen" aria-label={props.title} tabindex={-1}>
      <header>
        <ScreenHeading level={props.headingLevel} class="screen-title">{props.title}</ScreenHeading>
        <p class="screen-text">{props.subtitle}</p>
      </header>
      <p class="screen-message" role="status">{status() === 'ready' ? props.message : status() === 'loading' ? texts().loading : ''}</p>
      <Show when={status() === 'loading'}>
        <div class="screen-stack" aria-hidden="true">
          <Skeleton><div class="screen-block" /></Skeleton>
          <Skeleton><div class="screen-block" /></Skeleton>
        </div>
      </Show>
      <Show when={status() === 'error'}>
        <Alert color="danger" title={texts().errorTitle}>{texts().errorText}</Alert>
        <div class="screen-row"><Button color="primary" onClick={retry}>{texts().retry}</Button></div>
      </Show>
      <Show when={status() === 'empty'}>
        <EmptyState
          title={props.emptyTitle}
          description={props.emptyText}
          headingLevel={nextLevel(props.headingLevel)}
          action={<Button color="primary" onClick={retry}>{texts().reload}</Button>}
        />
      </Show>
      <Show when={status() === 'ready'}>{props.children}</Show>
    </section>
  )
}

export function ScreenHeading(props: {
  level: HeadingLevel
  class?: string
  /** Lets the screen move focus here after a step or a selection changes. */
  focusTarget?: boolean
  children: JSX.Element
}) {
  return (
    <Dynamic
      component={`h${props.level}` as 'h1'}
      class={props.class ?? 'screen-heading'}
      tabindex={props.focusTarget ? -1 : undefined}
      data-focus={props.focusTarget ? '' : undefined}
    >
      {props.children}
    </Dynamic>
  )
}
