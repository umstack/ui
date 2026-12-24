import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { once } from 'node:events'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { Worker } from 'node:worker_threads'
import {
  isAlreadyPublishedError,
  isPreviouslyStagedError,
  parseStageId,
  publishTarballDirectory,
} from '../publish-tarballs.mjs'

// Real pnpm uploads to a fake npm on localhost through the trusted-publishing token exchange.

const version = '0.2.0'
const names = ['@umstack/core', '@umstack/react', '@umstack/web']
const existing = Object.fromEntries(names.map(name => [name, ['0.1.0']]))
const ciVariables = ['GITHUB_ACTIONS', 'ACTIONS_ID_TOKEN_REQUEST_URL', 'ACTIONS_ID_TOKEN_REQUEST_TOKEN', 'NPM_CONFIG_PROVENANCE']
const savedEnv = Object.fromEntries(ciVariables.map(key => [key, process.env[key]]))
let root
let tarballs

before(async () => {
  root = await mkdtemp(join(tmpdir(), 'umstack-staging-test-'))
  tarballs = join(root, 'tarballs')
  await mkdir(tarballs)
  for (const name of names) {
    const source = join(root, name, 'package')
    await mkdir(source, { recursive: true })
    const dependencies = name === '@umstack/core' ? {} : { '@umstack/core': version }
    await writeFile(join(source, 'package.json'), JSON.stringify({ name, version, license: 'MIT', dependencies }))
    await writeFile(join(source, 'README.md'), name)
    await writeFile(join(source, 'LICENSE'), 'MIT')
    const file = join(tarballs, `${name.slice(1).replace('/', '-')}-${version}.tgz`)
    assert.equal(spawnSync('tar', ['-czf', file, '-C', join(root, name), 'package']).status, 0)
  }
})

after(async () => {
  for (const [key, value] of Object.entries(savedEnv)) {
    if (value === undefined) delete process.env[key]
    else process.env[key] = value
  }
  await rm(root, { recursive: true, force: true })
})

async function startFakeNpm(t, state) {
  const worker = new Worker(new URL('./support/fake-npm-registry.mjs', import.meta.url), { workerData: state })
  t.after(() => worker.terminate())
  const [{ port }] = await once(worker, 'message')
  const registryUrl = `http://127.0.0.1:${port}`
  process.env.GITHUB_ACTIONS = 'true'
  process.env.ACTIONS_ID_TOKEN_REQUEST_URL = `${registryUrl}/github-id-token?fake=1`
  process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN = 'fake-request-token'
  process.env.NPM_CONFIG_PROVENANCE = 'false'
  const ask = async message => {
    worker.postMessage(message)
    return (await once(worker, 'message'))[0]
  }
  const summaryPath = join(root, `summary-${port}.md`)
  return {
    ask,
    publish: options => publishTarballDirectory({
      dir: tarballs, registryUrl, access: 'public', localhostOnly: true, summaryPath, ...options,
    }),
    summary: () => readFile(summaryPath, 'utf8'),
  }
}

const keys = list => list.map(item => item.name).sort()

test('staging uploads every package without publishing it and tells the approver what to run', async t => {
  const npm = await startFakeNpm(t, { published: existing })
  const results = await npm.publish({ stage: true })

  assert.deepEqual(results.staged.map(item => item.name), names)
  assert.deepEqual(results.published, [])
  const { uploads, staged } = await npm.ask({ type: 'state' })
  assert.equal(staged.length, 3)
  assert.ok(uploads.every(upload => upload.stage))
  assert.equal(uploads[0].authorization, 'Bearer trusted-@umstack/core')

  const summary = await npm.summary()
  const ids = results.staged.map(item => item.stageId)
  assert.ok(summary.includes(`pnpm stage approve ${ids.join(' ')}`), summary)
  for (const { shasum } of results.staged) assert.ok(summary.includes(shasum))
})

test('a re-run after a partial approval skips live packages and leaves pending ones alone', async t => {
  const npm = await startFakeNpm(t, { published: existing })
  await npm.publish({ stage: true })
  await npm.ask({ type: 'approve', name: '@umstack/core', version })
  const rerun = await npm.publish({ stage: true })

  assert.deepEqual(keys(rerun.skipped), ['@umstack/core'])
  assert.deepEqual(keys(rerun.alreadyStaged), ['@umstack/react', '@umstack/web'])
  assert.deepEqual(rerun.staged, [])
  assert.match(await npm.summary(), /pnpm stage list/)
})

test('an interrupted run still reports its stage ids, and the re-run stages only the rest', async t => {
  const npm = await startFakeNpm(t, { published: existing, failStaging: [`@umstack/react@${version}`] })
  await assert.rejects(npm.publish({ stage: true }), /Failed to stage @umstack\/react@0\.2\.0/)
  const summary = await npm.summary()
  assert.match(summary, /00000000-0000-4000-8000-000000000001/)
  assert.match(summary, /@umstack\/react.*failed/)
  assert.match(summary, /Do not approve anything yet/)
  assert.doesNotMatch(summary, /pnpm stage approve/)

  await npm.ask({ type: 'allow-staging' })
  const rerun = await npm.publish({ stage: true })
  assert.deepEqual(keys(rerun.alreadyStaged), ['@umstack/core'])
  assert.deepEqual(keys(rerun.staged), ['@umstack/react', '@umstack/web'])
})

test('trusted publishing refuses the whole release when a package was never created on npm', async t => {
  const npm = await startFakeNpm(t, { published: { '@umstack/core': ['0.1.0'], '@umstack/web': ['0.1.0'] } })
  await assert.rejects(npm.publish({ stage: true }), /@umstack\/react.*docs\/publishing\.md/s)
  assert.deepEqual((await npm.ask({ type: 'state' })).uploads, [])
})

test('direct publishing goes live at once and accepts a version npm is still processing', async t => {
  const npm = await startFakeNpm(t, { published: existing, staged: [`@umstack/core@${version}`] })
  const results = await npm.publish({ tag: 'nightly' })
  assert.deepEqual(keys(results.processing), ['@umstack/core'])
  assert.deepEqual(keys(results.published), ['@umstack/react', '@umstack/web'])
  assert.ok((await npm.ask({ type: 'state' })).uploads.every(upload => !upload.stage))
})

test('npm conflict messages are recognized when pnpm wraps them in its error box', () => {
  const box = lines => `Error: ERR_PNPM_FAILED_TO_PUBLISH\n\n  × ${lines.join('\n  │ ')}\n`
  assert.equal(isPreviouslyStagedError(box(['(status 409 Conflict) Cannot publish over', 'previously staged version "0.2.0".'])), true)
  assert.equal(isAlreadyPublishedError(box(['403 You cannot publish over the previously', 'published versions: 0.2.0.'])), true)
  // npm also answers 409 to concurrent writes; that upload was not accepted.
  assert.equal(isPreviouslyStagedError('(status 409 Conflict) Failed to save packument.'), false)
  assert.equal(parseStageId('{"@umstack/core":{"stageId":"8ed576e9-d980-4ebe-80eb-71419235bfb5"}}'), '8ed576e9-d980-4ebe-80eb-71419235bfb5')
  assert.equal(parseStageId('{}'), undefined)
})
