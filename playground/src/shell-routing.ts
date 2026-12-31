export type ShellRoute =
  | { kind: 'home' }
  | { kind: 'getting-started' }
  | { kind: 'theme-builder'; theme?: string }
  | { kind: 'agent-tools' }
  | { kind: 'props-manifest' }
  | { kind: 'localization' }
  | { kind: 'developer-tools'; section?: string }
  | { kind: 'which-component' }
  | { kind: 'real-apps' }
  | { kind: 'changelog'; slug?: string }
  | { kind: 'migration'; source?: 'heroui' | 'react-aria' }
  | { kind: 'guides' }
  | { kind: 'guide'; id: string; section?: string }
  | { kind: 'frameworks-compare' }
  | { kind: 'component'; slug: string; section?: string }
  | { kind: 'not-found'; slug: string }

export interface RouteTitleLabels {
  appTitle: string
  gettingStarted: string
  themeBuilder: string
  agentTools: string
  propsManifest: string
  localization?: string
  developerTools?: string
  notFound: string
  componentName?: string
  whichComponent?: string
  realApps?: string
  changelog?: string
  migration?: string
  guides?: string
  guideTitle?: string
  frameworksCompare?: string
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
  if (trimmed === 'localization' || trimmed.toLowerCase() === 'localization') {
    return { kind: 'localization' }
  }
  const devToolsMatch = /^developer-tools(?:\/([^/]+))?$/i.exec(trimmed)
  if (devToolsMatch) {
    return devToolsMatch[1]
      ? { kind: 'developer-tools', section: devToolsMatch[1].toLowerCase() }
      : { kind: 'developer-tools' }
  }
  if (lower === 'which-component') {
    return { kind: 'which-component' }
  }
  if (lower === 'real-apps') {
    return { kind: 'real-apps' }
  }
  if (lower === 'frameworks-compare') {
    return { kind: 'frameworks-compare' }
  }
  if (lower === 'guides') {
    return { kind: 'guides' }
  }

  const [name = '', ...rest] = trimmed.split('/')
  const nameLower = name.toLowerCase()

  if (nameLower === 'changelog') {
    const slug = rest.join('/').trim()
    return slug ? { kind: 'changelog', slug } : { kind: 'changelog' }
  }

  if (nameLower === 'migration') {
    const sourceRaw = rest[0]?.toLowerCase()
    const source = sourceRaw === 'heroui' || sourceRaw === 'react-aria' ? sourceRaw : undefined
    return source ? { kind: 'migration', source } : { kind: 'migration' }
  }

  if (nameLower === 'guide') {
    const id = rest[0]?.trim()
    if (!id) return { kind: 'guides' }
    const section = rest.slice(1).join('/').trim()
    return section ? { kind: 'guide', id, section } : { kind: 'guide', id }
  }

  // `#button/section-props` opens a section of the button page.
  const slug = [name, nameLower].find(hasComponent)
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
    case 'localization':
      return `${labels.localization ?? 'Localization'} — ${labels.appTitle}`
    case 'developer-tools':
      return `${labels.developerTools ?? 'Developer tools'} — ${labels.appTitle}`
    case 'which-component':
      return `${labels.whichComponent ?? 'Which component do I need?'} — ${labels.appTitle}`
    case 'real-apps':
      return `${labels.realApps ?? 'In real apps'} — ${labels.appTitle}`
    case 'changelog':
      return `${labels.changelog ?? 'Changes by component'} — ${labels.appTitle}`
    case 'migration':
      return `${labels.migration ?? 'Migration guide'} — ${labels.appTitle}`
    case 'guides':
      return `${labels.guides ?? 'Guides'} — ${labels.appTitle}`
    case 'guide':
      return `${labels.guideTitle ?? route.id} — ${labels.appTitle}`
    case 'frameworks-compare':
      return `${labels.frameworksCompare ?? 'Seven frameworks'} — ${labels.appTitle}`
    case 'component':
      return `${labels.componentName ?? route.slug} — ${labels.appTitle}`
    case 'not-found':
      return `${labels.notFound} — ${labels.appTitle}`
  }
}
