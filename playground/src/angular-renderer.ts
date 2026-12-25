import { type EnvironmentInjector, type Renderer2, RendererFactory2 } from '@angular/core'

/**
 * Angular components and Web elements share tag names, and the catalog registers the Web elements.
 * A `<um-calendar>` in an Angular template would become one and draw a second calendar in the same tag,
 * so these demos render such tags as a `div`.
 */
export function keepWebElementsOut(injector: EnvironmentInjector): void {
  const factory = injector.get(RendererFactory2)
  const createRenderer = factory.createRenderer.bind(factory)
  // Angular reuses renderers, so each one is changed once.
  const changed = new WeakSet<Renderer2>()
  factory.createRenderer = (host, type) => {
    const renderer = createRenderer(host, type)
    if (!changed.has(renderer)) {
      changed.add(renderer)
      const createElement = renderer.createElement.bind(renderer)
      renderer.createElement = (name, namespace) =>
        createElement(!namespace && customElements.get(name) ? 'div' : name, namespace)
    }
    return renderer
  }
}
