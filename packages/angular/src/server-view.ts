import { isPlatformServer } from '@angular/common'
import { inject, PLATFORM_ID } from '@angular/core'
import type { ServerView } from '@umstack/core'

/**
 * Fills an element that a core controller owns in the browser. Render effects do not run on a server, so a component
 * calls the returned function in `ngAfterViewInit`. In the browser it does nothing.
 */
export function injectServerView(): (root: HTMLElement, create: () => { server(): ServerView }) => void {
  const onServer = isPlatformServer(inject(PLATFORM_ID))
  return (root, create) => {
    if (!onServer) return
    const { attributes, html } = create().server()
    for (const [name, value] of Object.entries(attributes)) root.setAttribute(name, value)
    // csp: runs on a server only, and viewToHtml() escaped every value.
    root.innerHTML = html
  }
}
