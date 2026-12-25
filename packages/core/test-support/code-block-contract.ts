import { afterEach, describe, expect, it, vi } from 'vitest'
import type { CodeBlockOptions } from '../src/code-block.js'

export interface CodeBlockTestView {
  container: HTMLElement
  update: (props: Partial<CodeBlockOptions>) => Promise<void>
  flush: () => Promise<void>
  destroy: () => void | Promise<void>
}

const sampleCode = [
  'const greeting = "Привіт"',
  'function run(n: number) {',
  '  return n * 2',
  '}',
].join('\n')

export function codeBlockContract(adapter: string, mount: (props: CodeBlockOptions) => Promise<CodeBlockTestView>) {
  describe(`${adapter} CodeBlock runtime`, () => {
    let view: CodeBlockTestView

    afterEach(async () => {
      await view?.destroy()
      document.body.replaceChildren()
      vi.restoreAllMocks()
    })

    const setup = async (props: Partial<CodeBlockOptions> = {}) => {
      view = await mount({
        code: sampleCode,
        language: 'ts',
        title: 'src/demo.ts',
        markedLines: '2-3',
        ...props,
      })
      await view.flush()
    }

    it('renders highlighted tokens, line numbers with startLine, and accessible marked lines', async () => {
      await setup()
      expect(view.container.querySelector('.code-block-title')!.textContent).toBe('src/demo.ts')
      expect(view.container.querySelector('.code-block-language')!.textContent).toBe('ts')
      const lines = [...view.container.querySelectorAll<HTMLElement>('.code-block-line')]
      expect(lines).toHaveLength(4)
      expect(lines.map(l => l.dataset.line)).toEqual(['1', '2', '3', '4'])
      expect(lines.filter(l => l.dataset.marked === 'true').map(l => l.dataset.line)).toEqual(['2', '3'])
      expect(lines[1]!.querySelector('.code-block-sr-only')!.textContent).toContain('Marked line')
      expect(view.container.querySelector('.code-token-keyword')!.textContent).toBe('const')

      await view.update({ startLine: 10, markedLines: [11], showLineNumbers: false })
      const updated = [...view.container.querySelectorAll<HTMLElement>('.code-block-line')]
      expect(updated.map(l => l.dataset.line)).toEqual(['10', '11', '12', '13'])
      expect(updated[1]!.dataset.marked).toBe('true')
      expect(view.container.querySelector('.code-block-line-number')).toBeNull()
    })

    it('copies raw code without line numbers and renders untrusted HTML safely', async () => {
      const writeText = vi.fn().mockResolvedValue(undefined)
      Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
      const onCopy = vi.fn()
      const payload = '<script>alert("xss")</script>\n<img src=x onerror=alert(1)>'
      await setup({ code: payload, language: 'html', onCopy })

      expect(view.container.querySelector('script')).toBeNull()
      expect(view.container.querySelector('img')).toBeNull()
      expect(view.container.querySelector('code')!.textContent).toContain('<script>alert("xss")</script>')

      view.container.querySelector<HTMLButtonElement>('.code-block-copy')!.click()
      await view.flush()
      await Promise.resolve()
      expect(writeText).toHaveBeenCalledWith(payload)
      expect(onCopy).toHaveBeenCalledWith(payload)
      expect(view.container.querySelector<HTMLButtonElement>('.code-block-copy')!.dataset.copied).toBe('true')
    })
  })
}
