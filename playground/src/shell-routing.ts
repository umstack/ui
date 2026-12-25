export type ShellRoute =
  | { kind: 'home' }
  | { kind: 'getting-started' }
  | { kind: 'theme-builder'; theme?: string }
  | { kind: 'agent-tools' }
  | { kind: 'props-manifest' }
  | { kind: 'developer-tools'; section?: string }
  | { kind: 'component'; slug: string; section?: string }
  | { kind: 'not-found'; slug: string }

export interface RouteTitleLabels {
  appTitle: string
  gettingStarted: string
  themeBuilder: string
  agentTools: string
  propsManifest: string
  developerTools?: string
  notFound: string
  componentName?: string
}

function decodeSlug(raw: string): string {
  try {
    return decodeURIComponent(raw)
  } catch {
    return raw
  }
}

export function parseRoute(hash: string, hasComponent: (slug: string) => boolean): ShellRoute {
  const withoutHash = hash.startsWith('#') ? hash.slice(1) : hash
  // The theme stays encoded: its reader decodes and checks each value.
  const themeBuilder = /^\/*theme-builder(?:\/(.*))?$/i.exec(withoutHash)
  if (themeBuilder) {
    return themeBuilder[1] ? { kind: 'theme-builder', theme: themeBuilder[1] } : { kind: 'theme-builder' }
  }

  const trimmed = decodeSlug(withoutHash).trim().replace(/^\/+|\/+$/g, '')

  if (!trimmed) return { kind: 'home' }
  const lower = trimmed.toLowerCase()
  if (lower === 'getting-started') {
    return { kind: 'getting-started' }
  }
  if (lower === 'agent-tools') {
    return { kind: 'agent-tools' }
  }
  if (lower === 'props-manifest') {
    return { kind: 'props-manifest' }
  }
  const devToolsMatch = /^developer-tools(?:\/([^/]+))?$/i.exec(trimmed)
  if (devToolsMatch) {
    return devToolsMatch[1]
      ? { kind: 'developer-tools', section: devToolsMatch[1].toLowerCase() }
      : { kind: 'developer-tools' }
  }

  // `#button/section-props` opens a section of the button page.
  const [name = '', ...rest] = trimmed.split('/')
  const slug = [name, name.toLowerCase()].find(hasComponent)
  if (slug) {
    const section = rest.join('/')
    return section ? { kind: 'component', slug, section } : { kind: 'component', slug }
  }

  return { kind: 'not-found', slug: trimmed }
}

export function formatDocumentTitle(route: ShellRoute, labels: RouteTitleLabels): string {
  switch (route.kind) {
    case 'home':
      return labels.appTitle
    case 'getting-started':
      return `${labels.gettingStarted} — ${labels.appTitle}`
    case 'theme-builder':
      return `${labels.themeBuilder} — ${labels.appTitle}`
    case 'agent-tools':
      return `${labels.agentTools} — ${labels.appTitle}`
    case 'props-manifest':
      return `${labels.propsManifest} — ${labels.appTitle}`
    case 'developer-tools':
      return `${labels.developerTools ?? 'Developer tools'} — ${labels.appTitle}`
    case 'component':
      return `${labels.componentName ?? route.slug} — ${labels.appTitle}`
    case 'not-found':
      return `${labels.notFound} — ${labels.appTitle}`
  }
}
