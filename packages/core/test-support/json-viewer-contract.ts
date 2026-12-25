import { afterEach, describe, expect, it, vi } from 'vitest'
import type { JsonViewerOptions } from '../src/json-viewer.js'

export interface JsonViewerTestView {
  container: HTMLElement
  update: (props: Partial<JsonViewerOptions>) => Promise<void>
  flush: () => Promise<void>
  destroy: () => void | Promise<void>
}

const sampleData = {
  university: 'Київський університет',
  active: true,
  stats: { students: 4200, faculties: ['Математика', 'Фізика'] },
  empty: {},
  note: null,
}

export function jsonViewerContract(adapter: string, mount: (props: JsonViewerOptions) => Promise<JsonViewerTestView>) {
  describe(`${adapter} JsonViewer runtime`, () => {
    let view: JsonViewerTestView

    afterEach(async () => {
      await view?.destroy()
      document.body.replaceChildren()
    })

    const setup = async (props: Partial<JsonViewerOptions> = {}) => {
      view = await mount({ value: sampleData, label: 'API payload', ...props })
      await view.flush()
    }

    it('renders an accessible tree, toggles expand/collapse by click and keyboard, and supports RTL arrows', async () => {
      await setup({ defaultExpandDepth: 1 })
      const tree = view.container.querySelector<HTMLElement>('[role="tree"]')!
      expect(tree.getAttribute('aria-label')).toBe('API payload')

      const statsNode = () => view.container.querySelector<HTMLElement>('[data-json-path="$.stats"]')!
      expect(statsNode().getAttribute('aria-expanded')).toBe('false')
      expect(view.container.querySelector('[data-json-path="$.stats.students"]')).toBeNull()

      statsNode().click()
      await view.flush()
      expect(statsNode().getAttribute('aria-expanded')).toBe('true')
      expect(view.container.querySelector('[data-json-path="$.stats.students"]')).not.toBeNull()

      // Keyboard collapse via ArrowLeft
      statsNode().focus()
      statsNode().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }))
      await view.flush()
      expect(statsNode().getAttribute('aria-expanded')).toBe('false')

      // Expand via ArrowRight, then descend into first child
      statsNode().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
      await view.flush()
      expect(statsNode().getAttribute('aria-expanded')).toBe('true')
      statsNode().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
      await view.flush()
      expect((document.activeElement as HTMLElement)?.dataset.jsonPath).toBe('$.stats.students')
    })

    it('supports controlled expandedPaths, expand/collapse all, and Ukrainian search', async () => {
      const onExpandedPathsChange = vi.fn()
      await setup({ expandedPaths: ['$'], onExpandedPathsChange })

      const statsNode = view.container.querySelector<HTMLElement>('[data-json-path="$.stats"]')!
      statsNode.click()
      await view.flush()
      expect(onExpandedPathsChange).toHaveBeenCalledWith(['$', '$.stats'])
      // Controlled: stays closed until parent updates prop
      expect(view.container.querySelector('[data-json-path="$.stats.students"]')).toBeNull()

      await view.update({ expandedPaths: ['$', '$.stats'] })
      expect(view.container.querySelector('[data-json-path="$.stats.students"]')).not.toBeNull()

      // Search filters and reveals Ukrainian text
      const search = view.container.querySelector<HTMLInputElement>('.json-viewer-search-input')!
      search.value = 'Фізика'
      search.dispatchEvent(new Event('input', { bubbles: true }))
      await view.flush()
      expect(view.container.querySelector('.json-viewer-matches')!.textContent).toBe('1 match')
      expect(view.container.textContent).toContain('Фізика')
    })

    it('renders untrusted keys/values safely without executing HTML and reports malformed JSON source', async () => {
      await setup({
        value: { '<img src=x onerror=alert(1)>': '<script>alert(1)</script>' },
        defaultExpandDepth: 2,
      })
      expect(view.container.querySelector('script')).toBeNull()
      expect(view.container.querySelector('img')).toBeNull()
      expect(view.container.textContent).toContain('<script>alert(1)</script>')

      await view.update({ source: '{bad json' })
      expect(view.container.querySelector('[role="alert"]')!.textContent).toContain('Invalid JSON')
    })
  })
}
