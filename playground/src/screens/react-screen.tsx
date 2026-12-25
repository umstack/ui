/** @jsxImportSource react */
import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react'
import { Alert } from '@umstack/react/alert'
import { Button } from '@umstack/react/button'
import { EmptyState } from '@umstack/react/empty-state'
import { Skeleton } from '@umstack/react/skeleton'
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
  children: ReactNode
}

/** Title, message line, and the loading, error and empty states of a screen. */
export function ScreenFrame<T>({
  title, subtitle, emptyTitle, emptyText, message = '', locale, headingLevel, load, onData, children,
}: ScreenFrameProps<T>) {
  const texts = screenTexts[locale]
  const [status, setStatus] = useState<ScreenState<T>['status']>('loading')
  const [attempt, setAttempt] = useState(0)
  const section = useRef<HTMLElement>(null)
  const receive = useEffectEvent((state: ScreenState<T>) => {
    if (state.status === 'ready') onData(state.data)
    setStatus(state.status)
  })
  const request = useEffectEvent(() => loadScreen(load, locale, receive))
  useEffect(() => request(), [attempt])
  const retry = () => {
    // The button goes away, so the screen keeps the focus.
    section.current?.focus()
    setAttempt(count => count + 1)
  }

  return (
    <section ref={section} className="screen" aria-label={title} tabIndex={-1}>
      <header>
        <ScreenHeading level={headingLevel} className="screen-title">{title}</ScreenHeading>
        <p className="screen-text">{subtitle}</p>
      </header>
      <p className="screen-message" role="status">{status === 'ready' ? message : status === 'loading' ? texts.loading : ''}</p>
      {status === 'loading' && (
        <div className="screen-stack" aria-hidden="true">
          <Skeleton><div className="screen-block" /></Skeleton>
          <Skeleton><div className="screen-block" /></Skeleton>
        </div>
      )}
      {status === 'error' && (
        <>
          <Alert color="danger" title={texts.errorTitle}>{texts.errorText}</Alert>
          <div className="screen-row"><Button color="primary" onClick={retry}>{texts.retry}</Button></div>
        </>
      )}
      {status === 'empty' && (
        <EmptyState
          title={emptyTitle}
          description={emptyText}
          headingLevel={nextLevel(headingLevel)}
          action={<Button color="primary" onClick={retry}>{texts.reload}</Button>}
        />
      )}
      {status === 'ready' && children}
    </section>
  )
}

export function ScreenHeading({ level, className = 'screen-heading', focusTarget, children }: {
  level: HeadingLevel
  className?: string
  /** Lets the screen move focus here after a step or a selection changes. */
  focusTarget?: boolean
  children: ReactNode
}) {
  const Heading = `h${level}` as const
  return <Heading className={className} tabIndex={focusTarget ? -1 : undefined} data-focus={focusTarget ? '' : undefined}>{children}</Heading>
}
