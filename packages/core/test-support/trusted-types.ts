/**
 * Pretends that the page has `require-trusted-types-for 'script'`, which jsdom does not know. Import this file before
 * any framework, because some of them create their policy when they load.
 *
 * As in a browser, a plain string cannot become HTML. A string from the policy of a framework can, and `policyHtml`
 * remembers it: a template of the framework is fine there, but the data of the application must never be in it.
 */
class TrustedHtml {
  constructor(readonly html: string) {}
  toString() { return this.html }
}

export const policyHtml: string[] = []

Object.assign(globalThis, {
  trustedTypes: {
    createPolicy: (_name: string, rules: { createHTML?: (html: string) => string }) => ({
      ...rules,
      createHTML(html: string) {
        const result = rules.createHTML?.(html) ?? html
        policyHtml.push(result)
        return new TrustedHtml(result)
      },
    }),
  },
})

const refuse = (sink: string) => { throw new TypeError(`Failed to set '${sink}': This document requires 'TrustedHTML' assignment.`) }

const { get, set } = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML')!
Object.defineProperty(Element.prototype, 'innerHTML', {
  configurable: true,
  get,
  set(this: Element, value: unknown) {
    if (value instanceof TrustedHtml) set!.call(this, value.html)
    // Solid parses its compiled templates without a policy of its own, so its pages need a default policy.
    else if (this instanceof HTMLTemplateElement) {
      policyHtml.push(String(value))
      set!.call(this, value)
    } else refuse('innerHTML')
  },
})
Object.defineProperty(Element.prototype, 'outerHTML', { ...Object.getOwnPropertyDescriptor(Element.prototype, 'outerHTML'), set: () => refuse('outerHTML') })
Element.prototype.insertAdjacentHTML = () => refuse('insertAdjacentHTML')
Range.prototype.createContextualFragment = () => refuse('createContextualFragment')
DOMParser.prototype.parseFromString = () => refuse('parseFromString')

/** What a browser does with the HTML of a page. No policy applies there. */
export function parsePage(container: Element, html: string): void {
  set!.call(container, html)
}
