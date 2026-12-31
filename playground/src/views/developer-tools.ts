import { clear, el } from '../ui'
import { developerToolGuides, type DeveloperToolGuide } from './developer-tools-data'
import './developer-tools.css'

const copy = {
  en: {
    title: 'Developer tools',
    intro: 'Check a project, set up the styles, find mistakes and move from another library.',
    back: 'Back to components',
    allTools: 'All tools',
    commands: 'Commands',
    copy: 'Copy',
    copied: 'Copied',
    notCopied: 'Not copied',
    copyFailed: 'Could not copy. Select the text and copy it yourself.',
    copyCommands: (tool: string) => `Copy the ${tool} commands`,
    gettingStarted: 'Open Getting started',
  },
  uk: {
    title: 'Інструменти розробника',
    intro: 'Перевірте проєкт, підключіть стилі, знайдіть помилки й перейдіть з іншої бібліотеки.',
    back: 'До компонентів',
    allTools: 'Усі інструменти',
    commands: 'Команди',
    copy: 'Копіювати',
    copied: 'Скопійовано',
    notCopied: 'Не скопійовано',
    copyFailed: 'Не вдалося скопіювати. Виділіть текст і скопіюйте його самостійно.',
    copyCommands: (tool: string) => `Копіювати команди: ${tool}`,
    gettingStarted: 'Відкрити Початок роботи',
  },
} as const

function currentLocale(): 'en' | 'uk' {
  return document.documentElement.lang.startsWith('uk') ? 'uk' : 'en'
}

export function developerToolsLabel(): string {
  return copy[currentLocale()].title
}

export function renderDeveloperTools(container: HTMLElement, activeSection?: string): void {
  clear(container)
  const locale = currentLocale()
  const labels = copy[locale]
  const normalizedSection = activeSection?.toLowerCase()
  const announcer = el('div', { className: 'dev-tools__status', role: 'status', 'aria-live': 'polite' })

  async function copyText(text: string, button: HTMLButtonElement) {
    try {
      await navigator.clipboard.writeText(text)
      button.textContent = labels.copied
      announcer.textContent = labels.copied
    } catch {
      button.textContent = labels.notCopied
      announcer.textContent = labels.copyFailed
    }
  }

  const nav = el(
    'nav',
    { className: 'dev-tools__nav', 'aria-label': labels.title },
    el(
      'a',
      {
        className: 'dev-tools__pill',
        href: '#developer-tools',
        ...(normalizedSection ? {} : { 'aria-current': 'location' }),
      },
      labels.allTools,
    ),
    ...developerToolGuides.map(guide => {
      const text = guide[locale]
      const isCurrent = normalizedSection === guide.id
      return el(
        'a',
        {
          className: 'dev-tools__pill',
          href: `#developer-tools/${guide.id}`,
          ...(isCurrent ? { 'aria-current': 'location' } : {}),
        },
        text.title,
      )
    }),
  )

  function renderGuideSection(guide: DeveloperToolGuide): HTMLElement {
    const text = guide[locale]
    const commandsText = guide.commands.join('\n')
    const copyBtn = el('button', {
      type: 'button',
      className: 'dev-tools__copy',
      'aria-label': labels.copyCommands(text.title),
      onClick: () => { void copyText(commandsText, copyBtn) },
    }, labels.copy) as HTMLButtonElement

    const children = [
      el('h2', null, text.title),
      el('p', null, text.summary),
      el('p', null, text.details),
      el('ul', { className: 'dev-tools__notes' }, ...text.notes.map(note => el('li', null, note))),
      el(
        'div',
        { className: 'dev-tools__block-header' },
        el('h3', { className: 'dev-tools__label' }, labels.commands),
        copyBtn,
      ),
      el('pre', { tabindex: '0' }, el('code', null, commandsText)),
      ...guide.outputs.flatMap(({ label, text }) => [
        el('h3', { className: 'dev-tools__label' }, label[locale]),
        el('pre', { tabindex: '0' }, el('code', null, text)),
      ]),
    ]

    return el(
      'section',
      {
        id: `tool-${guide.id}`,
        className: 'dev-tools__section',
        'data-active': String(normalizedSection === guide.id),
      },
      ...children,
    )
  }

  const article = el(
    'article',
    { className: 'dev-tools' },
    announcer,
    el(
      'header',
      null,
      el('a', { href: '#', className: 'getting-started-link' }, labels.back),
      el('h1', null, labels.title),
      el('p', { className: 'dev-tools__intro' }, labels.intro),
      nav,
    ),
    ...developerToolGuides.map(renderGuideSection),
    el(
      'footer',
      null,
      el('a', { href: '#getting-started', className: 'getting-started-link' }, labels.gettingStarted),
    ),
  )

  container.append(article)

  if (normalizedSection) {
    const target = article.querySelector<HTMLElement>(`#tool-${CSS.escape(normalizedSection)}`)
    if (target && typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({ block: 'start' })
    }
  }
}
