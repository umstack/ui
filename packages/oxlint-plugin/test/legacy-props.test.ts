import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import type { Framework } from '../src/jsx.ts'
import { legacyProps, reactDialogAliases } from '../src/legacy-props.ts'

const packages = fileURLToPath(new URL('../../', import.meta.url))

/** Declares `Props<C>` and `Setup<C>`, the names that a component takes next to `setup` and inside it. */
const helpers = `type Input<C> = C extends (first: infer A, ...rest: any[]) => any ? A extends { props: infer P } ? P : A : never
type KeysOf<T> = T extends unknown ? keyof T : never
type Props<C> = KeysOf<Input<C>>
type Setup<C> = Input<C> extends { setup?: infer S } ? KeysOf<NonNullable<S>> : never`

/** Lists the expectations that the source types of an adapter do not meet. */
async function unmet(framework: Framework, expectations: { place: 'Props' | 'Setup'; component: string; prop: string; exists: boolean }[]) {
  const directory = await mkdtemp(join(tmpdir(), 'umstack-legacy-props-'))
  try {
    const checks = expectations.map(({ place, component, prop, exists }, index) =>
      `export const c${index}: '${prop}' extends ${place}<typeof adapter.${component}> ? true : false = ${exists}`)
    const header = `import * as adapter from ${JSON.stringify(join(packages, framework, 'src/index.ts'))}\n${helpers}\n`
    await writeFile(join(directory, 'check.ts'), header + checks.join('\n'))
    await writeFile(join(directory, 'tsconfig.json'), JSON.stringify({
      extends: join(packages, framework, 'tsconfig.json'),
      compilerOptions: {
        rootDir: '/', noEmit: true, declaration: false, emitDeclarationOnly: false, declarationDir: null, allowImportingTsExtensions: true,
        // The source of core needs no build, and its stylesheets have no types.
        noUncheckedSideEffectImports: false,
        noUnusedLocals: false,
        paths: { '@umstack/core': [join(packages, 'core/src/index.ts')], '@umstack/core/*': [join(packages, 'core/src/*')] },
      },
      include: [],
      files: ['check.ts'],
    }))
    const { stdout, error } = spawnSync(join(packages, 'cli/node_modules/.bin/tsc'), ['-p', directory, '--pretty', 'false'], { encoding: 'utf8' })
    if (error) throw error
    const firstLine = header.split('\n').length
    return stdout.split('\n').filter(line => line.includes('error TS')).map(line => {
      const failed = expectations[Number(/check\.ts\((\d+),\d+\): error TS2322/.exec(line)?.[1]) - firstLine]
      return failed ? `${failed.place} of ${failed.component}: ${failed.prop} should ${failed.exists ? '' : 'not '}exist` : line
    })
  } finally {
    await rm(directory, { recursive: true })
  }
}

for (const framework of ['react', 'remix', 'solid'] as const) {
  test(`every ${framework} component of the table has the current prop and not the old one`, async () => {
    const expectations = legacyProps
      .filter(({ frameworks }) => frameworks?.includes(framework) ?? true)
      .flatMap(({ old, current, components, remixSetup }) => components.flatMap(component => [
        { place: framework === 'remix' && remixSetup ? 'Setup' as const : 'Props' as const, component, prop: current, exists: true },
        { place: 'Props' as const, component, prop: old, exists: false },
        { place: 'Setup' as const, component, prop: old, exists: false },
      ]))
    assert.deepEqual(await unmet(framework, expectations), [])
  })
}

test('the React dialogs accept both names of an alias', async () => {
  assert.deepEqual(await unmet('react', Object.entries(reactDialogAliases).flatMap(([old, { current, components }]) =>
    components.flatMap(component => [old, current].map(prop => ({ place: 'Props' as const, component, prop, exists: true }))))), [])
})
