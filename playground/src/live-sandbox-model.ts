export const SANDBOX_ATTR = 'allow-scripts'

export const SANDBOX_CSP =
  "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; font-src data:;"

export interface SandboxDocumentOptions {
  readonly userCode: string
  readonly runtimeCss: string
  readonly runtimeJs: string
  readonly theme: 'light' | 'dark'
  readonly dir: 'ltr' | 'rtl'
  readonly lang: 'en' | 'uk'
  readonly sandboxId: string
}

export interface SandboxStatusMessage {
  readonly type: 'umstack-sandbox-status'
  readonly id: string
  readonly ok: boolean
  readonly error?: string
  readonly height?: number
}

/** Escape closing script/style tags so injected runtime text cannot terminate its element early. */
export function escapeInlineTag(code: string, tagName: 'script' | 'style'): string {
  const pattern = new RegExp(`</${tagName}`, 'gi')
  return code.replace(pattern, `<\\/${tagName}`)
}

/** Extract clean, immediately editable HTML from a Web Components guide snippet. */
export function extractEditableHtml(rawCode: string | undefined, componentName: string): string {
  const source = (rawCode ?? '').trim()
  if (!source) {
    return `<um-button variant="solid" color="primary">${componentName}</um-button>`
  }

  // Strip `<script type="module">...import '@umstack/web'...</script>` blocks since the sandbox pre-registers @umstack/web.
  const withoutImportScript = source
    .replace(/<script\b[^>]*type=["']module["'][^>]*>[\s\S]*?<\/script>/gi, (block) => {
      const body = block.replace(/^<script[^>]*>|<\/script>$/gi, '').trim()
      const nonImportLines = body
        .split('\n')
        .map(line => line.trim())
        .filter(line => line && !line.startsWith('import ') && !line.startsWith('//'))
      if (nonImportLines.length === 0) return ''
      const cleaned = body
        .split('\n')
        .filter(line => !line.trim().startsWith('import '))
        .join('\n')
        .trim()
      return cleaned ? `<script>\n${cleaned}\n</script>` : ''
    })
    .trim()

  if (withoutImportScript.includes('<')) {
    return withoutImportScript
  }

  // Pure JS example (e.g. hooks or workflow script): provide an editable HTML starter.
  return `<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center">\n  <um-button variant="solid" color="primary">${componentName}</um-button>\n  <um-badge content="1" color="secondary">\n    <um-button variant="bordered">Preview</um-button>\n  </um-badge>\n</div>`
}

/** Build a fully isolated `srcdoc` HTML document with opaque origin, strict CSP, and preloaded @umstack/web + core CSS. */
export function buildSandboxSrcdoc(options: SandboxDocumentOptions): string {
  const safeCss = escapeInlineTag(options.runtimeCss, 'style')
  const safeRuntimeJs = escapeInlineTag(options.runtimeJs, 'script')
  const theme = options.theme === 'dark' ? 'dark' : 'light'
  const dir = options.dir === 'rtl' ? 'rtl' : 'ltr'
  const lang = options.lang === 'uk' ? 'uk' : 'en'
  const idLiteral = JSON.stringify(options.sandboxId)

  const bridgeScript = `(() => {
  const ID = ${idLiteral};
  let lastHeight = 0;
  function report(payload) {
    try {
      window.parent.postMessage(Object.assign({ type: 'umstack-sandbox-status', id: ID }, payload), '*');
    } catch {}
  }
  function measure() {
    const root = document.getElementById('sandbox-root');
    const h = Math.max(96, Math.min(720, Math.ceil((root ? root.scrollHeight : document.body.scrollHeight) + 32)));
    if (h !== lastHeight) {
      lastHeight = h;
      report({ ok: true, height: h });
    }
  }
  window.addEventListener('error', (event) => {
    report({ ok: false, error: String(event.message || event.error || 'Runtime error') });
  });
  window.addEventListener('unhandledrejection', (event) => {
    report({ ok: false, error: String(event.reason || 'Unhandled promise rejection') });
  });
  window.addEventListener('DOMContentLoaded', () => {
    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const root = document.getElementById('sandbox-root');
      if (root) new ResizeObserver(measure).observe(root);
    }
  });
  window.addEventListener('load', measure);
})();`

  const surfaceStyles = `
    html, body {
      margin: 0;
      padding: 0;
      background: ${theme === 'dark' ? '#1a1917' : '#ffffff'};
      color: ${theme === 'dark' ? '#f5f2eb' : '#25231f'};
      font-family: system-ui, -apple-system, sans-serif;
    }
    #sandbox-root {
      padding: 16px;
      min-height: 64px;
      box-sizing: border-box;
    }
  `

  return `<!doctype html>
<html lang="${lang}" data-theme="${theme}" class="${theme}" dir="${dir}">
<head>
<meta charset="utf-8" />
<meta http-equiv="Content-Security-Policy" content="${SANDBOX_CSP}" />
<style>${safeCss}</style>
<style>${surfaceStyles}</style>
<script>${escapeInlineTag(bridgeScript, 'script')}</script>
<script>${safeRuntimeJs}</script>
</head>
<body>
<div id="sandbox-root">
${options.userCode}
</div>
</body>
</html>`
}

export function parseSandboxMessage(data: unknown, expectedId: string): SandboxStatusMessage | null {
  if (!data || typeof data !== 'object') return null
  const record = data as Record<string, unknown>
  if (record.type !== 'umstack-sandbox-status') return null
  if (record.id !== expectedId) return null
  if (typeof record.ok !== 'boolean') return null

  const error = typeof record.error === 'string' ? record.error.slice(0, 400) : undefined
  const rawHeight = typeof record.height === 'number' && Number.isFinite(record.height)
    ? Math.max(96, Math.min(720, Math.round(record.height)))
    : undefined

  return {
    type: 'umstack-sandbox-status',
    id: expectedId,
    ok: record.ok,
    ...(error !== undefined ? { error } : {}),
    ...(rawHeight !== undefined ? { height: rawHeight } : {}),
  }
}
