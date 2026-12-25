import avatarSvg from '../../public/avatar-demo.svg?raw'
import { getContentLocale } from '../i18n'
import {
  buildSandboxSrcdoc,
  extractEditableHtml,
  parseSandboxMessage,
  SANDBOX_ATTR,
  type SandboxMessage,
} from '../live-sandbox-model'
import { getResolvedTheme, subscribeTheme } from '../theme'
import { el } from '../ui'
import './live-sandbox.css'

const en = {
  intro: 'The example runs apart from this page and has no network access. Nothing you type is sent or saved.',
  editorLabel: 'HTML of the example',
  run: 'Run',
  reset: 'Restore the example',
  previewTitle: 'Result for {name}',
  loading: 'Preparing the preview…',
  ready: 'The result is up to date.',
  shortcutHint: 'Ctrl+Enter or ⌘+Enter also runs the code.',
  runtimeLoadError: 'The preview did not load. Check the connection and press “Run” again.',
  codeError: 'The code has an error: {detail}',
  codeErrorLine: 'Line {line} has an error: {detail}',
  loop: 'The code was stopped because it ran too long. Look for a loop that never ends.',
  loopLine: 'The code was stopped because it ran too long. Look for a loop that never ends near line {line}.',
  blocked: 'The preview has no network access, so this was not loaded: {detail}',
  left: 'The code tried to open another page. The preview shows only your markup, so it was closed.',
  stalled: 'The preview does not respond, so it was closed. Look for a loop that never ends.',
} as const

const uk: Record<keyof typeof en, string> = {
  intro: 'Приклад працює окремо від цієї сторінки й не має доступу до мережі. Введений код нікуди не надсилається й не зберігається.',
  editorLabel: 'HTML прикладу',
  run: 'Запустити',
  reset: 'Повернути приклад',
  previewTitle: 'Результат для {name}',
  loading: 'Готуємо перегляд…',
  ready: 'Результат оновлено.',
  shortcutHint: 'Запустити код можна й клавішами Ctrl+Enter або ⌘+Enter.',
  runtimeLoadError: 'Перегляд не завантажився. Перевірте з’єднання й натисніть «Запустити» ще раз.',
  codeError: 'У коді помилка: {detail}',
  codeErrorLine: 'Помилка в рядку {line}: {detail}',
  loop: 'Код зупинено, бо він працював надто довго. Перевірте, чи немає в ньому нескінченного циклу.',
  loopLine: 'Код зупинено, бо він працював надто довго. Перевірте, чи немає нескінченного циклу біля рядка {line}.',
  blocked: 'Перегляд не має доступу до мережі, тому це не завантажено: {detail}',
  left: 'Код спробував відкрити іншу сторінку. Перегляд показує лише вашу розмітку, тому його закрито.',
  stalled: 'Перегляд не відповідає, тому його закрито. Перевірте, чи немає в коді нескінченного циклу.',
}

function msg(key: keyof typeof en, params: Record<string, string | number> = {}): string {
  const dict = getContentLocale() === 'uk' ? uk : en
  return dict[key].replace(/\{(\w+)\}/g, (token, name: string) =>
    params[name] === undefined ? token : String(params[name]),
  )
}

/** Time for the frame to report that it is ready. Slow devices need a while to read the components. */
const READY_LIMIT_MS = 10_000

const files = { '/avatar-demo.svg': `data:image/svg+xml,${encodeURIComponent(avatarSvg).replace(/'/g, '%27')}` }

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

interface SandboxRuntime {
  readonly runtimeCss: string
  readonly runtimeJs: string
}

let sandboxCounter = 0

export function createLiveSandbox(options: LiveSandboxOptions): LiveSandboxHandle {
  const editorId = `live-sandbox-${++sandboxCounter}`
  let defaultCode = extractEditableHtml(options.initialWebCode, options.componentName)
  let edited = false
  let disposed = false
  let runtime: SandboxRuntime | null = null
  let run = 0
  let frame: HTMLIFrameElement | null = null
  let frameId = ''
  let readyTimer: ReturnType<typeof setTimeout> | undefined

  const editor = el('textarea', {
    id: editorId,
    className: 'live-sandbox__textarea',
    rows: '10',
    dir: 'ltr',
    spellcheck: 'false',
    autocomplete: 'off',
    autocapitalize: 'off',
    'aria-describedby': `${editorId}-hint`,
    onInput() {
      edited = true
    },
    onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Enter' || !(event.metaKey || event.ctrlKey)) return
      event.preventDefault()
      void start(true)
    },
  }) as HTMLTextAreaElement
  editor.value = defaultCode

  const status = el('p', { className: 'live-sandbox__status', role: 'status' })
  const problem = el('p', { className: 'live-sandbox__error', role: 'alert' })
  const output = el('div', { className: 'live-sandbox__output' })
  problem.hidden = true

  function showProblem(text: string) {
    status.textContent = ''
    problem.textContent = text
    problem.hidden = false
  }

  function closeFrame() {
    clearTimeout(readyTimer)
    frame?.remove()
    frame = null
  }

  /** Every run gets a new frame: the old code ends with its frame, and the browser history gets no entries. */
  async function start(announce: boolean) {
    const current = ++run
    closeFrame()
    problem.hidden = true
    problem.textContent = ''
    status.textContent = msg('loading')
    try {
      runtime ??= await import('virtual:umstack-sandbox-runtime')
    } catch {
      if (!disposed && current === run) showProblem(msg('runtimeLoadError'))
      return
    }
    if (disposed || current !== run) return

    frameId = `${editorId}-${current}`
    let loaded = false
    const next = el('iframe', {
      className: 'live-sandbox__frame',
      title: msg('previewTitle', { name: options.componentName }),
      sandbox: SANDBOX_ATTR,
      referrerpolicy: 'no-referrer',
      srcdoc: buildSandboxSrcdoc({
        userCode: editor.value,
        runtimeCss: runtime.runtimeCss,
        runtimeJs: runtime.runtimeJs,
        files,
        theme: getResolvedTheme(),
        dir: options.getDir?.() ?? 'ltr',
        lang: getContentLocale(),
        sandboxId: frameId,
      }),
      onLoad() {
        // The first load is the markup above. Another one means that the code went to a different page.
        if (loaded && frame === next) {
          closeFrame()
          showProblem(msg('left'))
        }
        loaded = true
      },
    }) as HTMLIFrameElement
    next.dataset.announce = String(announce)
    frame = next
    readyTimer = setTimeout(() => {
      closeFrame()
      showProblem(msg('stalled'))
    }, READY_LIMIT_MS)
    output.append(next)
  }

  function problemText(message: Exclude<SandboxMessage, { kind: 'ready' | 'size' }>): string {
    if (message.kind === 'blocked') return msg('blocked', { detail: message.detail })
    if (message.kind === 'timeout') return message.line ? msg('loopLine', { line: message.line }) : msg('loop')
    return message.line
      ? msg('codeErrorLine', { line: message.line, detail: message.detail })
      : msg('codeError', { detail: message.detail })
  }

  function onMessage(event: MessageEvent) {
    // The id alone proves nothing: visitor code can read it, and so can a page that holds this one.
    if (!frame || !event.source || event.source !== frame.contentWindow) return
    const message = parseSandboxMessage(event.data, frameId)
    if (!message) return
    if (message.kind === 'size') {
      frame.style.blockSize = `${message.height}px`
    } else if (message.kind === 'ready') {
      clearTimeout(readyTimer)
      if (problem.hidden) status.textContent = frame.dataset.announce === 'true' ? msg('ready') : ''
    } else if (problem.hidden) {
      // The first problem usually causes the rest.
      showProblem(problemText(message))
    }
  }

  window.addEventListener('message', onMessage)
  const unsubscribeTheme = subscribeTheme(() => void start(false))

  const element = el('div', { className: 'live-sandbox' },
    el('p', { className: 'live-sandbox__intro' }, msg('intro')),
    el('div', { className: 'live-sandbox__grid' },
      el('div', { className: 'live-sandbox__editor-col' },
        el('label', { className: 'live-sandbox__label', for: editorId }, msg('editorLabel')),
        editor,
        el('div', { className: 'live-sandbox__actions' },
          el('button', {
            type: 'button',
            className: 'live-sandbox__btn live-sandbox__btn--primary',
            onClick: () => void start(true),
          }, msg('run')),
          el('button', {
            type: 'button',
            className: 'live-sandbox__btn',
            onClick() {
              editor.value = defaultCode
              edited = false
              void start(true)
            },
          }, msg('reset'))),
        el('p', { className: 'live-sandbox__hint', id: `${editorId}-hint` }, msg('shortcutHint'))),
      el('div', { className: 'live-sandbox__output-col' }, output, problem, status)))

  return {
    element,
    ready: start(false),
    setSourceFromGuide(webCode: string) {
      defaultCode = extractEditableHtml(webCode, options.componentName)
      if (edited || editor.value === defaultCode) return
      editor.value = defaultCode
      void start(false)
    },
    syncEnvironment: () => void start(false),
    dispose() {
      disposed = true
      closeFrame()
      window.removeEventListener('message', onMessage)
      unsubscribeTheme()
    },
  }
}
