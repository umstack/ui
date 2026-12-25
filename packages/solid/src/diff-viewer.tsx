import { createEffect, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { DiffViewerController } from '@umstack/core'
import type { DiffViewerOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/diff-viewer'

export type { DiffViewerLabels, DiffViewerResult, DiffViewerView } from '@umstack/core'

export interface DiffViewerProps extends DiffViewerOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof DiffViewerOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
}

export function DiffViewer(props: DiffViewerProps) {
  const contextI18n = useI18n()
  const i18n = () => props.i18n ?? contextI18n()
  const rest = omit(props, 'oldText', 'newText', 'label', 'view', 'defaultView', 'onViewChange', 'onCompare', 'context', 'maxLength',
    'hideViewSwitch', 'textLang', 'labels', 'locale', 'i18n', 'class', 'ref')
  let root!: HTMLElement
  let controller: DiffViewerController | undefined
  onSettled(() => {
    const current = controller = new DiffViewerController(root, () => {
      const currentI18n = i18n()
      return {
        oldText: props.oldText,
        newText: props.newText,
        label: props.label,
        view: props.view,
        defaultView: props.defaultView,
        onViewChange: props.onViewChange,
        onCompare: props.onCompare,
        context: props.context,
        maxLength: props.maxLength,
        hideViewSwitch: props.hideViewSwitch,
        textLang: props.textLang,
        labels: props.labels,
        locale: props.locale ?? currentI18n.locale,
        i18n: currentI18n,
      }
    })
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.oldText, props.newText, props.label, props.view, props.context, props.maxLength, props.hideViewSwitch, props.textLang, props.labels, props.locale, props.i18n, contextI18n()],
    () => { untrack(() => controller?.sync()) },
  )

  // The controller fills the element.
  return (
    <section
      aria-label={props.label}
      {...rest}
      ref={node => { root = node; untrack(() => props.ref?.(node)) }}
      class={['diff-viewer', props.class]}
    />
  )
}
