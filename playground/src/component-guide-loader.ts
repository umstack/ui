import {
  getHooksGuide,
  getTestingHelpersGuide,
  parseComponentGuide,
  resolveDocSlug,
  type ParsedFrameworkGuide,
} from './component-docs'
import type { FrameworkId } from './framework-preference'
import { getContentLocale } from './i18n'
import { screenFromSlug } from './ready-screens-names'

const rawGuideLoaders = import.meta.glob<string>('../../docs/components/*/AGENTS.md', {
  query: '?raw',
  import: 'default',
})

const cache = new Map<string, Partial<Record<FrameworkId, ParsedFrameworkGuide>>>()

export function getCachedComponentGuide(
  slug: string,
): Partial<Record<FrameworkId, ParsedFrameworkGuide>> | null {
  if (slug === 'hooks') return getHooksGuide()
  if (slug === 'testing-helpers') return getTestingHelpersGuide()
  const docSlug = resolveDocSlug(slug)
  if (!docSlug) return null
  return cache.get(docSlug) ?? null
}

/** Whether `loadComponentGuide` has an example to load for this page. */
export function hasComponentGuide(slug: string): boolean {
  return resolveDocSlug(slug) !== null || screenFromSlug(slug) !== undefined
}

export async function loadComponentGuide(
  slug: string,
): Promise<Partial<Record<FrameworkId, ParsedFrameworkGuide>> | null> {
  if (slug === 'hooks') return getHooksGuide()
  if (screenFromSlug(slug)) return (await import('./ready-screens-source')).loadScreenGuide(slug, getContentLocale())
  if (slug === 'testing-helpers') return getTestingHelpersGuide()
  const docSlug = resolveDocSlug(slug)
  if (!docSlug) return null

  const cached = cache.get(docSlug)
  if (cached) return cached

  const key = `../../docs/components/${docSlug}/AGENTS.md`
  const loader = rawGuideLoaders[key]
  if (!loader) return null

  const markdown = await loader()
  const parsed = parseComponentGuide(markdown)
  cache.set(docSlug, parsed)
  return parsed
}
