import { createElement, useLayoutEffect, useRef } from 'react'
import type { CSSProperties, ReactNode, Ref } from 'react'
import { firstView } from '@umstack/core'
import type { I18nContextValue, View, ViewAttributes, ViewNode } from '@umstack/core'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'

const reactNames: Readonly<Record<string, string>> = {
  autocomplete: 'autoComplete', checked: 'defaultChecked', class: 'className', colspan: 'colSpan', datetime: 'dateTime', enterkeyhint: 'enterKeyHint', maxlength: 'maxLength', novalidate: 'noValidate',
  readonly: 'readOnly', referrerpolicy: 'referrerPolicy', rowspan: 'rowSpan', 'stroke-linecap': 'strokeLinecap', 'stroke-linejoin': 'strokeLinejoin', 'stroke-width': 'strokeWidth',
  tabindex: 'tabIndex', value: 'defaultValue',
}

function reactStyle(style: string): CSSProperties {
  return Object.fromEntries(style.split(';').map(rule => {
    const colon = rule.indexOf(':')
    const name = rule.slice(0, colon)
    return [name.startsWith('--') ? name : name.replace(/-./g, letters => letters[1]!.toUpperCase()), rule.slice(colon + 1)]
  }))
}

function reactProps(attributes: ViewAttributes, tag?: string): Record<string, unknown> {
  return Object.fromEntries(Object.entries(attributes).map(([name, value]) => [
    // The value of an option belongs to the option itself.
    tag === 'option' ? name : reactNames[name] ?? name,
    name === 'style' ? reactStyle(value as string) : value,
  ]))
}

function reactNodes(nodes: readonly ViewNode[]): ReactNode[] {
  return nodes.map((node, key) => {
    if (typeof node === 'string') return node
    const props = { ...reactProps(node.attributes, node.tag), key }
    // React has its own way to say what a field holds.
    if (node.tag === 'textarea') return createElement('textarea', { ...props, defaultValue: node.value })
    if (node.tag === 'option') return createElement('option', { ...props, selected: undefined }, reactNodes(node.children))
    if (node.tag === 'select') return createElement('select', { ...props, defaultValue: node.value }, reactNodes(node.children))
    return createElement(node.tag, props, node.children.length > 0 ? reactNodes(node.children) : undefined)
  })
}

interface Controller {
  view: () => View
  connect: () => void
  disconnect: () => void
  sync: () => void
}

/**
 * Connects a core controller that owns the content of an element. React writes that content only on a server. In a
 * browser it knows no more than an empty text, so it neither compares what the server sent, which can be in another
 * time zone, nor touches what the controller changes.
 */
export function useView<Options extends { i18n?: I18nContextValue }, Element extends HTMLElement>(
  props: Options,
  ref: Ref<Element> | undefined,
  Controller: new (root: HTMLElement | undefined, readOptions: () => Options) => Controller,
  createView: (options: Options) => View = first => firstView(Controller, first),
): { ref: Ref<Element>; children: ReactNode; suppressHydrationWarning?: true } & Record<`data-${string}`, unknown> {
  const contextI18n = useI18n()
  const options = { ...props, i18n: props.i18n ?? contextI18n }
  const root = useRef<Element>(null)
  const latest = useRef<Options>(options)
  const controller = useRef<Controller>(undefined)
  const mergedRef = useMergedRef(root, ref)

  useLayoutEffect(() => {
    latest.current = options
    controller.current?.sync()
  })
  useLayoutEffect(() => {
    const current = controller.current ??= new Controller(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [Controller])

  if (typeof document === 'undefined') {
    const { attributes, children } = createView(options)
    return { ...reactProps(attributes), ref: mergedRef, children: reactNodes(children) }
  }
  return { ref: mergedRef, children: '', suppressHydrationWarning: true }
}
