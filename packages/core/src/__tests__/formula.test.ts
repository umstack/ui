// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { parseFormula } from '../formula.js'

describe('parseFormula', () => {
  it('parses fractions, roots, scripts, Greek symbols, and spoken text', () => {
    const result = parseFormula('x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}')
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.root.kind).toBe('mrow')
    expect(result.spoken).toContain('plus or minus')
    expect(result.spoken).toContain('square root of')
    expect(result.spoken).toContain('over')
  })

  it('parses sums with limits, matrices, cases, accents, and text blocks', () => {
    const sum = parseFormula('\\sum_{i=1}^{n} i^2 = \\frac{n(n+1)(2n+1)}{6}')
    expect(sum.ok).toBe(true)
    if (sum.ok) {
      expect(sum.spoken).toContain('sum from i equals 1 to n')
    }

    const matrix = parseFormula('\\begin{pmatrix} 1 & 2 \\\\ 3 & 4 \\end{pmatrix}')
    expect(matrix.ok).toBe(true)
    if (matrix.ok) {
      expect(matrix.root.kind).toBe('mrow')
    }

    const ukrainian = parseFormula('E = mc^2 \\quad \\text{енергія}')
    expect(ukrainian.ok).toBe(true)
    if (ukrainian.ok) {
      expect(ukrainian.spoken).toContain('енергія')
    }
  })

  it('blocks unsafe LaTeX link/style injection commands', () => {
    for (const payload of [
      '\\href{javascript:alert(1)}{click}',
      '\\htmlClass{evil}{x}',
      '\\style{color:red}{x}',
    ]) {
      const result = parseFormula(payload)
      expect(result.ok).toBe(false)
    }
  })

  it('reports syntax errors cleanly and enforces length and depth limits', () => {
    expect(parseFormula('\\frac{1}').ok).toBe(false)
    expect(parseFormula('{a + b').ok).toBe(false)
    expect(parseFormula('a + b}').ok).toBe(false)
    expect(parseFormula('\\left( x').ok).toBe(false)
    expect(parseFormula('\\begin{pmatrix} 1 & 2').ok).toBe(false)
    expect(parseFormula('x'.repeat(200), { maxLength: 50 }).ok).toBe(false)
    expect(parseFormula('{'.repeat(50) + 'x' + '}'.repeat(50), { maxDepth: 10 }).ok).toBe(false)
  })

  it('names the unsupported command and never reads names of object members as commands', () => {
    expect(parseFormula('\\foo x')).toMatchObject({ ok: false, command: '\\foo' })
    for (const name of ['constructor', 'toString', '__proto__', 'hasOwnProperty']) {
      expect(parseFormula(`\\${name}`).ok, name).toBe(false)
      expect(parseFormula(`\\begin{${name}} 1 \\end{${name}}`).ok, name).toBe(false)
    }
  })

  it('refuses what TeX refuses instead of showing another formula', () => {
    for (const formula of ['x^2^3', 'x_1_2', 'x__', 'x^^2', '\\sqrt^2', 'a & b', '\\left( x \\rightarrow', '\\begin{pmatrix} 1 \\end{bmatrix}']) {
      expect(parseFormula(formula).ok, formula).toBe(false)
    }
    for (const formula of ["f''(x)", "f'^2", 'x_1^2', 'x^2_1', '90^\\circ', '\\ell \\perp m', '\\begin{cases} 1 & x \\\\ 0 & y \\\\ \\end{cases}']) {
      expect(parseFormula(formula).ok, formula).toBe(true)
    }
  })

  it('handles empty input cleanly', () => {
    const empty = parseFormula('   ')
    expect(empty).toEqual({ ok: true, root: { kind: 'mrow', children: [] }, spoken: '' })
  })
})
