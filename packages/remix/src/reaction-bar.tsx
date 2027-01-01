import '@umstack/core/css/reaction-bar'
import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { ReactionBarController, ReactionBarState, cls, type ReactionBarOptions } from '@umstack/core'
import { useI18n } from './i18n.js'

export type { ReactionBarLabels, ReactionBarOptions, ReactionItem, ReactionOption } from '@umstack/core'

export interface ReactionBarProps extends ReactionBarOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLDivElement>
}

export function ReactionBar(handle: Handle<ReactionBarProps>) {
  const contextI18n = useI18n(handle)
  const options = () => ({ ...handle.props, i18n: handle.props.i18n ?? contextI18n() })
  const state = new ReactionBarState(`${handle.id}-reaction-bar`, options())
  let controller: ReactionBarController | undefined
  const bind = ref((node: HTMLDivElement, signal: AbortSignal) => {
    const current = controller = new ReactionBarController(node, state, {
      handlers: () => handle.props,
      render: () => { void handle.update() },
    })
    signal.addEventListener('abort', () => {
      current.dispose()
      controller = undefined
    }, { once: true })
  })

  return () => {
    const { id, class: className, mix } = handle.props
    state.sync(options())
    const view = state.view
    handle.queueTask(() => controller?.update())
    return (
      <div
        aria-label={view.groupLabel}
        id={id}
        role="group"
        class={cls('reaction-bar', className)}
        data-size={view.size}
        data-disabled={view.disabled ? '' : undefined}
        mix={[bind, mix]}
      >
        {view.chips.map(chip => (
          <span key={chip.id} class="reaction-chip-wrapper">
            <button
              type="button"
              class="reaction-chip"
              data-reaction-id={chip.id}
              aria-pressed={chip.pressed}
              aria-label={chip.label}
              aria-describedby={chip.people ? chip.tooltipId : undefined}
              disabled={chip.disabled}
            >
              <span class="reaction-chip-emoji" aria-hidden="true">{chip.emoji}</span>
              <span class="reaction-chip-count" aria-hidden="true">{chip.count}</span>
            </button>
            {chip.people && <span id={chip.tooltipId} role="tooltip" class="reaction-chip-tooltip">{chip.people}</span>}
          </span>
        ))}
        {view.canAdd && (
          <span class="reaction-bar-add-wrapper">
            <button
              type="button"
              class="reaction-bar-add"
              aria-label={view.addLabel}
              aria-expanded={view.pickerOpen}
              aria-controls={view.pickerId}
              disabled={view.disabled}
            >
              <span aria-hidden="true">+</span>
            </button>
            <span id={view.pickerId} role="group" class="reaction-bar-picker" aria-label={view.pickerLabel} hidden={!view.pickerOpen}>
              {view.options.map(option => (
                <button
                  key={option.id}
                  type="button"
                  class="reaction-picker-option"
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
}
