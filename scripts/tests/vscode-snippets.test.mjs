import assert from 'node:assert/strict'
import { test } from 'node:test'
import { collectWorkspaceCatalog } from '../component-catalog-source.mjs'
import { buildVsCodeSnippets } from '../vscode-snippets.mjs'
import { checkReactTypes } from './support/check-types.mjs'

const catalog = collectWorkspaceCatalog()
const snippets = buildVsCodeSnippets(catalog)

/** What the editor inserts when a person accepts every default, with choice number `choice`. */
function expand({ body }, choice = 0) {
  return body.join('\n')
    .replace(/\$\{\d+\|([^|]*)\|\}/g, (_, values) => values.split(',')[choice % values.split(',').length])
    .replace(/\$\{\d+:((?:[^{}]|\{[^{}]*\})*)\}/g, '$1')
    .replace(/\$\{\d+\}|\$\d+/g, '')
}

test('every component has a snippet in each language whose adapter exports that name', () => {
  const languages = [
    ['', 'typescriptreact,javascriptreact', ['react', 'remix', 'solid']],
    [' (Vue)', 'vue', ['vue']],
    [' (Svelte)', 'svelte', ['svelte']],
  ]
  for (const [label, scope, adapters] of languages) {
    for (const name of new Set(adapters.flatMap(adapter => catalog.adapters[adapter]))) {
      const snippet = snippets[`umstack: ${name}${label}`]
      assert.equal(snippet?.scope, scope, `${name}${label}`)
      assert.ok(snippet.body.join('\n').includes(`<${name}`))
    }
  }
  // Only the elements of @umstack/web and @umstack/angular use this spelling.
  assert.equal(snippets['umstack: InputOtp'], undefined)
  for (const tag of Object.keys(catalog.webTags)) assert.ok(snippets[`umstack Web: <${tag}>`]?.body.join('').includes(`<${tag}`))
})

test('a new component gets snippets without a change to the generator', () => {
  const extended = buildVsCodeSnippets({
    ...catalog,
    components: [...catalog.components, 'QuantumSlider'],
    adapters: { ...catalog.adapters, react: [...catalog.adapters.react, 'QuantumSlider'] },
    webTags: { ...catalog.webTags, 'um-quantum-slider': 'QuantumSlider' },
  })
  assert.deepEqual(extended['umstack: QuantumSlider'].prefix, ['um-quantum-slider', 'umQuantumSlider'])
  assert.equal(extended['umstack: QuantumSlider (Vue)'], undefined)
  assert.ok(extended['umstack Web: <um-quantum-slider>'])
})

test('the detailed JSX snippets compile against @umstack/react with every choice', () => {
  const detailed = Object.entries(snippets).filter(([key, snippet]) => {
    const name = key.slice('umstack: '.length)
    return catalog.adapters.react.includes(name) && snippet.description !== `umstack ${name} component`
  })
  assert.ok(detailed.length > 10)
  const files = {}
  for (const [key, snippet] of detailed) {
    for (let choice = 0; choice < 7; choice++) {
      const code = expand(snippet, choice)
      const names = new Set([...code.matchAll(/<([A-Z]\w*)/g)].map(match => match[1]))
      files[`${key.slice('umstack: '.length)}-${choice}.tsx`] = [
        `import { ${[...names].join(', ')} } from '@umstack/react'`,
        'declare const open: boolean, setOpen: (open: boolean) => void',
        `export const example = ${code}`,
        'void [open, setOpen]',
      ].join('\n')
    }
  }
  assert.equal(checkReactTypes(files), '')
})

test('Vue and Svelte snippets use their own binding syntax', () => {
  for (const name of ['Modal', 'AlertDialog', 'Drawer']) {
    assert.match(expand(snippets[`umstack: ${name} (Vue)`]), /v-model:open="open"/)
    assert.match(expand(snippets[`umstack: ${name} (Svelte)`]), /bind:open=\{open\}/)
  }
  for (const [name, snippet] of Object.entries(snippets)) {
    if (snippet.scope === 'vue') assert.doesNotMatch(expand(snippet), /=\{/, name)
  }
})

test('the token snippet only offers tokens that exist', () => {
  const tokens = /\|(.*)\|/.exec(snippets['umstack CSS: Design token var()'].body[0])[1].split(',')
  assert.ok(tokens.length > 10)
  for (const token of tokens) assert.ok(catalog.themeTokens.includes(token), token)
})
