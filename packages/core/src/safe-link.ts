const relativeBase = 'https://relative.invalid'

/**
 * Checks an address from untrusted data. Only http, https, and relative addresses pass, plus protocols the caller names.
 * `external` marks an address that leaves the site.
 */
export function safeLink(url: string | undefined, otherProtocols: readonly string[] = []): { href: string; external: boolean } | undefined {
  const href = url?.trim()
  if (!href || !URL.canParse(href, relativeBase)) return undefined
  const { protocol, origin } = new URL(href, relativeBase)
  if (protocol !== 'https:' && protocol !== 'http:' && !otherProtocols.includes(protocol)) return undefined
  return { href, external: origin !== relativeBase }
}
