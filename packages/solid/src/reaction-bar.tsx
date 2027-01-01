import '@umstack/core/css/reaction-bar'
import { createEffect, createMemo, createSignal, createUniqueId, flush, For, omit, onSettled, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { ReactionBarController, ReactionBarState } from '@umstack/core'
import type { I18nContextValue, ReactionBarOptions, ReactionChipView, ReactionPickerOptionView } from '@umstack/core'
import { useI18n } from './i18n.js'

export type { ReactionBarLabels, ReactionBarOptions, ReactionItem, ReactionOption } from '@umstack/core'

export interface ReactionBarProps
  extends ReactionBarOptions,
    Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof ReactionBarOptions | 'children' | 'ref'> {
  ref?: (element: HTMLDivElement) => void
}

const barOptions = (props: ReactionBarProps, i18n: I18nContextValue): ReactionBarOptions => ({
  reactions: props.reactions,
  defaultReactions: props.defaultReactions,
  availableReactions: props.availableReactions,
  allowAdd: props.allowAdd,
  disabled: props.disabled,
  size: props.size,
  locale: props.locale,
  labels: props.labels,
  i18n,
})

export function ReactionBar(props: ReactionBarProps) {
  const contextI18n = useI18n()
  const i18n = () => props.i18n ?? contextI18n()
  const rest = omit(
    props,
    'reactions', 'defaultReactions', 'availableReactions', 'allowAdd', 'disabled', 'size',
    'locale', 'labels', 'i18n', 'onToggle', 'onAdd', 'onReactionsChange', 'class', 'ref',
  )
  const id = `${createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '-')}-reactions`
  const state = untrack(() => new ReactionBarState(id, barOptions(props, i18n())))
  const [version, setVersion] = createSignal(0)
  let root!: HTMLDivElement
  let controller: ReactionBarController | undefined

  const view = createMemo(() => {
    version()
    state.sync(barOptions(props, i18n()))
    return state.view
  })
  // Keyed by id, so a button keeps its element, and the focus, when its state changes.
  const chipIds = createMemo(() => view().chips.map(chip => chip.id))
  const optionIds = createMemo(() => view().options.map(option => option.id))

  createEffect(view, () => { controller?.update() })
  onSettled(() => {
    const current = controller = new ReactionBarController(root, state, {
      handlers: () => props,
      render: () => {
        setVersion(value => value + 1)
        flush()
      },
    })
    return () => {
      current.dispose()
      controller = undefined
    }
  })

  return (
    <div
      aria-label={view().groupLabel}
      {...rest}
      ref={node => { root = node; untrack(() => props.ref?.(node)) }}
      role="group"
      class={['reaction-bar', props.class]}
      data-size={view().size}
      data-disabled={view().disabled ? '' : undefined}
    >
      <For each={chipIds()}>{chipId => {
        const chip = createMemo<ReactionChipView>(previous => view().chips.find(entry => entry.id === chipId) ?? previous!)
        return (
          <span class="reaction-chip-wrapper">
            <button
              type="button"
              class="reaction-chip"
              data-reaction-id={chipId}
              aria-pressed={chip().pressed ? 'true' : 'false'}
              aria-label={chip().label}
              aria-describedby={chip().people ? chip().tooltipId : undefined}
              disabled={chip().disabled}
            >
              <span class="reaction-chip-emoji" aria-hidden="true">{chip().emoji}</span>
              <span class="reaction-chip-count" aria-hidden="true">{chip().count}</span>
            </button>
            <Show when={chip().people}>
              <span id={chip().tooltipId} role="tooltip" class="reaction-chip-tooltip">{chip().people}</span>
            </Show>
          </span>
        )
      }}</For>
      <Show when={view().canAdd}>
        <span class="reaction-bar-add-wrapper">
          <button
            type="button"
            class="reaction-bar-add"
            aria-label={view().addLabel}
            aria-expanded={view().pickerOpen ? 'true' : 'false'}
            aria-controls={view().pickerId}
            disabled={view().disabled}
          >
            <span aria-hidden="true">+</span>
          </button>
          <span id={view().pickerId} role="group" class="reaction-bar-picker" aria-label={view().pickerLabel} hidden={!view().pickerOpen}>
            <For each={optionIds()}>{optionId => {
              const option = createMemo<ReactionPickerOptionView>(
                previous => view().options.find(entry => entry.id === optionId) ?? previous!,
              )
              return (
                <button
                  type="button"
                  class="reaction-picker-option"
                  data-reaction-id={optionId}
                  aria-label={option().label}
                  aria-pressed={option().pressed ? 'true' : 'false'}
                  title={option().label}
                  disabled={option().disabled}
                >
                  {option().emoji}
                </button>
              )
            }}</For>
          </span>
        </span>
      </Show>
    </div>
  )
}
