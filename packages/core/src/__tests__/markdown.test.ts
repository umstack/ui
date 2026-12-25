// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { parseMarkdown, sanitizeMarkdownUrl } from '../markdown.js'
import type { MarkdownBlock, MarkdownInline } from '../markdown.js'

function collectInlines(blocks: readonly MarkdownBlock[]): MarkdownInline[] {
  const out: MarkdownInline[] = []
  const walkInline = (nodes: readonly MarkdownInline[]) => {
    for (const node of nodes) {
      out.push(node)
      if ('children' in node) walkInline(node.children)
    }
  }
  const walkBlocks = (list: readonly MarkdownBlock[]) => {
    for (const block of list) {
      if (block.type === 'heading' || block.type === 'paragraph') walkInline(block.children)
      else if (block.type === 'blockquote') walkBlocks(block.children)
      else if (block.type === 'list') block.items.forEach(item => walkBlocks(item.blocks))
      else if (block.type === 'table') {
        block.header.forEach(walkInline)
        block.rows.forEach(row => row.forEach(walkInline))
      }
    }
  }
  walkBlocks(blocks)
  return out
}

describe('sanitizeMarkdownUrl', () => {
  it('allows safe http, https, mailto, tel, and relative links', () => {
    expect(sanitizeMarkdownUrl('https://umstack.dev/docs')).toEqual({ href: 'https://umstack.dev/docs', external: true })
    expect(sanitizeMarkdownUrl('http://example.org')).toEqual({ href: 'http://example.org', external: true })
    expect(sanitizeMarkdownUrl('mailto:info@umstack.dev')).toEqual({ href: 'mailto:info@umstack.dev', external: false })
    expect(sanitizeMarkdownUrl('tel:+380441234567')).toEqual({ href: 'tel:+380441234567', external: false })
    expect(sanitizeMarkdownUrl('/docs/guide')).toEqual({ href: '/docs/guide', external: false })
    expect(sanitizeMarkdownUrl('#section-1')).toEqual({ href: '#section-1', external: false })
    expect(sanitizeMarkdownUrl('./local.md')).toEqual({ href: './local.md', external: false })
  })

  it('rejects javascript, vbscript, data, file, protocol-relative, and obfuscated schemes', () => {
    const dangerous = [
      'javascript:alert(1)',
      'JavaScript:alert(1)',
      '  javascript:alert(1)',
      'java\tscript:alert(1)',
      'java\nscript:alert(1)',
      'java\u0000script:alert(1)',
      '&#106;avascript:alert(1)',
      '&#x6A;avascript:alert(1)',
      'java&#x09;script:alert(1)',
      'javascript&colon;alert(1)',
      'vbscript:msgbox(1)',
      'data:text/html,<script>alert(1)</script>',
      'data:image/svg+xml,<svg onload=alert(1)>',
      'file:///etc/passwd',
      'blob:https://example.com/123',
      '//evil.example/phish',
      '/\\evil.example',
      '\\\\evil.example',
    ]
    for (const url of dangerous) {
      expect(sanitizeMarkdownUrl(url), `link should reject ${url}`).toBeUndefined()
      expect(sanitizeMarkdownUrl(url, { kind: 'image' }), `image should reject ${url}`).toBeUndefined()
    }
  })

  it('blocks mailto/tel on images and when disabled on links', () => {
    expect(sanitizeMarkdownUrl('mailto:a@b.c', { kind: 'image' })).toBeUndefined()
    expect(sanitizeMarkdownUrl('mailto:a@b.c', { allowMailto: false })).toBeUndefined()
    expect(sanitizeMarkdownUrl('tel:123', { allowTel: false })).toBeUndefined()
  })
})

describe('parseMarkdown', () => {
  it('parses headings, formatting, lists, task items, blockquotes, tables, and fenced code', () => {
    const md = [
      '# Документація umstack',
      '',
      'Параграф із **жирним**, *курсивом*, ~~закресленим~~, `кодом` та [посиланням](https://umstack.dev "Docs").',
      '',
      '- [x] Готово',
      '- [ ] У процесі',
      '',
      '> Цитата',
      '',
      '| Мова | Статус |',
      '| :--- | ---: |',
      '| UA | 100% |',
      '',
      '```ts',
      'const ok = true',
      '```',
      '',
      '---',
    ].join('\n')

    const doc = parseMarkdown(md)
    expect(doc.truncated).toBe(false)
    expect(doc.blocks.map(b => b.type)).toEqual(['heading', 'paragraph', 'list', 'blockquote', 'table', 'code', 'hr'])
    const heading = doc.blocks[0]!
    expect(heading.type === 'heading' && heading.id).toBe('документація-umstack')
    const list = doc.blocks[2]!
    expect(list.type === 'list' && list.items.map(i => i.checked)).toEqual([true, false])
    const table = doc.blocks[4]!
    expect(table.type === 'table' && table.align).toEqual(['left', 'right'])
    const code = doc.blocks[5]!
    expect(code).toEqual({ type: 'code', language: 'ts', code: 'const ok = true' })
  })

  it('treats raw HTML, script tags, and event attributes strictly as plain text', () => {
    const hostile = [
      '<script>alert(1)</script>',
      '<img src="x" onerror="alert(1)">',
      '<svg onload="alert(1)"></svg>',
      '<a href="javascript:alert(1)" onclick="alert(1)">Click</a>',
    ].join('\n\n')
    const doc = parseMarkdown(hostile)
    const inlines = collectInlines(doc.blocks)
    expect(inlines.some(n => n.type === 'link' || n.type === 'image')).toBe(false)
    expect(inlines.every(n => n.type === 'text')).toBe(true)
    const combined = inlines.map(n => (n.type === 'text' ? n.value : '')).join('\n')
    expect(combined).toContain('<script>alert(1)</script>')
    expect(combined).toContain('onerror="alert(1)"')
  })

  it('downgrades unsafe Markdown links and images to plain text while keeping safe ones', () => {
    const md = [
      '[Bad JS](javascript:alert(1))',
      '[Obfuscated](java&#x09;script:alert(1))',
      '<javascript:alert(1)>',
      '![Bad SVG](data:image/svg+xml,<svg onload=alert(1)>)',
      '[Safe](https://example.com/a(b))',
      '![Safe img](/avatar.svg)',
    ].join('\n\n')
    const doc = parseMarkdown(md)
    const inlines = collectInlines(doc.blocks)
    const links = inlines.filter(n => n.type === 'link')
    const images = inlines.filter(n => n.type === 'image')
    expect(links).toHaveLength(1)
    expect(links[0]!.href).toBe('https://example.com/a(b)')
    expect(images).toHaveLength(1)
    expect(images[0]!.src).toBe('/avatar.svg')
  })

  it('respects maxLength and maxDepth limits on untrusted input', () => {
    const oversized = parseMarkdown('a'.repeat(100), { maxLength: 50 })
    expect(oversized.truncated).toBe(true)
    expect(oversized.blocks).toEqual([])

    const deep = parseMarkdown('> '.repeat(40) + 'deep', { maxDepth: 4 })
    expect(deep.truncated).toBe(false)
    expect(deep.blocks.length).toBeGreaterThan(0)
  })
})
