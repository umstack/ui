import { omit } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { RichSelectController } from '@umstack/core'
import type { RichSelectOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/rich-select'

export type { RichSelectLabels, RichSelectOption, RichSelectOptions } from '@umstack/core'

export interface RichSelectProps extends RichSelectOptions, Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof RichSelectOptions | 'children' | 'ref'> {
  ref?: (element: HTMLDivElement) => void
}

export function RichSelect(props: RichSelectProps) {
  const rest = omit(props,
    'options', 'selectionMode', 'selectedKeys', 'defaultSelectedKeys', 'searchable', 'clearable', 'maxShown',
    'loading', 'name', 'label', 'placeholder', 'description', 'errorMessage', 'required', 'disabled',
    'readOnly', 'validationBehavior', 'variant', 'size', 'radius', 'fullWidth', 'locale', 'labels', 'i18n',
    'onSelectionChange', 'onOpenChange', 'aria-label', 'aria-labelledby', 'aria-describedby', 'class', 'ref')
  const view = useView(
    props,
    () => [
      props.options, props.selectionMode, props.selectedKeys, props.searchable, props.clearable,
      props.maxShown, props.loading, props.name, props.label, props.placeholder, props.description,
      props.errorMessage, props.required, props.disabled, props.readOnly, props.validationBehavior,
      props.variant, props.size, props.radius, props.fullWidth, props.locale, props.labels,
      props['aria-label'], props['aria-labelledby'], props['aria-describedby'],
    ],
    RichSelectController,
  )

  return (
    <div {...rest} {...view.attributes} ref={view.ref} class={['catalog-picker rich-select', props.class]}>
      {view.children()}
    </div>
  )
}
