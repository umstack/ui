import { basename, join } from 'node:path'
import { listProjectFiles, readTextFile } from './files'

const STYLE_SOURCES = /(?:\.(?:[cm]?[jt]sx?|css|scss|sass|less|html|vue|svelte|astro|mdx)|(?:^|\/)(?:angular|project|workspace)\.json)$/
export const CORE_CSS = /^(?:.*\/)?@umstack\/core\/(?:css(?:\/(?:index|theme)(?:\.css)?)?|dist\/(?:index|theme)\.css)$/
const QUOTED = /(['"])((?:(?!\1)[^\\\n])+)\1|url\(\s*([^'")\s]+)\s*\)/g
const WEB_ROOT = /(?:import|from)\s*\(?\s*['"]@umstack\/web['"]/

export interface StyleImports {
  /** Files that load `@umstack/core/css`. */
  core: string[]
  /** Files that load `@umstack/web`, which brings the styles along. */
  web: string[]
  /** Files that load a stylesheet with the name of the theme file. */
  theme: string[]
}

/** Finds the files that load the shared styles. Commented-out imports do not count. */
export function findStyleImports(root: string, themeFile?: string): StyleImports {
  const found: StyleImports = { core: [], web: [], theme: [] }
  const theme = themeFile === undefined ? undefined : basename(themeFile)
  for (const path of listProjectFiles(root)) {
    if (!STYLE_SOURCES.test(path)) continue
    const file = readTextFile(join(root, path))
    if (file.kind !== 'text' || !file.text.includes('@umstack/') && !(theme && file.text.includes(theme))) continue
    const code = withoutComments(file.text)
    const quoted = [...code.matchAll(QUOTED)].map(match => match[2] ?? match[3] ?? '')
    if (quoted.some(text => CORE_CSS.test(text))) found.core.push(path)
    if (WEB_ROOT.test(code)) found.web.push(path)
    if (theme && quoted.some(text => basename(text) === theme)) found.theme.push(path)
  }
  return found
}

function withoutComments(text: string): string {
  return text.replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
}
