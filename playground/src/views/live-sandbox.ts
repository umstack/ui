import { getLocale } from '../i18n'
import {
  buildSandboxSrcdoc,
  extractEditableHtml,
  parseSandboxMessage,
  SANDBOX_ATTR,
} from '../live-sandbox-model'
import { getResolvedTheme, subscribeTheme } from '../theme'
import { el } from '../ui'
import './live-sandbox.css'

const en = {
  heading: 'Edit and run safely',
  badge: 'Isolated frame · no page or storage access',
  editorLabel: 'Editable HTML example',
  run: 'Run',
  reset: 'Reset code',
  previewTitle: 'Isolated live preview for {name}',
  loading: 'Loading isolated preview runtime…',
  ready: 'Updated isolated preview.',
  resetDone: 'Reset code to the original example.',
  shortcutHint: 'Tip: edit attributes, text, or markup and press Run (or Ctrl/Cmd + Enter).',
  runtimeLoadError: 'Could not load the sandbox runtime.',
} as const

const uk: Record<keyof typeof en, string> = {
  heading: 'Змініть приклад і перегляньте результат',
  badge: 'Ізольований фрейм · без доступу до сторінки й сховища',
  editorLabel: 'Редагований HTML-приклад',
  run: 'Запустити',
  reset: 'Скинути код',
  previewTitle: 'Ізольований живий перегляд для {name}',
  loading: 'Завантаження середовища ізольованого перегляду…',
  ready: 'Ізольований перегляд оновлено.',
  resetDone: 'Код повернуто до початкового прикладу.',
  shortcutHint: 'Порада: змініть атрибути, текст або розмітку та натисніть «Запустити» (або Ctrl/Cmd + Enter).',
  runtimeLoadError: 'Не вдалося завантажити середовище перегляду.',
}

function msg(key: keyof typeof en, params: Record<string, string | number> = {}): string {
  const dict = getLocale() === 'uk' ? uk : en
  return dict[key].replace(/\{(\w+)\}/g, (token, name: string) =>
    params[name] === undefined ? token : String(params[name]),
  )
}

export interface LiveSandboxOptions {
  readonly componentName: string
  readonly initialWebCode?: string
  readonly getDir?: () => 'ltr' | 'rtl'
}

export interface LiveSandboxHandle {
  readonly element: HTMLElement
  readonly ready: Promise<void>
  readonly setSourceFromGuide: (webCode: string) => void
  readonly syncEnvironment: () => void
  readonly dispose: () => void
}

let runtimePromise: Promise<{ runtimeCss: string; runtimeJs: string }> | null = null

function loadSandboxRuntime(): Promise<{ runtimeCss: string; runtimeJs: string }> {
  if (!runtimePromise) {
    runtimePromise = import('virtual:umstack-sandbox-runtime')
      .then(mod => ({ runtimeCss: mod.runtimeCss, runtimeJs: mod.runtimeJs }))
      .catch((error) => {
        runtimePromise = null
        throw error
      })
  }
  return runtimePromise
}

let sandboxCounter = 0

export function createLiveSandbox(options: LiveSandboxOptions): LiveSandboxHandle {
  const sandboxId = `um-sb-${++sandboxCounter}`
  let defaultCode = extractEditableHtml(options.initialWebCode, options.componentName)
  let userEdited = false
  let disposed = false
  let loadedRuntime: { runtimeCss: string; runtimeJs: string } | null = null

  const textareaId = `${sandboxId}-editor`
  const textarea = el('textarea', {
    id: textareaId,
    className: 'live-sandbox__textarea',
    rows: '7',
    spellcheck: 'false',
    autocomplete: 'off',
    autocapitalize: 'off',
  }) as HTMLTextAreaElement
  textarea.value = defaultCode

  const statusEl = el('p', { className: 'live-sandbox__status', role: 'status', 'aria-live': 'polite' })
  const errorEl = el('p', { className: 'live-sandbox__error', role: 'alert', hidden: '' })

  const iframe = el('iframe', {
    className: 'live-sandbox__frame',
    title: msg('previewTitle', { name: options.componentName }),
    sandbox: SANDBOX_ATTR,
    referrerpolicy: 'no-referrer',
  }) as HTMLIFrameElement

  async function renderFrame(announce?: string) {
    if (disposed) return
    errorEl.hidden = true
    errorEl.textContent = ''

    if (!loadedRuntime) {
      statusEl.textContent = msg('loading')
      try {
        loadedRuntime = await loadSandboxRuntime()
      } catch {
        if (disposed) return
        statusEl.textContent = ''
        errorEl.textContent = msg('runtimeLoadError')
        errorEl.hidden = false
        return
      }
    }
    if (disposed) return

    const srcdoc = buildSandboxSrcdoc({
      userCode: textarea.value,
      runtimeCss: loadedRuntime.runtimeCss,
      runtimeJs: loadedRuntime.runtimeJs,
      theme: getResolvedTheme(),
      dir: options.getDir ? options.getDir() : 'ltr',
      lang: getLocale(),
      sandboxId,
    })
    iframe.srcdoc = srcdoc
    if (announce) statusEl.textContent = announce
    else statusEl.textContent = ''
  }

  function onMessage(event: MessageEvent) {
    if (disposed) return
    if (iframe.contentWindow && event.source !== iframe.contentWindow) return
    const parsed = parseSandboxMessage(event.data, sandboxId)
    if (!parsed) return
    if (parsed.height !== undefined) {
      iframe.style.height = `${parsed.height}px`
    }
    if (!parsed.ok && parsed.error) {
      errorEl.textContent = parsed.error
      errorEl.hidden = false
    }
  }

  window.addEventListener('message', onMessage)
  const unsubTheme = subscribeTheme(() => {
    if (loadedRuntime) void renderFrame()
  })

  textarea.addEventListener('input', () => {
    userEdited = true
  })

  textarea.addEventListener('keydown', (event: KeyboardEvent) => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault()
      void renderFrame(msg('ready'))
    }
  })

  const runButton = el(
    'button',
    {
      type: 'button',
      className: 'live-sandbox__btn live-sandbox__btn--primary',
      onClick() {
        void renderFrame(msg('ready'))
      },
    },
    msg('run'),
  )

  const resetButton = el(
    'button',
    {
      type: 'button',
      className: 'live-sandbox__btn',
      onClick() {
        textarea.value = defaultCode
        userEdited = false
        void renderFrame(msg('resetDone'))
      },
    },
    msg('reset'),
  )

  const element = el(
    'div',
    { className: 'live-sandbox' },
    el(
      'div',
      { className: 'live-sandbox__header' },
      el('h3', { className: 'live-sandbox__title' }, msg('heading')),
      el('span', { className: 'live-sandbox__badge' }, msg('badge')),
    ),
    el(
      'div',
      { className: 'live-sandbox__grid' },
      el(
        'div',
        { className: 'live-sandbox__editor-col' },
        el('label', { className: 'live-sandbox__label', for: textareaId }, msg('editorLabel')),
        textarea,
        el('div', { className: 'live-sandbox__actions' }, runButton, resetButton),
        el('p', { className: 'live-sandbox__hint' }, msg('shortcutHint')),
      ),
      el(
        'div',
        { className: 'live-sandbox__output-col' },
        iframe,
        errorEl,
        statusEl,
      ),
    ),
  )

  const ready = renderFrame()

  return {
    element,
    ready,
    setSourceFromGuide(webCode: string) {
      defaultCode = extractEditableHtml(webCode, options.componentName)
      if (!userEdited) {
        textarea.value = defaultCode
        void renderFrame()
      }
    },
    syncEnvironment() {
      if (loadedRuntime) void renderFrame()
    },
    dispose() {
      disposed = true
      window.removeEventListener('message', onMessage)
      unsubTheme()
    },
  }
}
