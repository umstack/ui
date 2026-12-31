/** Give an element its options: a property where the element has one, otherwise the attribute in kebab-case. */
export function setOptions(element: Element, options: Record<string, unknown>) {
  for (const [name, value] of Object.entries(options)) {
    if (name in element) {
      Object.assign(element, { [name]: value })
      continue
    }
    const attribute = name.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)
    if (value === undefined || value === null || value === false) element.removeAttribute(attribute)
    else element.setAttribute(attribute, value === true ? '' : String(value))
  }
}
