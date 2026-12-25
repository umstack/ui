import { afterEach, describe, expect, it } from 'vitest'
import type { MarkdownViewerOptions } from '../src/markdown-viewer.js'

export interface MarkdownViewerTestView {
  container: HTMLElement
  update: (props: Partial<MarkdownViewerOptions>) => Promise<void>
  flush: () => Promise<void>
  destroy: () => void | Promise<void>
}

const sampleMarkdown = [
  '# Звіт про курс',
  '',
  'Текст із **жирним**, `кодом` та [безпечним посиланням](https://umstack.dev).',
  '',
  '<script>alert(1)</script>',
  '<img src="x" onerror="alert(1)">',
  '[Небезпечне](javascript:alert(1))',
  '![Погане фото](data:image/svg+xml,<svg onload=alert(1)>)',
  '',
  '```ts',
  'const ready = true',
  '```',
].join('\n')

export function markdownViewerContract(adapter: string, mount: (props: MarkdownViewerOptions) => Promise<MarkdownViewerTestView>) {
  describe(`${adapter} MarkdownViewer runtime`, () => {
    let view: MarkdownViewerTestView

    afterEach(async () => {
      await view?.destroy()
      document.body.replaceChildren()
    })

    const setup = async (props: Partial<MarkdownViewerOptions> = {}) => {
      view = await mount({ content: sampleMarkdown, label: 'Course report', ...props })
      await view.flush()
    }

    it('renders safe semantic HTML and neutralizes scripts, raw HTML, event attributes, and javascript links', async () => {
      await setup({ headingOffset: 1, openLinksInNewTab: true })
      expect(view.container.querySelector('h2')!.textContent).toBe('Звіт про курс')
      expect(view.container.querySelector('script')).toBeNull()
      expect(view.container.querySelector('img')).toBeNull()
      expect(view.container.querySelector('svg')).toBeNull()

      // Only the safe link exists, with rel="noopener noreferrer" and target="_blank"
      const links = [...view.container.querySelectorAll('a')]
      expect(links).toHaveLength(1)
      expect(links[0]!.getAttribute('href')).toBe('https://umstack.dev')
      expect(links[0]!.getAttribute('rel')).toBe('noopener noreferrer')
      expect(links[0]!.getAttribute('target')).toBe('_blank')

      // No element has any inline on* event attribute
      for (const el of view.container.querySelectorAll('*')) {
        for (const attr of el.getAttributeNames()) {
          expect(attr.toLowerCase().startsWith('on')).toBe(false)
        }
      }

      // Raw HTML and unsafe link text remain safely visible as literal text
      expect(view.container.textContent).toContain('<script>alert(1)</script>')
      expect(view.container.textContent).toContain('Небезпечне')

      // Fenced code block is highlighted
      expect(view.container.querySelector('.markdown-token-keyword')!.textContent).toBe('const')
    })

    it('updates live when content changes and refuses oversized documents cleanly', async () => {
      await setup()
      await view.update({ content: '## Updated\n\n- [x] Done\n- [ ] Todo' })
      expect(view.container.querySelectorAll('input[type="checkbox"]')).toHaveLength(2)

      await view.update({ content: 'x'.repeat(100), maxLength: 20 })
      expect(view.container.querySelector('[role="alert"]')!.textContent).toContain('20')
    })
  })
}
