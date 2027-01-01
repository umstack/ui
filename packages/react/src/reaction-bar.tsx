import '@umstack/core/css/reaction-bar'
import { useEffect, useId, useLayoutEffect, useReducer, useRef, useState, type HTMLAttributes, type Ref } from 'react'
import { ReactionBarController, ReactionBarState, cls, type ReactionBarOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'

export type { ReactionBarLabels, ReactionBarOptions, ReactionItem, ReactionOption } from '@umstack/core'

export interface ReactionBarProps
  extends ReactionBarOptions,
    Omit<HTMLAttributes<HTMLDivElement>, keyof ReactionBarOptions | 'children'> {
  ref?: Ref<HTMLDivElement>
}

const useIsomorphicLayoutEffect = typeof document !== 'undefined' ? useLayoutEffect : useEffect

export function ReactionBar(props: ReactionBarProps) {
  'use no memo'
  const {
    reactions, defaultReactions, availableReactions, allowAdd, disabled, size, locale,
    labels, i18n, onToggle, onAdd, onReactionsChange, className, ref, ...rest
  } = props
  const id = `um-rb-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const contextI18n = useI18n()
  const options = { ...props, i18n: i18n ?? contextI18n }
  const [state] = useState(() => new ReactionBarState(id, options))
  const [, rerender] = useReducer((count: number) => count + 1, 0)
  const rootRef = useRef<HTMLDivElement>(null)
  const controllerRef = useRef<ReactionBarController | null>(null)
  const latest = useRef(props)
  const mergedRef = useMergedRef(rootRef, ref)

  state.sync(options)
  const view = state.view

  useIsomorphicLayoutEffect(() => {
    latest.current = props
    controllerRef.current?.update()
  })
  useIsomorphicLayoutEffect(() => {
    const controller = new ReactionBarController(rootRef.current!, state, {
      handlers: () => latest.current,
      render: rerender,
    })
    controllerRef.current = controller
    return () => {
      controller.dispose()
      controllerRef.current = null
    }
  }, [state])

  return (
    <div
      aria-label={view.groupLabel}
      {...rest}
      ref={mergedRef}
      role="group"
      className={cls('reaction-bar', className)}
      data-size={view.size}
      data-disabled={view.disabled ? '' : undefined}
    >
      {view.chips.map(chip => (
        <span key={chip.id} className="reaction-chip-wrapper">
          <button
            type="button"
            className="reaction-chip"
            data-reaction-id={chip.id}
            aria-pressed={chip.pressed}
            aria-label={chip.label}
            aria-describedby={chip.people ? chip.tooltipId : undefined}
            disabled={chip.disabled}
          >
            <span className="reaction-chip-emoji" aria-hidden="true">{chip.emoji}</span>
            <span className="reaction-chip-count" aria-hidden="true">{chip.count}</span>
          </button>
          {chip.people && <span id={chip.tooltipId} role="tooltip" className="reaction-chip-tooltip">{chip.people}</span>}
        </span>
      ))}
      {view.canAdd && (
        <span className="reaction-bar-add-wrapper">
          <button
            type="button"
            className="reaction-bar-add"
            aria-label={view.addLabel}
            aria-expanded={view.pickerOpen}
            aria-controls={view.pickerId}
            disabled={view.disabled}
          >
            <span aria-hidden="true">+</span>
          </button>
          <span id={view.pickerId} role="group" className="reaction-bar-picker" aria-label={view.pickerLabel} hidden={!view.pickerOpen}>
            {view.options.map(option => (
              <button
                key={option.id}
                type="button"
                className="reaction-picker-option"
                data-reaction-id={option.id}
                aria-label={option.label}
                aria-pressed={option.pressed}
                title={option.label}
                disabled={option.disabled}
              >
                {option.emoji}
              </button>
            ))}
          </span>
        </span>
      )}
    </div>
  )
}
