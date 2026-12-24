import assert from 'node:assert/strict'
import { test } from 'node:test'
import './support/source-modules.mjs'

const { readSavedTheme, ThemePersistence } = await import('../src/theme-persistence.ts')

function environment({ hash = '#theme-builder', blocked = false } = {}) {
  const saved = new Map()
  const addresses = []
  const location = { hash }
  return {
    saved,
    addresses,
    location,
    history: {
      state: { scrollKey: 'k1' },
      replaceState(state, _title, url) {
        if (blocked) throw new Error('Too many calls')
        addresses.push([state, url])
        location.hash = url
      },
    },
    getStorage() {
      if (blocked) throw new Error('Storage blocked')
      return {
        getItem: key => saved.get(key) ?? null,
        setItem: (key, value) => saved.set(key, value),
        removeItem: key => saved.delete(key),
      }
    },
  }
}

test('many quick edits become one write that keeps the scroll state', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const env = environment()
  const persistence = new ThemePersistence(env)
  for (let value = 0; value < 200; value++) persistence.save(`radius-small=${value % 30}`)
  assert.deepEqual(env.addresses, [])
  t.mock.timers.tick(250)
  assert.deepEqual(env.addresses, [[{ scrollKey: 'k1' }, '#theme-builder/radius-small=19']])
  assert.equal(readSavedTheme(env), 'radius-small=19')

  persistence.save('')
  persistence.flush()
  assert.equal(env.location.hash, '#theme-builder')
  assert.equal(env.saved.size, 0)
  t.mock.timers.tick(1000)
  assert.equal(env.addresses.length, 2)
})

test('leaving the page saves a waiting edit without changing the next address', () => {
  const env = environment()
  const persistence = new ThemePersistence(env)
  persistence.save('radius-small=2')
  env.location.hash = '#button'
  persistence.flush()
  assert.equal(env.location.hash, '#button')
  assert.equal(readSavedTheme(env), 'radius-small=2')
})

test('blocked storage and history do not interrupt editing', () => {
  const env = environment({ blocked: true })
  const persistence = new ThemePersistence(env)
  persistence.save('radius-small=2')
  assert.doesNotThrow(() => persistence.flush())
  assert.equal(readSavedTheme(env), '')
})
