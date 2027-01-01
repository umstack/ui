import { ref } from '@remix-run/component'
import type { Handle, RemixNode } from '@remix-run/component'
import { CheckboxGroupState, cls } from '@umstack/core'
import type { CheckboxGroupOptions, Orientation, Radius, SemanticColor, Size } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/checkbox-group'

export interface CheckboxGroupProps extends CheckboxGroupOptions {
  name?: string
  label?: string
  'aria-label'?: string
  description?: string
  orientation?: Orientation
  color?: SemanticColor
  size?: Size
  radius?: Radius
  lineThrough?: boolean
  disableAnimation?: boolean
  class?: string
  children?: RemixNode
  onValueChange?: (value: string[]) => void
}

class CheckboxGroupContext {
  state = new CheckboxGroupState()
  props: CheckboxGroupProps = {}
  helperId: string | undefined
  selected: ReadonlySet<string> = new Set()
  defaultSelected: ReadonlySet<string> = new Set()
  /** What every checkbox shows of the group. The same object while nothing in it changed. */
  look: ReturnType<CheckboxGroupContext['readLook']> | undefined
  /** Called after every render of the group. */
  readonly checkboxes = new Set<() => void>()
  select: (value: string, checked: boolean) => void = () => {}
  reportInvalid: () => void = () => {}

  readSelection() {
    this.selected = new Set(this.state.value)
    this.defaultSelected = new Set(this.state.defaultValue)
  }

  refresh() {
    this.readSelection()
    const { look } = this
    const next = this.readLook()
    if (!look || (Object.keys(next) as (keyof typeof next)[]).some(name => next[name] !== look[name])) this.look = next
  }

  private readLook() {
    const { required, validationBehavior, name, disabled, readOnly, color, size, radius, lineThrough, disableAnimation } = this.props
    return {
      name, disabled, readOnly, color, size, radius, lineThrough, disableAnimation,
      required: required && !this.selected.size && validationBehavior === 'native',
      ariaRequired: required && validationBehavior === 'aria' || undefined,
      invalid: this.state.invalid || undefined,
      nativeError: this.state.nativeError,
      helperId: this.helperId,
    }
  }
}

export function CheckboxGroup(handle: Handle<CheckboxGroupProps & { setup?: CheckboxGroupProps }, CheckboxGroupContext>) {
  const props = handle.props.setup ?? {}
  const contextI18n = useI18n(handle)

  const context = new CheckboxGroupContext()
  let form: HTMLFormElement | null = null
  let formObserver: MutationObserver | undefined
  handle.context.set(context)
  context.select = (value, checked) => {
    const next = context.state.select(value, checked)
    if (!next) return
    context.readSelection()
    context.props.onValueChange?.(next)
    handle.update()
  }
  context.reportInvalid = () => { context.state.reportInvalid(); handle.update() }

  return () => {
    const current = { ...props, ...handle.props }
    const validationBehavior = current.validationBehavior ?? (form?.noValidate ? 'aria' : 'native')
    context.props = { ...current, validationBehavior, i18n: current.i18n ?? contextI18n() }
    context.state.update(context.props)
    const { state } = context
    const helper = state.invalid ? state.error : current.description
    context.helperId = helper ? `${handle.id}-helper` : undefined
    context.refresh()
    // Notify after reconciliation so removed children cannot schedule stale renders.
    handle.queueTask(() => { for (const refresh of context.checkboxes) refresh() })

    return <fieldset class={cls('checkbox-group', current.class)} disabled={current.disabled}
      aria-label={current['aria-label']} aria-describedby={context.helperId} aria-invalid={state.invalid || undefined}
      data-orientation={current.orientation} data-required={current.required || undefined} data-invalid={state.invalid || undefined}
      mix={[ref((node: HTMLFieldSetElement, signal) => {
        const owner = node.closest('form')
        if (form === owner) return
        form = owner
        if (!form) return
        form.addEventListener('reset', event => {
          // Wait for later listeners, which may cancel, and for the browser's own reset.
          setTimeout(() => {
            if (signal.aborted || event.defaultPrevented) return
            state.reset()
            handle.update()
          })
        }, { signal })
        formObserver?.disconnect()
        formObserver = new MutationObserver(() => handle.update())
        formObserver.observe(form, { attributes: true, attributeFilter: ['novalidate'] })
        signal.addEventListener('abort', () => { formObserver?.disconnect(); form = null }, { once: true })
        if (current.validationBehavior === undefined && form.noValidate) handle.update()
      })]}>
      {current.label && <legend class="checkbox-group-label">{current.label}</legend>}
      <div class="checkbox-group-options">{current.children}</div>
      {helper && <div id={context.helperId} class="checkbox-group-helper">{helper}</div>}
    </fieldset>
  }
}
