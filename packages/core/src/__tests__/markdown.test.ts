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

    let depth = 0
    let blocks = parseMarkdown('> '.repeat(40) + 'deep', { maxDepth: 4 }).blocks
    while (blocks[0]?.type === 'blockquote') {
      depth++
      blocks = blocks[0].children
    }
    expect(depth).toBe(4)
    expect(collectInlines(blocks)).toEqual([{ type: 'text', value: `${'> '.repeat(36)}deep` }])
  })

  it('never links to a dangerous address, whatever way the address is written', () => {
    const js = 'javascript:alert(1)'
    const addresses = [
      js, 'JAVASCRIPT:alert(1)', 'javascript\\:alert(1)', 'java\\script:alert(1)', 'javascript&#58;alert(1)', 'javascript&#x3a;alert(1)',
      'javascript&#0000058;alert(1)', '&#106&#97vascript:alert(1)', 'javascript&colon;alert(1)', '&Tab;javascript:alert(1)', 'java&NewLine;script:alert(1)',
      'java&#13;script:alert(1)', '&#1;javascript:alert(1)', '&#8203;javascript:alert(1)', '\u00a0javascript:alert(1)', '\ufeffjavascript:alert(1)',
      'vbscript:x', 'data:text/html,x', 'file:///etc/passwd', 'blob:https://a.b/c', 'view-source:https://a.b', '//evil.example', '/\\evil.example', '\\\\evil.example', '&#47;/evil.example', '/&#x2f;evil.example',
    ]
    for (const address of addresses) {
      const forms = [
        `[a](${address})`, `[a](<${address}>)`, `[a](${address} "title")`, `[a]\n\n[a]: ${address}`, `[a]\n\n[a]: <${address}>`, `[b][a]\n\n[a]:\n${address}`, `<${address}>`,
        `![a](${address})`, `![a](<${address}>)`, `![a]\n\n[a]: ${address}`, `[![a](${address})](${address})`, `[[a](${address})](${address})`, `| a |\n| - |\n| [a](${address}) |`, `> - # [a](${address})`,
      ]
      for (const markdown of forms) {
        for (const node of collectInlines(parseMarkdown(markdown).blocks)) {
          const url = node.type === 'link' ? node.href : node.type === 'image' ? node.src : undefined
          if (url === undefined) continue
          const resolved = new URL(url, 'https://site.example/page')
          expect(resolved.origin, `${markdown} gave ${url}`).toBe('https://site.example')
          expect(resolved.protocol).toBe('https:')
        }
      }
    }
  })

  it('keeps every heading id unique', () => {
    const { blocks } = parseMarkdown('# A\n# A\n# A 2\n# A\n# !!!\n# ???')
    expect(blocks.map(block => block.type === 'heading' && block.id)).toEqual(['a', 'a-2', 'a-2-2', 'a-3', 'section', 'section-2'])
  })

  it('knows a tight list from a loose one', () => {
    const tightness = (markdown: string) => parseMarkdown(markdown).blocks.map(block => block.type === 'list' && block.tight)
    expect(tightness('- a\n- b')).toEqual([true])
    expect(tightness('- a\n\n- b')).toEqual([false])
  })

  it('reads tables with escaped pipes, missing cells, and extra cells', () => {
    const table = parseMarkdown('| A | B |\n| - | :-: |\n| a \\| b | `c \\| d` |\n| one |\n| 1 | 2 | 3 |\ntext').blocks[0]!
    if (table.type !== 'table') throw new Error('Not a table')
    expect(table.align).toEqual([null, 'center'])
    expect(table.rows).toEqual([
      [[{ type: 'text', value: 'a | b' }], [{ type: 'code', value: 'c | d' }]],
      [[{ type: 'text', value: 'one' }]],
      [[{ type: 'text', value: '1' }], [{ type: 'text', value: '2' }]],
      [[{ type: 'text', value: 'text' }]],
    ])
  })

  // Each of these took quadratic time or worse in a parser that looks ahead without a limit.
  it('stays fast on hostile text', () => {
    const size = 200_000
    const fill = (part: string) => part.repeat(Math.ceil(size / part.length)).slice(0, size)
    const hostile = {
      brackets: fill('['), images: fill('!['), 'nested links': fill('[a]('), 'closed links in open brackets': fill('[').slice(size / 2) + fill('[a](b) ').slice(size / 2),
      stars: fill('*a '), 'double stars': fill('**a '), 'mixed markers': fill('*_'), underscores: fill('_a '), tildes: fill('~~a '), 'closing stars': fill('a* '),
      backticks: Array.from({ length: 600 }, (_, index) => '`'.repeat(index + 1)).join(' '), 'open code': fill('`a'), angles: fill('<a:b '), emails: fill('<a@a.a'),
      'heading spaces': `# a${' '.repeat(size)}b`, 'heading marks': fill('# '), 'inner spaces': `a${' '.repeat(size)}b`, 'nearly a rule': `${fill('* * ')}a`,
      'backtick fence': `${fill('`')} \``, 'pairs around open markers': fill('_a ').slice(size / 2) + fill('*x a**b* ').slice(size / 2),
      'text, then definitions': fill('x\n\n').slice(size / 2) + fill('[a]: b\n\n').slice(size / 2),
      quotes: fill('>'), lists: fill('- '), 'indented lists': Array.from({ length: 600 }, (_, index) => `${' '.repeat(index)}- a`).join('\n'),
      titles: fill('[a](b "'), definitions: fill('[a]: b\n'), 'open definitions': fill('[a]: b "x\n'), 'same headings': fill('# a\n'),
      'long definition used often': `[a]: ${'x'.repeat(size / 2)}\n\n${fill('[a] ').slice(size / 2)}`,
      'wide table with short rows': `|${'a|'.repeat(size / 8)}\n|${'-|'.repeat(size / 8)}\n${fill('|x|\n').slice(size / 2)}`,
    }
    for (const [name, markdown] of Object.entries(hostile)) {
      const start = performance.now()
      const { blocks, truncated } = parseMarkdown(markdown)
      expect(performance.now() - start, `${name} took too long`).toBeLessThan(2000)
      expect(truncated).toBe(false)
      const length = JSON.stringify(blocks).length
      expect(length, `${name} grew too much`).toBeLessThan(size * 40)
    }
  })
})
