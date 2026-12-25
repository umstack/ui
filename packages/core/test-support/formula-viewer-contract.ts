import { afterEach, describe, expect, it, vi } from 'vitest'
import type { FormulaViewerOptions } from '../src/formula-viewer.js'

export interface FormulaViewerTestView {
  container: HTMLElement
  update: (props: Partial<FormulaViewerOptions>) => Promise<void>
  flush: () => Promise<void>
  destroy: () => void | Promise<void>
}

export function formulaViewerContract(adapter: string, mount: (props: FormulaViewerOptions) => Promise<FormulaViewerTestView>) {
  describe(`${adapter} FormulaViewer runtime`, () => {
    let view: FormulaViewerTestView

    afterEach(async () => {
      await view?.destroy()
      document.body.replaceChildren()
      vi.restoreAllMocks()
    })

    const setup = async (props: Partial<FormulaViewerOptions> = {}) => {
      view = await mount({
        formula: 'x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}',
        display: 'block',
        showCopyButton: true,
        showSourceToggle: true,
        ...props,
      })
      await view.flush()
    }

    it('renders native MathML with accessible name, source toggle, and copy action', async () => {
      const writeText = vi.fn().mockResolvedValue(undefined)
      Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
      const onCopy = vi.fn()
      await setup({ onCopy })

      const math = view.container.querySelector('math')!
      expect(math).not.toBeNull()
      expect(math.namespaceURI).toBe('http://www.w3.org/1998/Math/MathML')
      expect(math.getAttribute('display')).toBe('block')
      expect(math.getAttribute('aria-label')).toContain('square root of')
      expect(math.querySelector('mfrac')).not.toBeNull()
      expect(math.querySelector('msqrt')).not.toBeNull()

      // Toggle TeX source preview
      const sourceBtn = view.container.querySelector<HTMLButtonElement>('.formula-viewer-source-toggle')!
      const sourcePre = view.container.querySelector<HTMLPreElement>('.formula-viewer-source')!
      expect(sourceBtn.getAttribute('aria-expanded')).toBe('false')
      expect(sourcePre.hidden).toBe(true)
      sourceBtn.click()
      await view.flush()
      expect(sourceBtn.getAttribute('aria-expanded')).toBe('true')
      expect(sourcePre.hidden).toBe(false)
      expect(sourcePre.textContent).toContain('\\frac')

      // Copy TeX
      view.container.querySelector<HTMLButtonElement>('.formula-viewer-copy')!.click()
      await view.flush()
      await Promise.resolve()
      expect(writeText).toHaveBeenCalledWith('x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}')
      expect(onCopy).toHaveBeenCalled()
    })

    it('supports inline display, blocks unsafe commands, and renders errors safely', async () => {
      await setup({ formula: 'E = mc^2', display: 'inline', label: 'Mass energy' })
      const math = view.container.querySelector('math')!
      expect(math.getAttribute('display')).toBe('inline')
      expect(math.getAttribute('aria-label')).toBe('Mass energy')
      expect(view.container.querySelector<HTMLElement>('.formula-viewer-actions')!.hidden).toBe(true)

      await view.update({ formula: '\\href{javascript:alert(1)}{<script>alert(1)</script>}', display: 'block' })
      expect(view.container.querySelector('script')).toBeNull()
      expect(view.container.querySelector('a')).toBeNull()
      expect(view.container.querySelector('[role="alert"]')!.textContent).toContain('Invalid formula')
    })
  })
}
