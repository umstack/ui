import { useLayoutEffect, useRef, type Ref } from 'react'
import { CookieConsentController } from '@umstack/core'
import type { CookieConsentOptions } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/cookie-consent'

export { readCookieConsent } from '@umstack/core'
export type { CookieCategory, CookieConsentChoice, CookieConsentOptions } from '@umstack/core'

export interface CookieConsentProps extends CookieConsentOptions {
  className?: string
  ref?: Ref<HTMLDivElement>
}

export function CookieConsent(props: CookieConsentProps) {
  const { className, ref } = props
  const root = useRef<HTMLDivElement>(null)
  const latest = useRef(props)
  const controller = useRef<CookieConsentController | undefined>(undefined)
  const mergedRef = useMergedRef(root, ref)

  useLayoutEffect(() => {
    latest.current = props
    controller.current?.sync()
  })
  useLayoutEffect(() => {
    const current = controller.current ??= new CookieConsentController(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  return <div ref={mergedRef} className={className} style={{ display: 'contents' }} />
}
