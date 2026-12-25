import { inject, ssrContextKey } from 'vue'
import type { ServerView } from '@umstack/core'

/**
 * Content for an element that a core controller fills. Only a server gets it. In the browser the controller takes over
 * the elements that Vue hydrated, so Vue must not know about them.
 */
export function useServerView(create: () => { server(): ServerView }): ServerView | undefined {
  return inject(ssrContextKey, undefined) ? create().server() : undefined
}
