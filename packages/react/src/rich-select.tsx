import type { HTMLAttributes, Ref } from 'react'
import { cls, RichSelectController } from '@umstack/core'
import type { RichSelectOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/rich-select'

export type { RichSelectLabels, RichSelectOption, RichSelectOptions } from '@umstack/core'

export interface RichSelectProps extends RichSelectOptions, Omit<HTMLAttributes<HTMLDivElement>, keyof RichSelectOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLDivElement>
}

export function RichSelect(props: RichSelectProps) {
  const {
    options, selectionMode, selectedKeys, defaultSelectedKeys, searchable, clearable, maxShown, loading,
    name, label, placeholder, description, errorMessage, required, disabled, readOnly, validationBehavior,
    variant, size, radius, fullWidth, locale, labels, i18n, onSelectionChange, onOpenChange,
    'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby, 'aria-describedby': ariaDescribedby,
    className, ref, ...rest
  } = props
  const view = useView(props, ref, RichSelectController)

  return <div {...rest} {...view} className={cls('catalog-picker rich-select', className)} />
}
