import { afterEach, expect, it, vi } from 'vitest'
import { FormulaViewerController } from '../formula-viewer.js'

afterEach(() => {
  document.body.replaceChildren()
  vi.restoreAllMocks()
})

it('FormulaViewer renders empty state and matrices safely', () => {
  const host = document.createElement('div')
  document.body.append(host)
  let formula = ''
  const ctrl = new FormulaViewerController(host, () => ({ formula }))
  ctrl.connect()
  expect(host.querySelector('.formula-viewer-empty')!.textContent).toBe('Empty formula')

  formula = '\\begin{bmatrix} 1 & 0 \\\\ 0 & 1 \\end{bmatrix}'
  ctrl.sync()
  expect(host.querySelector('mtable')).not.toBeNull()
  expect(host.querySelectorAll('mtr')).toHaveLength(2)
  ctrl.disconnect()
})

it('names a command that is not supported and shows the source text', () => {
  const host = document.createElement('div')
  document.body.append(host)
  let formula = 'a + \\unknowncmd{b}'
  const ctrl = new FormulaViewerController(host, () => ({ formula }))
  ctrl.connect()
  expect(host.querySelector('math')).toBeNull()
  expect(host.querySelector('[role="alert"]')!.textContent).toBe('Invalid formula: \\unknowncmd is not supported')
  expect(host.querySelector('.formula-viewer-fallback')!.textContent).toBe(formula)
  formula = '\\mathbb{R}'
  ctrl.sync()
  // Browsers ignore `mathvariant="double-struck"`, so the letter itself must be right.
  expect(host.querySelector('mi')!.textContent).toBe('ℝ')
  expect(host.querySelector('[role="alert"]')).toBeNull()
  ctrl.disconnect()
})
