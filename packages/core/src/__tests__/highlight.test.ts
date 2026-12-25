// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { highlightCode, normalizeCodeLanguage, parseLineRange } from '../highlight.js'

describe('normalizeCodeLanguage', () => {
  it('maps aliases case-insensitively and falls back to plain', () => {
    expect(normalizeCodeLanguage('TSX')).toBe('typescript')
    expect(normalizeCodeLanguage('  js ')).toBe('javascript')
    expect(normalizeCodeLanguage('py')).toBe('python')
    expect(normalizeCodeLanguage('sh')).toBe('bash')
    expect(normalizeCodeLanguage('yml')).toBe('yaml')
    expect(normalizeCodeLanguage('svg')).toBe('html')
    expect(normalizeCodeLanguage('unknown-lang')).toBe('plain')
    expect(normalizeCodeLanguage(undefined)).toBe('plain')
  })
})

describe('parseLineRange', () => {
  it('parses arrays, ranges, single numbers, and ignores invalid entries', () => {
    expect([...parseLineRange([2, 5, 0, -1, 2.5, NaN])]).toEqual([2, 5])
    expect([...parseLineRange('2, 4-6, 10, bad, 0, 8-3')]).toEqual([2, 4, 5, 6, 10])
    expect(parseLineRange(undefined).size).toBe(0)
  })

  it('caps pathological ranges to avoid memory exhaustion', () => {
    const huge = parseLineRange('1-999999999')
    expect(huge.size).toBe(10_000)
    expect(huge.has(1)).toBe(true)
    expect(huge.has(10_000)).toBe(true)
  })
})

describe('highlightCode', () => {
  it('tokenizes TypeScript keywords, types, strings, numbers, functions, and multiline comments', () => {
    const code = [
      '/* multi',
      '   comment */',
      'const count: number = 42',
      'export function greet(name: string) { return `Привіт, ${name}` }',
    ].join('\n')
    const lines = highlightCode(code, 'ts')
    expect(lines).toHaveLength(4)
    expect(lines[0]).toEqual([{ type: 'comment', text: '/* multi' }])
    expect(lines[1]).toEqual([{ type: 'comment', text: '   comment */' }])
    expect(lines[2]!.some(t => t.type === 'keyword' && t.text === 'const')).toBe(true)
    expect(lines[2]!.some(t => t.type === 'type' && t.text === 'number')).toBe(true)
    expect(lines[2]!.some(t => t.type === 'number' && t.text === '42')).toBe(true)
    expect(lines[3]!.some(t => t.type === 'function' && t.text === 'greet')).toBe(true)
    expect(lines[3]!.some(t => t.type === 'string' && t.text.includes('Привіт'))).toBe(true)
  })

  it('tokenizes JSON keys distinctly from string values and booleans', () => {
    const lines = highlightCode('{"name": "Київ", "active": true, "count": -3.5}', 'json')
    expect(lines[0]!.find(t => t.text === '"name"')?.type).toBe('property')
    expect(lines[0]!.find(t => t.text === '"Київ"')?.type).toBe('string')
    expect(lines[0]!.find(t => t.text === 'true')?.type).toBe('boolean')
    expect(lines[0]!.find(t => t.text === '-3.5')?.type).toBe('number')
  })

  it('keeps untrusted HTML/script payloads as plain token text without stripping characters', () => {
    const payload = '<script>alert("xss")</script><img src=x onerror="alert(1)">'
    const lines = highlightCode(payload, 'html')
    const joined = lines.map(l => l.map(t => t.text).join('')).join('\n')
    expect(joined).toBe(payload)
    expect(lines[0]!.some(t => t.type === 'tag' && t.text === 'script')).toBe(true)
    expect(lines[0]!.some(t => t.type === 'attribute' && t.text === 'onerror')).toBe(true)
  })

  it('tokenizes CSS, Python, Bash, SQL, YAML, and Markdown without losing text', () => {
    const samples: [string, string][] = [
      ['css', '@layer components { .box { --um-x: 1rem; color: #fff; } }'],
      ['py', '# comment\ndef run(x):\n    return """hello\nworld"""'],
      ['bash', 'export PATH="$HOME/bin"\ngit status --short # check'],
      ['sql', "SELECT id, COUNT(*) FROM users WHERE active = TRUE -- all"],
      ['yaml', 'name: umstack\nenabled: true\ncount: 5\n# note'],
      ['md', '# Title\n- item\n> quote'],
    ]
    for (const [lang, src] of samples) {
      const lines = highlightCode(src, lang)
      const reconstructed = lines.map(l => l.map(t => t.text).join('')).join('\n')
      expect(reconstructed).toBe(src)
      expect(lines.flat().some(t => t.type !== 'plain')).toBe(true)
    }
  })

  it('handles empty input, CRLF line endings, and maxLength fallback', () => {
    expect(highlightCode('', 'ts')).toEqual([[]])
    expect(highlightCode('const a = 1\r\nconst b = 2', 'js')).toHaveLength(2)
    const fallback = highlightCode('const x = 1', 'js', { maxLength: 5 })
    expect(fallback).toEqual([[{ type: 'plain', text: 'const x = 1' }]])
  })
})
