import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { posix, resolve } from 'node:path'

// Decides which repository text visitors of the docs site can read. Vite calls this at build time, so text that is
// left out never reaches the published files. The rest of `docs/` is for contributors: add a guide here on purpose.
const PUBLIC_CORE_GUIDES = new Set(['docs/framework-support.md', 'docs/hooks.md'])

/** Sections that report how the repository was checked, not how to use a component. */
const CONTRIBUTOR_HEADING = /\bverification\b|\bcontributor\b|^\d{4}-\d{2}-\d{2}\b/i

const PRIVATE_TEXT: readonly (readonly [label: string, pattern: RegExp])[] = [
  ['a local path', /(?:\/Users\/|\/home\/|(?<![\w/])~\/|[A-Z]:\\Users\\)[^\s)`'"]*/],
  ['an e-mail address', /[\w.+-]+@(?!(?:[\w-]+\.)*example\.(?:com|org|net)\b)[\w-]+\.[a-z]{2,}\b/i],
  ['a decision record', /\bdecisions\/[\w./-]*/],
  ['an agent folder', /(?:^|[\s(`/])\.(?:claude|t3|codex)\b[\w./-]*/],
  ['another project', /\bumsystem[-.](?:ui|style|api|k8s|iit)\b|\bdocuments(?:-ui|\.api)\b|\bai-chat\b|\bplagiarism\b/i],
  ['words of the owner', /\bowner(?:'s|’s)?\s+(?:said|asked|decided|chose|wants|request\w*|decision)\b/i],
  ['a commit', /(?:\b(?:commit|revision|base)\s+|`)(?=[0-9a-f]*\d)(?=[0-9a-f]*[a-f])[0-9a-f]{7,40}`?/],
  ['a source path', /\bpackages\/[\w{},*-]+\/(?:src|tests?|test-support)\b[\w./{},*-]*/],
]

/** Returns what must not be published, or an empty list. */
export function findPrivateText(text: string): string[] {
  return PRIVATE_TEXT.flatMap(([label, pattern]) => {
    const found = pattern.exec(text)
    return found ? [`${label}: ${found[0].trim()}`] : []
  })
}

export function isPublicGuide(path: string): boolean {
  if (PUBLIC_CORE_GUIDES.has(path)) return true
  return /^docs\/components\/(?!agents\.md$|claude\.md$)[^/]+\.md$/i.test(path)
}

function isPublicLink(href: string, from: string): boolean {
  if (/^https?:\/\//i.test(href) || href.startsWith('#')) return true
  const target = posix.normalize(posix.join(posix.dirname(from), href.split('#')[0]!))
  return isPublicGuide(target) || /^docs\/components\/[\w-]+\/AGENTS\.md$/.test(target)
}

/** Removes comments, contributor sections and links that visitors cannot open. Code blocks stay as written. */
export function toPublicMarkdown(path: string, markdown: string): string {
  const kept: string[] = []
  let fence = false
  let comment = false
  let skippedLevel = 0
  for (const line of markdown.split(/\r?\n/)) {
    if (!fence && (comment || line.startsWith('<!--'))) {
      comment = !line.includes('-->')
      continue
    }
    if (line.trimStart().startsWith('```')) fence = !fence
    else if (!fence) {
      const heading = /^(#{1,6})\s+(.*)$/.exec(line)
      if (heading) {
        const level = heading[1]!.length
        if (skippedLevel && level <= skippedLevel) skippedLevel = 0
        if (!skippedLevel && level > 1 && CONTRIBUTOR_HEADING.test(heading[2]!)) skippedLevel = level
      }
    }
    if (skippedLevel) continue
    kept.push(fence ? line : line.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (link, label: string, href: string) =>
      isPublicLink(href, path) ? link : label))
  }
  return `${kept.join('\n').trim()}\n`
}

function publish(source: string, text: string): string {
  const found = findPrivateText(text)
  if (found.length > 0) throw new Error(`${source} cannot be published on the docs site. It contains ${found.join('; ')}.`)
  return text
}

const listMarkdown = (root: string, folder: string) => {
  const full = resolve(root, folder)
  if (!existsSync(full)) return []
  return readdirSync(full).filter(name => name.endsWith('.md')).sort().map(name => `${folder}/${name}`)
}

/** The guides of the docs site: path from the repository root and the text visitors read. */
export function readPublicGuides(root: string): { path: string; markdown: string }[] {
  return [...listMarkdown(root, 'docs'), ...listMarkdown(root, 'docs/components')]
    .filter(isPublicGuide)
    .map(path => ({ path, markdown: publish(path, toPublicMarkdown(path, readFileSync(resolve(root, path), 'utf8'))) }))
}

/** Release notes: pending ones without their file names, and released ones without the prose between them. */
export function readPublicChanges(root: string): { changesets: string[]; changelog: string } {
  const changesets = listMarkdown(root, '.changeset')
    .filter(path => !/\/(?:readme|agents|claude)\.md$/i.test(path))
    .map(path => publish(path, readFileSync(resolve(root, path), 'utf8')))
  // The text above the first list of a release describes how the repository keeps the file.
  const changelog = readFileSync(resolve(root, 'CHANGELOG.md'), 'utf8')
    .split(/^(?=## )/m)
    .slice(1)
    .map(section => section.replace(/^(## .*\n)[\s\S]*?(?=^(?:### |[-*] )|$(?![\s\S]))/m, '$1\n'))
    .join('')
  return { changesets, changelog: publish('CHANGELOG.md', changelog) }
}

/** Source of the virtual modules, shared by Vite and the Node tests. */
export const publicDocsModules: Readonly<Record<string, (root: string) => string>> = {
  'virtual:umstack-guides': root => `export default ${JSON.stringify(readPublicGuides(root))}`,
  'virtual:umstack-changes': root => {
    const { changesets, changelog } = readPublicChanges(root)
    return `export const changesets = ${JSON.stringify(changesets)}\nexport const changelog = ${JSON.stringify(changelog)}`
  },
}

export const publicDocsSources = (root: string): string[] =>
  [...listMarkdown(root, 'docs'), ...listMarkdown(root, 'docs/components'), ...listMarkdown(root, '.changeset'), 'CHANGELOG.md']
    .map(path => resolve(root, path))
