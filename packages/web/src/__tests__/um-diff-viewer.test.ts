import '../register.js'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { DiffViewerOptions, DiffViewerResult, DiffViewerView } from '@umstack/core'
import { diffViewerContract } from '../../../core/test-support/diff-viewer-contract.js'
import type { UmDiffViewer } from '../elements/um-diff-viewer.js'

function apply(element: UmDiffViewer, props: Partial<DiffViewerOptions>) {
  const attributes = {
    label: 'label', view: 'view', defaultView: 'default-view', context: 'context', maxLength: 'max-length', hideViewSwitch: 'hide-view-switch', textLang: 'text-lang',
  } as const
  for (const [prop, attribute] of Object.entries(attributes) as [keyof typeof attributes, string][]) {
    if (!(prop in props)) continue
    const value = props[prop]
    if (value === undefined || value === false) element.removeAttribute(attribute)
    else element.setAttribute(attribute, value === true ? '' : String(value))
  }
  if ('labels' in props) element.labels = props.labels
  if (props.oldText !== undefined) element.oldText = props.oldText
  if (props.newText !== undefined) element.newText = props.newText
}

diffViewerContract('Web', async initial => {
  const container = document.createElement('div')
  const element = document.createElement('um-diff-viewer') as UmDiffViewer
  let current = initial
  element.addEventListener('um-view-change', event => current.onViewChange?.((event as CustomEvent<{ view: DiffViewerView }>).detail.view))
  element.addEventListener('um-compare', event => current.onCompare?.((event as CustomEvent<DiffViewerResult>).detail))
  apply(element, initial)
  container.append(element)
  document.body.append(container)
  return {
    container,
    flush: () => Promise.resolve(),
    destroy: () => container.remove(),
    async update(next) {
      current = { ...current, ...next }
      apply(element, next)
      await Promise.resolve()
    },
  }
})

describe('um-diff-viewer element', () => {
  afterEach(() => document.body.replaceChildren())

  it('reads parsed attributes and keeps its state without comparing again when moved', () => {
    const compared = vi.fn()
    document.body.addEventListener('um-compare', compared)
    document.body.innerHTML = '<main></main><um-diff-viewer old-text="a" new-text="b" aria-labelledby="title" default-view="unified"></um-diff-viewer>'
    const element = document.querySelector<UmDiffViewer>('um-diff-viewer')!
    expect(element.querySelector('section')!.getAttribute('aria-labelledby')).toBe('title')
    expect(element.querySelector('table')!.dataset.view).toBe('unified')
    element.querySelector<HTMLElement>('.diff-viewer-next')!.click()
    document.querySelector('main')!.append(element)
    expect(element.querySelector('.diff-viewer-summary')!.textContent).toBe('Change 1 of 1')
    expect(element.querySelectorAll('section')).toHaveLength(1)
    expect(compared).toHaveBeenCalledOnce()
    document.body.removeEventListener('um-compare', compared)
  })

  it('compares once when both texts change together', async () => {
    const element = document.createElement('um-diff-viewer') as UmDiffViewer
    document.body.append(element)
    const compared = vi.fn()
    element.addEventListener('um-compare', event => compared((event as CustomEvent).detail))
    element.oldText = 'a\nb'
    element.setAttribute('new-text', 'a\nc')
    await Promise.resolve()
    expect(compared).toHaveBeenCalledExactlyOnceWith({ status: 'compared', changes: 1, removed: 1, added: 1 })
  })
})
