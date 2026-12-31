import { getLocale } from './i18n'

export interface BuiltInDocsPage {
  readonly route: string
  readonly titleEn: string
  readonly titleUk: string
  readonly summaryEn: string
  readonly summaryUk: string
  readonly keywords: readonly string[]
}

/** Pages next to the catalog. Titles live here, so links and page titles do not load the pages. */
export const BUILTIN_DOCS_PAGES = [
  {
    route: 'getting-started',
    titleEn: 'Getting started',
    titleUk: 'Початок роботи',
    summaryEn: 'Install an adapter, load shared CSS and theme tokens, connect MCP, and run the CLI.',
    summaryUk: 'Встановіть адаптер, підключіть спільний CSS і токени теми, налаштуйте MCP та CLI.',
    keywords: ['install', 'setup', 'css', 'mcp', 'cli', 'skills', 'pnpm', 'встановлення', 'налаштування', 'стилі'],
  },
  {
    route: 'theme-builder',
    titleEn: 'Theme builder',
    titleUk: 'Конструктор теми',
    summaryEn: 'Tune --um-* colours, contrast, corner radius, and font family for light and dark themes.',
    summaryUk: 'Налаштуйте кольори --um-*, контрастність, заокруглення та шрифт для світлої й темної тем.',
    keywords: ['theme', 'tokens', 'contrast', 'wcag', 'colors', 'radius', 'font', 'тема', 'кольори', 'контраст'],
  },
  {
    route: 'developer-tools',
    titleEn: 'Developer tools',
    titleUk: 'Інструменти розробника',
    summaryEn: 'Check a project, set up the styles, find mistakes and move from another library.',
    summaryUk: 'Перевірте проєкт, підключіть стилі, знайдіть помилки й перейдіть з іншої бібліотеки.',
    keywords: ['doctor', 'init', 'lint', 'oxlint', 'codemod', 'snippets', 'figma', 'інструменти', 'перевірка', 'помилки'],
  },
  {
    route: 'agent-tools',
    titleEn: 'Agent tools',
    titleUk: 'Інструменти для агентів',
    summaryEn: 'Find a component by need, check code against the component rules, and see the skills and evaluation screens.',
    summaryUk: 'Знайдіть компонент за потребою, перевірте код за правилами компонентів, перегляньте навички й екрани для оцінювання.',
    keywords: ['agent', 'mcp', 'find_component', 'check_code', 'skills', 'eval', 'агент', 'перевірка', 'навички'],
  },
  {
    route: 'props-manifest',
    titleEn: 'Props manifest',
    titleUk: 'Список властивостей',
    summaryEn: 'Every prop, value, event and slot of all seven frameworks, read from the types, as a page and as JSON.',
    summaryUk: 'Усі властивості, значення, події та слоти семи фреймворків, прочитані з типів: на сторінці та у JSON.',
    keywords: ['props', 'manifest', 'json', 'types', 'schema', 'властивості', 'типи'],
  },
  {
    route: 'which-component',
    titleEn: 'Which component do I need?',
    titleUk: 'Який компонент мені потрібен?',
    summaryEn: 'Answer a few plain questions to find the right component for your task.',
    summaryUk: 'Дайте відповідь на кілька простих запитань, і ми підкажемо потрібний компонент.',
    keywords: ['chooser', 'wizard', 'decision', 'pick', 'choose', 'help', 'вибір', 'підбір', 'порада'],
  },
  {
    route: 'changelog',
    titleEn: 'Changes by component',
    titleUk: 'Зміни в компонентах',
    summaryEn: 'See what changed in each component, in released versions and in the next one.',
    summaryUk: 'Дізнайтеся, що змінилося в кожному компоненті: у випущених версіях і в наступній.',
    keywords: ['changelog', 'changes', 'releases', 'breaking', 'history', 'зміни', 'релізи', 'історія'],
  },
  {
    route: 'migration',
    titleEn: 'Move from HeroUI or React Aria',
    titleUk: 'Перехід із HeroUI або React Aria',
    summaryEn: 'Which umstack component and prop replaces each one from HeroUI and React Aria Components, with code before and after.',
    summaryUk: 'Які компоненти й властивості umstack замінюють HeroUI та React Aria Components, з кодом до і після.',
    keywords: ['migration', 'heroui', 'nextui', 'react-aria', 'rac', 'onPress', 'isDisabled', 'перехід', 'міграція'],
  },
  {
    route: 'real-apps',
    titleEn: 'Example app screens',
    titleUk: 'Приклади екранів',
    summaryEn: 'Invented screens that show where components fit in an application. They are not pictures of real apps.',
    summaryUk: 'Вигадані екрани показують, де в застосунку доречний кожен компонент. Це не знімки справжніх застосунків.',
    keywords: ['screens', 'pictures', 'apps', 'examples', 'showcase', 'екрани', 'приклади', 'застосунки'],
  },
  {
    route: 'frameworks-compare',
    titleEn: 'One screen in seven frameworks',
    titleUk: 'Один екран у семи фреймворках',
    summaryEn: 'Use and compare the same form built with Web Components, Remix 3, React, Vue, Svelte, Solid, and Angular.',
    summaryUk: 'Спробуйте й порівняйте ту саму форму на Web Components, Remix 3, React, Vue, Svelte, Solid та Angular.',
    keywords: ['frameworks', 'compare', 'seven', 'web', 'remix', 'react', 'vue', 'svelte', 'solid', 'angular', 'фреймворки', 'порівняння'],
  },
  {
    route: 'guides',
    titleEn: 'Guides',
    titleUk: 'Посібники',
    summaryEn: 'Read and search the guides about accessibility, native HTML, hooks and single components.',
    summaryUk: 'Читайте посібники про доступність, нативний HTML, хуки та окремі компоненти й шукайте в них.',
    keywords: ['guides', 'docs', 'documentation', 'contracts', 'accessibility', 'hooks', 'посібники', 'документація'],
  },
] as const satisfies readonly BuiltInDocsPage[]

export type DocsPageRoute = (typeof BUILTIN_DOCS_PAGES)[number]['route']

/** Title of a page in the current language: the same in links, headings and the browser tab. */
export function docsPageTitle(route: DocsPageRoute): string {
  const page = BUILTIN_DOCS_PAGES.find(item => item.route === route)!
  return getLocale() === 'uk' ? page.titleUk : page.titleEn
}
