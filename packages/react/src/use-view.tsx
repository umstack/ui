import { createElement, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { CSSProperties, ReactNode, Ref } from 'react'
import type { View, ViewAttributes, ViewNode } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'

const reactNames: Readonly<Record<string, string>> = {
  class: 'className', tabindex: 'tabIndex', referrerpolicy: 'referrerPolicy', value: 'defaultValue', checked: 'defaultChecked',
}

function reactProps(attributes: ViewAttributes): Record<string, unknown> {
  return Object.fromEntries(Object.entries(attributes).map(([name, value]) => {
    if (name !== 'style') return [reactNames[name] ?? name, value]
    return [name, Object.fromEntries((value as string).split(';').map(rule => rule.split(':').map(part => part.trim()))) as CSSProperties]
  }))
}

function reactNodes(nodes: readonly ViewNode[]): ReactNode[] {
  return nodes.map((node, index) => typeof node === 'string'
    ? node
    : createElement(node.tag, { ...reactProps(node.attributes), key: index }, node.children.length > 0 ? reactNodes(node.children) : undefined))
}

interface Controller {
  connect: () => void
  disconnect: () => void
  sync: () => void
}

const noStore = () => () => {}

/**
 * Connects a core controller that owns the content of an element. React writes that content only on a server
 * and while it hydrates, always the same elements, so it never touches what the controller changes later.
 */
export function useView<Options extends object, Element extends HTMLElement>(
  options: Options,
  ref: Ref<Element> | undefined,
  createView: (options: Options) => View,
  Controller: new (root: HTMLElement, readOptions: () => Options) => Controller,
): { ref: Ref<Element>; children: ReactNode } & Record<`data-${string}`, unknown> {
  const root = useRef<Element>(null)
  const latest = useRef(options)
  const controller = useRef<Controller>(undefined)
  const mergedRef = useMergedRef(root, ref)
  const fromServer = useSyncExternalStore(noStore, () => false, () => true)
  const [first] = useState(() => {
    const view = fromServer ? createView(options) : undefined
    return { ...(view && reactProps(view.attributes)), children: view && reactNodes(view.children) }
  })

  useLayoutEffect(() => {
    latest.current = options
    controller.current?.sync()
  })
  useLayoutEffect(() => {
    const current = controller.current ??= new Controller(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [Controller])

  return { ...first, ref: mergedRef }
}
