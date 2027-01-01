import { categoryLabel, t } from './i18n'

/** Minimal DOM helper — avoids innerHTML entirely. */
export function el(
  tag: string,
  props?: Record<string, any> | null,
  ...children: (string | Node | null | undefined | false)[]
): HTMLElement {
  let element = document.createElement(tag)
  if (props) {
    for (let [key, value] of Object.entries(props)) {
      if (value == null) continue
      if (key === 'className') element.className = value
      else if (key === 'style' && typeof value === 'object')
        Object.assign(element.style, value)
      else if (key.startsWith('on') && typeof value === 'function')
        element.addEventListener(key.slice(2).toLowerCase(), value)
      else element.setAttribute(key, String(value))
    }
  }
  for (let child of children) {
    if (child == null || child === false) continue
    element.append(typeof child === 'string' ? document.createTextNode(child) : child)
  }
  return element
}

export function clear(container: HTMLElement) {
  container.replaceChildren()
}

export function statusBadge(status: 'stable' | 'beta' | 'planned'): HTMLElement {
  return el('span', { className: `status-badge status-badge--${status}` }, t(`status.${status}`))
}

export function categoryTag(category: string): HTMLElement {
  return el('span', { className: 'category-tag' }, categoryLabel(category))
}
