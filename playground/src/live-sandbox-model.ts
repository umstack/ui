import { guardLoops, LOOP_GUARD } from './loop-guard'

/** No `allow-same-origin`: the frame has no access to this page, its storage or its cookies. Forms run their events only. */
export const SANDBOX_ATTR = 'allow-scripts allow-forms'

export const SANDBOX_CSP =
  "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; font-src data:; form-action 'none'; base-uri 'none'"

/** How long one piece of visitor code can run before the preview stops it. */
const LOOP_LIMIT_MS = 1500

const RUNTIME_GLOBAL = '__umstackSandboxWeb'

export interface SandboxDocumentOptions {
  readonly userCode: string
  readonly runtimeCss: string
  readonly runtimeJs: string
  /** Files that examples name by address, as data URLs: the frame has no network. */
  readonly files?: Readonly<Record<string, string>>
  readonly theme: 'light' | 'dark'
  readonly dir: 'ltr' | 'rtl'
  readonly lang: 'en' | 'uk'
  readonly sandboxId: string
}

export type SandboxMessage =
  | { readonly kind: 'ready' }
  | { readonly kind: 'size'; readonly height: number }
  | { readonly kind: 'blocked'; readonly detail: string }
  | { readonly kind: 'timeout'; readonly line?: number }
  | { readonly kind: 'error'; readonly detail: string; readonly line?: number }

const MESSAGE_TYPE = 'umstack-sandbox'
const MIN_HEIGHT = 96
const MAX_HEIGHT = 720

/** Keep text of the runtime from ending its own element or opening an HTML comment in it. */
export function escapeInlineTag(code: string, tagName: 'script' | 'style'): string {
  const closed = code.replace(new RegExp(`</(?=${tagName})`, 'gi'), '<\\/')
  return tagName === 'script' ? closed.replace(/<!--/g, '\\x3C!--') : closed
}

const SCRIPT = /(<script\b([^>]*)>)([\s\S]*?)(<\/script\s*>|$)/gi
const isJavaScript = (attributes: string) =>
  !/\bsrc\s*=/i.test(attributes) && !/\btype\s*=\s*["']?(?!module\b|text\/javascript\b)[\w/+-]/i.test(attributes)

/** Reads `import … from '@umstack/web'` and the language packs from the runtime inside the frame. Line breaks stay in place. */
function resolveImports(code: string): string {
  return code.replace(/(^|[;\n])([ \t]*)import\s+(?:([^'";]*?)\s*from\s*)?(['"])([^'"\n]+)\4[ \t]*;?/g,
    (_statement, before: string, indent: string, names: string | undefined, _quote: string, specifier: string) => {
      const lines = '\n'.repeat((names ?? '').split('\n').length - 1)
      if (!/^@umstack\/(?:web(?:\/|$)|core\/locales\/(?:en|uk|pl|de)$)/.test(specifier)) {
        return `${before}${indent}throw new Error(${JSON.stringify(`"${specifier}" is not available here. Import from "@umstack/web".`)});${lines}`
      }
      if (!names) return `${before}${indent}`
      const namespace = /^\*\s+as\s+([\w$]+)$/.exec(names.trim())
      const target = namespace ? namespace[1] : names.trim().replace(/\btype\s+[\w$]+\s*,?/g, '').replace(/([\w$]+)\s+as\s+([\w$]+)/g, '$1: $2')
      return `${before}${indent}const ${target} = window.${RUNTIME_GLOBAL};`
    })
}

/** Prepares visitor markup for the frame without moving its lines, so an error can name the right one. */
export function prepareUserCode(html: string, files: Readonly<Record<string, string>> = {}): string {
  let prepared = html.replace(SCRIPT, (script, open: string, attributes: string, code: string, close: string) =>
    isJavaScript(attributes) ? `${open}${guardLoops(resolveImports(code))}${close}` : script)
  for (const [address, data] of Object.entries(files)) {
    prepared = prepared.replaceAll(`"${address}"`, `"${data}"`).replaceAll(`'${address}'`, `'${data}'`)
  }
  return prepared
}

/** Takes the editable markup from a Web Components example. The frame registers the elements itself. */
export function extractEditableHtml(rawCode: string | undefined, componentName: string): string {
  const source = (rawCode ?? '').trim()
  const markup = source
    .replace(SCRIPT, (script, _open: string, _attributes: string, code: string) =>
      code.replace(/^\s*import\s+['"]@umstack\/web(?:\/[\w-]+)?['"];?\s*$/gm, '').trim() ? script : '')
    .trim()
  return /^\s*</.test(markup) ? markup : `<um-button color="primary">${componentName}</um-button>`
}

/** Runs in the frame before anything else and reports to the page. Kept free of `</script>` and of template markers. */
function bridge(id: string, firstLine: number, lineCount: number, limit: number, guard: string, type: string) {
  const send = (message: Record<string, unknown>) => window.parent.postMessage({ type, id, ...message }, '*')
  const lineOf = (line: number | undefined) =>
    line !== undefined && line >= firstLine && line < firstLine + lineCount ? line - firstLine + 1 : undefined

  let startedAt = 0
  let stopped = false
  let stoppedLine: number | undefined
  Object.defineProperty(window, guard, {
    value() {
      const now = performance.now()
      if (startedAt === 0) {
        startedAt = now
        // Runs once the current code has given the control back.
        setTimeout(() => {
          startedAt = 0
          stopped = false
        }, 0)
      }
      if (now - startedAt < limit) return true
      stopped = true
      // The error starts here, in the bridge. The loop is the first caller in the code of the visitor.
      const error = new Error('Endless loop')
      stoppedLine = [...String(error.stack).matchAll(/:(\d+):\d+\)?$/gm)].map(match => lineOf(Number(match[1]))).find(line => line !== undefined)
      throw error
    },
  })

  const text = (value: unknown) => String(value instanceof Error ? `${value.name}: ${value.message}` : value ?? 'Error').replace(/^Uncaught (?:\(in promise\) )?/, '')
  window.addEventListener('error', event => {
    if (stopped) send({ kind: 'timeout', line: stoppedLine })
    else send({ kind: 'error', detail: text(event.message || event.error), line: lineOf(event.lineno) })
  })
  window.addEventListener('unhandledrejection', event => {
    if (stopped) send({ kind: 'timeout', line: stoppedLine })
    else send({ kind: 'error', detail: text(event.reason) })
  })
  document.addEventListener('securitypolicyviolation', event => {
    if (!event.effectiveDirective.startsWith('form-action')) send({ kind: 'blocked', detail: event.blockedURI || event.effectiveDirective })
  })
  // A link would replace the preview with another page. Examples keep their own click handlers.
  window.addEventListener('click', event => {
    const link = event.composedPath().find(node => node instanceof HTMLAnchorElement || node instanceof HTMLAreaElement)
    if (link) event.preventDefault()
  })

  let sent = 0
  const measure = () => {
    const height = Math.ceil(document.getElementById('sandbox-root')!.getBoundingClientRect().height)
    if (height !== sent) send({ kind: 'size', height: sent = height })
  }
  document.addEventListener('DOMContentLoaded', () => {
    send({ kind: 'ready' })
    measure()
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(measure).observe(document.getElementById('sandbox-root')!)
  })
}

/**
 * Builds the document of the preview frame: core styles, `@umstack/web` and the visitor's markup, with no network.
 * The package is a module script, so it starts after the markup is read, as in an application. Elements that
 * take over their children would find none if they were registered earlier.
 */
export function buildSandboxSrcdoc(options: SandboxDocumentOptions): string {
  const dark = options.theme === 'dark'
  const theme = dark ? 'dark' : 'light'
  const userCode = prepareUserCode(options.userCode, options.files)
  const page = (firstLine: number) => `<!doctype html>
<html lang="${options.lang === 'uk' ? 'uk' : 'en'}" data-theme="${theme}" class="${theme}" dir="${options.dir === 'rtl' ? 'rtl' : 'ltr'}">
<head>
<meta charset="utf-8" />
<meta http-equiv="Content-Security-Policy" content="${SANDBOX_CSP}" />
<style>${escapeInlineTag(options.runtimeCss, 'style')}</style>
<style>
html, body { margin: 0; color-scheme: ${theme}; background: ${dark ? '#1a1917' : '#fff'}; color: ${dark ? '#f5f2eb' : '#25231f'}; font-family: system-ui, sans-serif; }
#sandbox-root { box-sizing: border-box; padding: 16px; min-height: 64px; }
</style>
<script>${escapeInlineTag(`(${bridge.toString()})(${[
    options.sandboxId, firstLine, userCode.split('\n').length, LOOP_LIMIT_MS, LOOP_GUARD, MESSAGE_TYPE,
  ].map(value => JSON.stringify(value)).join(', ')})`, 'script')}</script>
<script type="module">${escapeInlineTag(options.runtimeJs, 'script')}
window.${RUNTIME_GLOBAL} = ${RUNTIME_GLOBAL}</script>
</head>
<body><div id="sandbox-root">
`
  const linesBefore = page(0).split('\n').length
  return `${page(linesBefore)}${userCode}
</div></body>
</html>`
}

/** Checks a message of the frame. Visitor code can send anything, so only known shapes pass. */
export function parseSandboxMessage(data: unknown, expectedId: string): SandboxMessage | null {
  if (!data || typeof data !== 'object') return null
  const message = data as Record<string, unknown>
  if (message.type !== MESSAGE_TYPE || message.id !== expectedId) return null

  const detail = typeof message.detail === 'string' ? message.detail.slice(0, 300) : ''
  const line = Number.isInteger(message.line) && (message.line as number) > 0 ? { line: message.line as number } : {}
  switch (message.kind) {
    case 'ready':
      return { kind: 'ready' }
    case 'size':
      return typeof message.height === 'number' && Number.isFinite(message.height)
        ? { kind: 'size', height: Math.max(MIN_HEIGHT, Math.min(MAX_HEIGHT, Math.round(message.height))) }
        : null
    case 'blocked':
      return { kind: 'blocked', detail }
    case 'timeout':
      return { kind: 'timeout', ...line }
    case 'error':
      return { kind: 'error', detail, ...line }
    default:
      return null
  }
}
