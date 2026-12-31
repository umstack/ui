import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { pathToFileURL } from 'node:url'
import { checkCsp, findCspProblems } from '../check-csp.mjs'

const kinds = (path, source) => findCspProblems(path, source).map(problem => problem.kind)

test('the library matches its list of known style attributes and turns no string into HTML or code', async () => {
  const report = await checkCsp(new URL('../../', import.meta.url))
  assert.ok(report.checked > 300, `only ${report.checked} files were scanned`)
  assert.deepEqual(report.failures, [])
})

test('never allows a string that becomes HTML, code or a <style> element', () => {
  for (const [path, source] of [
    ['web/a.ts', 'node.innerHTML = "<svg/>"'],
    ['web/a.ts', 'node.innerHTML += "<svg/>"'],
    ['web/a.ts', 'node.outerHTML="<div></div>"'],
    ['web/a.ts', 'node.insertAdjacentHTML("beforeend", html)'],
    ['web/a.ts', 'node.setHTMLUnsafe(html)'],
    ['web/a.ts', 'new DOMParser().parseFromString(html, "text/html")'],
    ['web/a.ts', 'range.createContextualFragment(html)'],
    ['web/a.ts', 'document.write("<p>x</p>")'],
    ['web/a.ts', 'document.writeln("<p>x</p>")'],
    ['web/a.ts', 'frame.srcdoc = html'],
    ['web/a.ts', 'frame.setAttribute("srcdoc", html)'],
    ['web/a.ts', 'eval("1+1")'],
    ['web/a.ts', 'new Function("return 1")'],
    ['web/a.ts', 'document.createElement("style")'],
    ['react/a.tsx', '<div dangerouslySetInnerHTML={{ __html: html }} />'],
    ['react/a.tsx', '<style>{css}</style>'],
    ['solid/a.tsx', '<div innerHTML={html} />'],
    ['vue/A.vue', '<div v-html="content"></div>'],
    ['svelte/A.svelte', '<div>{@html content}</div>'],
    ['vue/A.vue', '<div v-html="server?.html"></div>'],
    ['vue/A.vue', 'const content = { innerHTML: html }'],
    ['svelte/A.svelte', '<div>{@html server.html}</div>'],
    ['react/a.tsx', 'const content = { role: "group", dangerouslySetInnerHTML: { __html: html } }'],
    ['angular/a.component.ts', 'this.renderer.setProperty(this.root().nativeElement, "innerHTML", html)'],
    ['angular/a.component.ts', '<div [innerHTML]="content"></div>'],
    ['angular/a.component.ts', '<iframe [srcdoc]="content"></iframe>'],
    ['angular/a.component.ts', '@Component({ selector: "a", styles: ":host { color: red }" })'],
  ]) assert.deepEqual(kinds(path, source), ['unsafe'], source)
})

test('separates a style that is blocked in the browser from one that is blocked only in server HTML', () => {
  for (const [path, source, kind] of [
    ['web/a.ts', 'el.setAttribute("style", "color:red")', 'style-browser'],
    ['angular/a.component.ts', "@Component({ selector: 'a', host: { style: 'display: contents' } })", 'style-browser'],
    ['angular/a.component.ts', '<div style="color: red">Hi</div>', 'style-browser'],
    ['angular/a.component.ts', '<div [attr.style]="style()">Hi</div>', 'style-browser'],
    ['angular/a.component.ts', '<div [style.left]="x">Hi</div>', 'style-server'],
    ['angular/a.component.ts', '<div [style]="x">Hi</div>', 'style-server'],
    ['angular/a.component.ts', '<div [ngStyle]="x">Hi</div>', 'style-server'],
    ['angular/a.component.ts', "@Component({ host: { '[style.--level]': 'level()' } })", 'style-server'],
    ['angular/a.component.ts', "@HostBinding('style.width') width = 1", 'style-server'],
    ['remix/a.tsx', '<div style={`--size: ${size}`} />', 'style-browser'],
    ['remix/a.tsx', '<div style={off ? undefined : `--size: ${size}`} />', 'style-browser'],
    ['remix/a.tsx', '<div style="color: red" />', 'style-browser'],
    ['remix/a.tsx', "<div style={{ '--size': size }} />", 'style-server'],
    ['remix/a.tsx', "<div style={off ? undefined : { '--size': size }} />", 'style-server'],
    ['react/a.tsx', '<div style={{ color: "red" }} />', 'style-server'],
    ['react/a.tsx', '<div\n  style={style}\n/>', 'style-server'],
    ['vue/A.vue', '<div :style="box">Hi</div>', 'style-server'],
    ['vue/A.vue', '<div v-bind:style="box">Hi</div>', 'style-server'],
    ['svelte/A.svelte', '<div style:color={color}>Hi</div>', 'style-server'],
    ['svelte/A.svelte', '<div style:color>Hi</div>', 'style-server'],
    ['svelte/A.svelte', '<div style="color: {color}">Hi</div>', 'style-server'],
  ]) assert.deepEqual(kinds(path, source), [kind], source)
})

test('ignores what a strict policy allows', () => {
  for (const [path, source] of [
    ['web/a.ts', 'el.style.width = "1px"; el.style.setProperty("--x", "1"); el.style.cssText = "top: 0"'],
    ['web/a.ts', 'if (el.innerHTML === "") el.textContent = text'],
    ['core/a.ts', 'const style = getComputedStyle(node)'],
    ['react/a.tsx', 'const style = width ? { width } : undefined'],
    ['react/a.tsx', 'type Props = Omit<HTMLAttributes<HTMLElement>, "dangerouslySetInnerHTML" | "style">'],
    ['angular/a.component.ts', 'readonly style = input<string>()'],
    ['react/a.tsx', 'new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" })'],
    ['svelte/A.svelte', '<style>.a { color: red }</style>'],
    ['web/a.ts', '/* el.innerHTML = "<p>ignored</p>" */'],
    ['react/a.tsx', '// <div style="color:red">comment</div>'],
    ['vue/A.vue', '<!-- <div v-html="x"></div> -->'],
  ]) assert.deepEqual(kinds(path, source), [], source)
})

test('accepts a line explained by a csp: comment, but not the lines after it', () => {
  const source = '// csp: only runs in tests\n<div style={{ color }}></div>\n<span style={{ color }}></span>'
  assert.deepEqual(findCspProblems('react/a.tsx', source).map(problem => problem.line), [3])
})

test('fails for a new style attribute, a removed one, a missing reason and a missing file', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'check-csp-'))
  t.after(() => rm(directory, { recursive: true }))
  const file = join(directory, 'packages/react/src/box.tsx')
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, '<div style={{ width }} />\n<div style={{ height }} />\n')
  const path = 'packages/react/src/box.tsx'
  const failures = async exceptions => (await checkCsp(pathToFileURL(`${directory}/`), { exceptions })).failures

  assert.deepEqual(await failures({ [path]: { server: 2, reason: 'Sizes.' } }), [])
  assert.equal((await failures({})).length, 2)
  assert.match((await failures({ [path]: { server: 1, reason: 'Sizes.' } }))[0], /box\.tsx:1: .*\(2 found, 1 known\)/)
  assert.match((await failures({ [path]: { server: 3, reason: 'Sizes.' } }))[0], /only 2 of 3 .*lower the number/)
  // The same number of another kind is not the same exception.
  assert.equal((await failures({ [path]: { browser: 2, reason: 'Sizes.' } })).length, 3)
  assert.match((await failures({ [path]: { server: 2, reason: '' } }))[0], /needs a reason/)
  assert.match((await failures({ [path]: { server: 2, reason: 'Sizes.' }, 'packages/gone.tsx': { server: 1, reason: 'x' } }))[0], /gone\.tsx: .*not found/)
})
