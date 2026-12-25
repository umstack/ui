import { unsafeHTML } from '@remix-run/component'
import type { UnsafeHTML } from '@remix-run/component'
import type { ServerView } from '@umstack/core'

/**
 * Props that put the first content into server markup. A browser gets none: Remix writes `innerHTML` again while it
 * hydrates, which would drop the elements, the focus, and any text typed before the script arrived. Without the prop it
 * keeps the server elements, and the controller takes them over.
 */
export function serverViewProps(controller: { server: () => ServerView }): Record<string, string> & { innerHTML?: UnsafeHTML } {
  if (typeof document !== 'undefined') return {}
  const { attributes, html } = controller.server()
  return { ...attributes, innerHTML: unsafeHTML(html) } as Record<string, string> & { innerHTML?: UnsafeHTML }
}
