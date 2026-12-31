import { t } from './i18n'

/**
 * Pages next to the catalog. Titles and summaries are in `ui-locales/` as `docs.<route>.title` and
 * `docs.<route>.summary`, so links and page titles do not load the pages.
 * `keywords` are extra search words, always in English and Ukrainian.
 */
export const BUILTIN_DOCS_PAGES = [
  {
    route: 'getting-started',
    keywords: ['getting started', 'install', 'setup', 'css', 'mcp', 'cli', 'skills', 'pnpm', 'встановлення', 'налаштування', 'стилі'],
  },
  {
    route: 'theme-builder',
    keywords: ['theme builder', 'tokens', 'contrast', 'wcag', 'colors', 'radius', 'font', 'тема', 'кольори', 'контраст'],
  },
  {
    route: 'localization',
    keywords: ['localization', 'language', 'translation', 'i18n', 'l10n', 'locale', 'rtl', 'right to left', 'plural', 'provider', 'мова', 'переклад', 'локалізація', 'множина'],
  },
  {
    route: 'developer-tools',
    keywords: ['developer tools', 'doctor', 'init', 'lint', 'oxlint', 'codemod', 'snippets', 'figma', 'інструменти', 'перевірка', 'помилки'],
  },
  {
    route: 'agent-tools',
    keywords: ['agent', 'mcp', 'find_component', 'check_code', 'skills', 'eval', 'агент', 'перевірка', 'навички'],
  },
  {
    route: 'props-manifest',
    keywords: ['props', 'manifest', 'json', 'types', 'schema', 'властивості', 'типи'],
  },
  {
    route: 'which-component',
    keywords: ['which component', 'chooser', 'wizard', 'decision', 'pick', 'choose', 'help', 'вибір', 'підбір', 'порада'],
  },
  {
    route: 'changelog',
    keywords: ['changelog', 'changes', 'releases', 'breaking', 'history', 'зміни', 'релізи', 'історія'],
  },
  {
    route: 'migration',
    keywords: ['migration', 'heroui', 'nextui', 'react-aria', 'rac', 'onPress', 'isDisabled', 'перехід', 'міграція'],
  },
  {
    route: 'real-apps',
    keywords: ['screens', 'pictures', 'apps', 'examples', 'showcase', 'екрани', 'приклади', 'застосунки'],
  },
  {
    route: 'frameworks-compare',
    keywords: ['frameworks', 'compare', 'seven', 'web', 'remix', 'react', 'vue', 'svelte', 'solid', 'angular', 'фреймворки', 'порівняння'],
  },
  {
    route: 'guides',
    keywords: ['guides', 'docs', 'documentation', 'contracts', 'accessibility', 'hooks', 'посібники', 'документація'],
  },
] as const satisfies readonly { readonly route: string; readonly keywords: readonly string[] }[]

export type DocsPageRoute = (typeof BUILTIN_DOCS_PAGES)[number]['route']

/** Title of a page in the current language: the same in links, headings and the browser tab. */
export function docsPageTitle(route: DocsPageRoute): string {
  return t(`docs.${route}.title`)
}

export function docsPageSummary(route: DocsPageRoute): string {
  return t(`docs.${route}.summary`)
}
