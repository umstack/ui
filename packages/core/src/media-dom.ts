/** Small DOM helpers of the media viewers. Private to core: not exported from the package. */

const svgNamespace = 'http://www.w3.org/2000/svg'

/** The element an adapter rendered on the server, or a new one appended to `parent`. */
export function adopt<K extends keyof HTMLElementTagNameMap>(parent: Element, tag: K, className: string): HTMLElementTagNameMap[K] {
  return parent.querySelector<HTMLElementTagNameMap[K]>(`${tag}.${className}`) ?? parent.appendChild(create(tag, className))
}

export function create<K extends keyof HTMLElementTagNameMap>(tag: K, className: string): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag)
  element.className = className
  return element
}

/** Writes only a changed value: writing the same `src` again would restart loading. */
export function setAttribute(element: Element, name: string, value: string | number | undefined): void {
  if (value === undefined) element.removeAttribute(name)
  else if (element.getAttribute(name) !== String(value)) element.setAttribute(name, String(value))
}

export function setText(element: Element, text: string): void {
  if (element.textContent !== text) element.textContent = text
}

/** Gives a control its accessible name and the matching tooltip. */
export function setName(element: HTMLElement, name: string): void {
  setAttribute(element, 'aria-label', name)
  setAttribute(element, 'title', name)
}

export function createSvg(name: string, attributes: Record<string, string>): SVGElement {
  const element = document.createElementNS(svgNamespace, name)
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value)
  return element
}

/** A decorative stroke icon. Change it with `setIcon`, which keeps the nodes, so that a press on them is not lost. */
export function createIcon(path: string, className?: string): SVGElement {
  const icon = createSvg('svg', {
    'aria-hidden': 'true', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
    'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
  })
  if (className) icon.setAttribute('class', className)
  icon.append(createSvg('path', { d: path }))
  return icon
}

export function setIcon(button: Element, path: string): void {
  setAttribute(button.querySelector('path')!, 'd', path)
}

export function createButton(className: string, icon?: string, iconClass?: string): HTMLButtonElement {
  const button = create('button', className)
  button.type = 'button'
  if (icon) button.append(createIcon(icon, iconClass))
  return button
}

/** Reuses the children by position, so that focus and loaded images survive an update. */
export function syncChildren<Item, Node extends Element>(
  parent: Element,
  items: readonly Item[],
  build: () => Node,
  update: (node: Node, item: Item, index: number) => void,
): void {
  items.forEach((item, index) => update((parent.children[index] ?? parent.appendChild(build())) as Node, item, index))
  while (parent.children.length > items.length) parent.lastElementChild!.remove()
}
