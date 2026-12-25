import '@umstack/core/css/reaction-bar'
import { useLayoutEffect, useRef, type HTMLAttributes, type Ref } from 'react'
import { ReactionBarController, cls, type ReactionBarOptions } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'

export type { ReactionBarLabels, ReactionBarOptions, ReactionItem, ReactionOption } from '@umstack/core'

export interface ReactionBarProps
  extends ReactionBarOptions,
    Omit<HTMLAttributes<HTMLDivElement>, keyof ReactionBarOptions | 'children'> {
  ref?: Ref<HTMLDivElement>
}

export function ReactionBar(props: ReactionBarProps) {
  const {
    reactions, defaultReactions, availableReactions, allowAdd, disabled, size, locale,
    labels, onToggle, onAdd, onReactionsChange, className, ref, ...rest
  } = props
  const rootRef = useRef<HTMLDivElement>(null)
  const latest = useRef(props)
  const controller = useRef<ReactionBarController | undefined>(undefined)
  const mergedRef = useMergedRef(rootRef, ref)

  useLayoutEffect(() => {
    latest.current = props
    controller.current?.sync()
  })
  useLayoutEffect(() => {
    const current = controller.current ??= new ReactionBarController(rootRef.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  return (
    <div
      {...rest}
      ref={mergedRef}
      role="group"
      aria-label={labels?.groupLabel ?? 'Reactions'}
      className={cls('reaction-bar', className)}
    />
  )
}
