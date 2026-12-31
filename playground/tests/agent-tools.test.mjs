import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { installPage } from './support/page-dom.mjs'
import './support/source-modules.mjs'

installPage('<!doctype html><html lang="en"><body><main></main></body></html>', 'http://localhost:3000/#agent-tools')

const { renderAgentTools } = await import('../src/views/agent-tools.ts')
const { setLocale } = await import('../src/i18n.ts')
const main = document.querySelector('main')
let dispose

afterEach(async () => {
  dispose?.()
  dispose = undefined
  main.replaceChildren()
  await setLocale('en')
})

test('agent tools page runs live component finder and code rule checker', () => {
  dispose = renderAgentTools(main)

  // Default finder query: "choose many from 500" -> MultiAutocomplete first
  const topMatch = main.querySelector('.agent-tools__match-title')
  assert.equal(topMatch.textContent, 'MultiAutocomplete')
  assert.equal(topMatch.getAttribute('href'), '#multi-autocomplete')

  // Update finder query to a Ukrainian destructive confirmation need
  const finderInput = main.querySelector('#agent-finder-input')
  finderInput.value = 'підтвердити видалення запису'
  finderInput.dispatchEvent(new window.Event('input', { bubbles: true }))
  assert.equal(main.querySelector('.agent-tools__match-title').textContent, 'AlertDialog')

  // Default bad React snippet reports errors
  const banner = main.querySelector('.agent-tools__banner')
  assert.equal(banner.dataset.state, 'error')
  const ruleNames = [...main.querySelectorAll('.agent-tools__issue code')].map(el => el.textContent)
  assert.ok(ruleNames.includes('invalid-prop-value'))
  assert.ok(ruleNames.includes('button-accessible-name'))
  assert.ok(ruleNames.includes('dialog-open-change'))

  // Clicking "Show a correct example" clears all errors
  const loadGood = [...main.querySelectorAll('button')].find(btn => btn.textContent === 'Show a correct example')
  loadGood.click()
  assert.equal(banner.dataset.state, 'ok')

  // Switching framework to remix loads Remix broken sample and flags no-react-in-remix + remix-setup-prop
  const fwSelect = main.querySelector('#agent-checker-framework')
  fwSelect.value = 'remix'
  fwSelect.dispatchEvent(new window.Event('change', { bubbles: true }))
  const remixRules = [...main.querySelectorAll('.agent-tools__issue code')].map(el => el.textContent)
  assert.ok(remixRules.includes('no-react-in-remix'))
  assert.ok(remixRules.includes('remix-setup-prop'))
})

test('agent tools page lists all seven consumer skills, ten eval tasks, and supports Ukrainian', async () => {
  await setLocale('uk')
  dispose = renderAgentTools(main)

  assert.equal(main.querySelector('h1').textContent, 'Інструменти для агентів')
  const skills = [...main.querySelectorAll('.agent-tools__skill-name')].map(el => el.textContent)
  assert.equal(skills.length, 7)
  assert.ok(skills.includes('umstack-react'))
  assert.ok(skills.includes('umstack-vue'))
  assert.ok(skills.includes('umstack-svelte'))
  assert.ok(skills.includes('umstack-angular'))

  assert.match(main.querySelector('.agent-tools__match-desc').textContent, /[а-яіїєґ]/i)
  assert.match(main.querySelector('.agent-tools__issue').textContent, /помилка/)

  const evalRows = main.querySelectorAll('#evals tbody tr')
  assert.equal(evalRows.length, 10)
})

test('agent tools page links only components that have a page', async () => {
  const { getBySlug } = await import('../src/registry.ts')
  dispose = renderAgentTools(main)
  const checkerFramework = main.querySelector('#agent-checker-framework')
  const seen = []
  for (const { value } of [...checkerFramework.options]) {
    checkerFramework.value = value
    checkerFramework.dispatchEvent(new window.Event('change', { bubbles: true }))
    seen.push(...main.querySelectorAll('.agent-tools__code-pill, .agent-tools__match-title'))
  }
  const finder = main.querySelector('#agent-finder-input')
  for (const need of ['footer of a modal', 'one option of a radio group', 'choose one of three plans', 'upload a file']) {
    finder.value = need
    finder.dispatchEvent(new window.Event('input', { bubbles: true }))
    seen.push(...main.querySelectorAll('.agent-tools__match-title'))
  }
  const links = seen.filter(node => node.matches('a[href^="#"]'))
  assert.ok(links.length > 0)
  assert.deepEqual(links.map(link => link.getAttribute('href').slice(1)).filter(slug => !getBySlug(slug)), [])
})
