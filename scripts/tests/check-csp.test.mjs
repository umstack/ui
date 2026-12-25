import assert from 'node:assert/strict'
import test from 'node:test'
import { checkCsp, findCspProblems } from '../check-csp.mjs'

const problems = (source, filename = 'component.tsx') => findCspProblems(filename, source)

test('library sources contain zero unsafe HTML sinks and no undocumented inline styles', async () => {
  const report = await checkCsp(new URL('../../', import.meta.url))
  assert.ok(report.checked > 300, `only ${report.checked} files were scanned`)
  assert.deepEqual(report.unsafeHtmlFailures, [])
  assert.deepEqual(report.inlineStyleFailures, [])
  assert.deepEqual(report.staleExceptions, [])
})

test('flags unsafe HTML and Trusted Types sinks across all frameworks and DOM APIs', () => {
  const cases = [
    ['node.innerHTML = "<svg/>"', 'el.ts'],
    ['node.outerHTML = "<div></div>"', 'el.ts'],
    ['node.insertAdjacentHTML("beforeend", html)', 'el.ts'],
    ['document.write("<p>x</p>")', 'el.ts'],
    ['document.writeln("<p>x</p>")', 'el.ts'],
    ['<div dangerouslySetInnerHTML={{ __html: html }} />', 'comp.tsx'],
    ['<div v-html="content"></div>', 'Comp.vue'],
    ['<div>{@html content}</div>', 'Comp.svelte'],
    ['<div [innerHTML]="content"></div>', 'comp.component.ts'],
    ['range.createContextualFragment(html)', 'el.ts'],
    ['eval("1+1")', 'el.ts'],
    ['new Function("return 1")', 'el.ts'],
  ]
  for (const [source, file] of cases) {
    const found = problems(source, file)
    assert.equal(found.length, 1, `expected 1 unsafe-html finding for: ${source}`)
    assert.equal(found[0].kind, 'unsafe-html', source)
  }
})

test('flags inline style attributes and bindings that conflict with strict CSP', () => {
  const cases = [
    ['el.setAttribute("style", "color:red")', 'el.ts'],
    ['el.style.cssText = "display:none"', 'el.ts'],
    ['<div style="color: red">Hi</div>', 'comp.tsx'],
    ['<div style={{ color: "red" }}>Hi</div>', 'comp.tsx'],
    ['<div :style="boxStyle">Hi</div>', 'Comp.vue'],
    ['<div v-bind:style="boxStyle">Hi</div>', 'Comp.vue'],
    ['<div style:color={color}>Hi</div>', 'Comp.svelte'],
    ['<div [style.left]="x">Hi</div>', 'comp.component.ts'],
    ['@Component({ selector: "x", host: { style: "display: contents" } })', 'comp.component.ts'],
  ]
  for (const [source, file] of cases) {
    const found = problems(source, file)
    assert.equal(found.length, 1, `expected 1 inline-style-attr finding for: ${source}`)
    assert.equal(found[0].kind, 'inline-style-attr', source)
  }
})

test('ignores comments, TypeScript Omit exclusions, and safe DOM APIs', () => {
  const safeCases = [
    'export type Props = Omit<HTMLAttributes<HTMLElement>, "dangerouslySetInnerHTML">',
    'const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg")',
    'el.textContent = userInput',
    'el.className = "um-sr-only"',
    '/* el.innerHTML = "<p>ignored</p>" */',
    '// <div style="color:red">comment</div>',
    '<!-- <div v-html="x"></div> -->',
    'const fmt = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" })',
  ]
  for (const source of safeCases) {
    assert.deepEqual(problems(source), [], `unexpected finding for: ${source}`)
  }
})

test('accepts a line justified by a csp: reason comment, but not unrelated lines after it', () => {
  const source = [
    '// csp: dynamic anchor positioning until CSS attr() ships',
    '<div style={{ anchorName }}></div>',
    '<span style="color: red">unexplained</span>',
  ].join('\n')
  const found = problems(source, 'comp.tsx')
  assert.deepEqual(found.map(item => item.line), [3])
})
