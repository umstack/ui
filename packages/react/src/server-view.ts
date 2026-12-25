import { useState, useSyncExternalStore } from 'react'
import type { ServerView } from '@umstack/core'

const unchanging = () => () => {}

/**
 * Content for an element that a core controller fills. It exists on the server and while React hydrates. After that the
 * controller owns the content, so the value never changes and React never writes it again.
 */
export function useServerView(create: () => { server(): ServerView }) {
  const fromServer = useSyncExternalStore(unchanging, () => false, () => true)
  const [props] = useState(() => {
    if (!fromServer) return undefined
    const { attributes, html } = create().server()
    return { ...attributes, dangerouslySetInnerHTML: { __html: html } }
  })
  return props
}
