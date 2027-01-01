import '@umstack/core/css/choice-cards'
import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { ChoiceCardsState, cls, connectChoiceCards, syncChoiceCards } from '@umstack/core'
import type { AccessibilityProps, ChoiceCardsOptions, I18nContextValue } from '@umstack/core'
import { useI18n } from './i18n.js'

export type { ChoiceCardOption, ChoiceCardsLabels, ChoiceCardsMode } from '@umstack/core'

export interface ChoiceCardsProps
  extends AccessibilityProps, Omit<ChoiceCardsOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  onValueChange?: (value: string[]) => void
  class?: string
  mix?: MixValue<HTMLFieldSetElement>
}

const fieldOptions = (props: ChoiceCardsProps, contextI18n: I18nContextValue): ChoiceCardsOptions => ({
  ...props,
  i18n: props.i18n ?? contextI18n,
  ariaLabel: props['aria-label'],
  ariaLabelledby: props['aria-labelledby'],
  ariaDescribedby: props['aria-describedby'],
})

export function ChoiceCards(handle: Handle<ChoiceCardsProps>) {
  const contextI18n = useI18n(handle)
  const id = `${handle.id}-choice-cards`
  const state = new ChoiceCardsState(id, fieldOptions(handle.props, contextI18n()))
  let root: HTMLFieldSetElement | undefined
  const bind = ref((node: HTMLFieldSetElement, signal) => {
    root = node
    const disconnect = connectChoiceCards(node, state, {
      onValueChange: value => handle.props.onValueChange?.(value),
      render: () => { void handle.update() },
    })
    signal.addEventListener('abort', () => {
      disconnect()
      root = undefined
    }, { once: true })
  })

  return () => {
    const props = handle.props
    state.sync(fieldOptions(props, contextI18n()))
    const view = state.view
    handle.queueTask(() => { if (root) syncChoiceCards(root, view) })
    return (
      <fieldset
        class={cls('choice-cards', props.class)}
        aria-label={view.groupLabel}
        aria-labelledby={view.groupLabelledby}
        aria-describedby={view.describedBy}
        data-disabled={props.disabled ? 'true' : undefined}
        data-readonly={props.readOnly ? 'true' : undefined}
        data-required={props.required ? 'true' : undefined}
        data-invalid={view.error ? 'true' : undefined}
        mix={[bind, ...(Array.isArray(props.mix) ? props.mix : props.mix ? [props.mix] : [])]}
      >
        {props.label && <legend id={`${id}-label`} class="choice-cards-label">{props.label}</legend>}
        {props.description && <p id={`${id}-description`} class="choice-cards-description">{props.description}</p>}
        <div class="choice-cards-grid">
          {view.items.map(item => (
            <label
              key={item.value}
              for={item.id}
              class="choice-card"
              data-checked={item.checked ? 'true' : undefined}
              data-disabled={item.disabled ? 'true' : undefined}
            >
              {item.imageSrc && <img class="choice-card-media" src={item.imageSrc} alt={item.imageAlt} />}
              <div class="choice-card-body">
                <div class="choice-card-top">
                  <div class="choice-card-heading">
                    <span class="choice-card-title">{item.title}</span>
                    {item.badge && <span class="choice-card-badge">{item.badge}</span>}
                  </div>
                  <input
                    id={item.id}
                    type={item.inputType}
                    name={item.inputName}
                    value={item.value}
                    class="choice-card-input"
                    checked={item.checked}
                    disabled={item.disabled}
                    required={view.required && !item.disabled}
                  />
                </div>
                {item.description && <span class="choice-card-description">{item.description}</span>}
              </div>
            </label>
          ))}
        </div>
        <p id={`${id}-error`} class="choice-cards-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
        <p class="choice-cards-status" role="status">{view.status}</p>
      </fieldset>
    )
  }
}
