import assert from 'node:assert/strict'
import { chmodSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { checkReactTypes } from '../../../scripts/tests/support/check-types.mjs'
import { commit, createProject, read, run, snapshot, write } from './support/project.mjs'

const fixtures = fileURLToPath(new URL('./fixtures/codemod/', import.meta.url))

function fixture(library, state) {
  const folder = join(fixtures, library, state)
  return Object.fromEntries(readdirSync(folder).map(name => [name, readFileSync(join(folder, name), 'utf8')]))
}

/** Converts one file and returns its new text and the output. */
function convert(t, library, source) {
  const root = commit(createProject(t, { 'view.tsx': source }))
  const { status, stdout, stderr } = run(root, 'codemod', library, '--write')
  assert.equal(status, 0, stderr)
  return { text: read(root, 'view.tsx'), stdout }
}

/** Nothing in the file may change, and the output must give the reason. */
function assertKept(t, library, source, ...reasons) {
  const { text, stdout } = convert(t, library, source)
  assert.equal(text, source)
  for (const reason of reasons) assert.match(stdout, reason)
}

for (const library of ['heroui', 'react-aria']) {
  test(`${library}: previews, converts and then finds nothing more to do`, (t) => {
    const root = commit(createProject(t, fixture(library, 'before')))
    const before = snapshot(root)

    const preview = run(root, 'codemod', library)
    assert.equal(preview.status, 0, preview.stderr)
    assert.match(preview.stdout, /2 files would change/)
    assert.deepEqual(snapshot(root), before)
    run(root, 'codemod', library, '--write', '--dry-run')
    assert.deepEqual(snapshot(root), before)

    assert.equal(run(root, 'codemod', library, '--write').status, 0)
    for (const [name, content] of Object.entries(fixture(library, 'after'))) assert.equal(read(root, name), content, name)
    assert.match(run(root, 'codemod', library).stdout, /0 files would change/)
  })
}

test('the converted files compile against @umstack/react', () => {
  const files = {
    // The components that stay come from packages that are not installed here.
    'others.d.ts': ['react-aria-components', '@nextui-org/react', '@mui/material'].map(name => `declare module '${name}'`).join('\n'),
    'heroui.tsx': fixture('heroui', 'after')['everything.tsx'],
    'react-aria.tsx': fixture('react-aria', 'after')['everything.tsx'],
  }
  assert.equal(checkReactTypes(files), '')
})

test('heroui: a component stays whole when one use cannot be converted', (t) => {
  const source = `import { Button, Modal, ModalBody, ModalContent, Select, SelectItem } from '@heroui/react'

export const View = (props: object) => (
  <>
    <Button isDisabled>One</Button>
    <Button {...props} isDisabled>Two</Button>
    <Modal isOpen classNames={{ base: 'wide' }}><ModalContent><ModalBody>Text</ModalBody></ModalContent></Modal>
    <Select label="City"><SelectItem key="kyiv">Kyiv</SelectItem></Select>
  </>
)
`
  assertKept(t, 'heroui', source, /view\.tsx:6[^]*`Button` was left as it is\. Spread props/, /`Modal` was left as it is\.[^\n]*`classNames`/, /`ModalContent`/, /`Select`/, /`SelectItem`/)
})

test('heroui: leaves uses that cannot be followed', (t) => {
  assertKept(t, 'heroui', "import * as UI from '@heroui/react'\nexport const View = () => <UI.Button isDisabled>Save</UI.Button>\n", /imports all of HeroUI at once/)
  assertKept(t, 'heroui', "import { Button } from '@heroui/react'\nexport const actions = [Button]\nexport const View = () => <Button isDisabled>Save</Button>\n", /`Button` was left/)
  assertKept(t, 'heroui', "import { Button } from '@heroui/react'\nexport const View = ({ save }: { save: (event: unknown) => void }) => <Button onPress={save}>Save</Button>\n", /press event/)
  assertKept(t, 'heroui', "import { Button } from '@heroui/react'\nexport function View({ Button }: { Button: 'p' }) { return <Button>Save</Button> }\n", /`Button` was left/)
  assertKept(t, 'heroui', "export { Button } from '@heroui/react'\n", /export/)
})

test('heroui: keeps aliases, line endings, quotes and other libraries', (t) => {
  const source = `import { Button as Save } from "@heroui/react";\r\nimport { Button } from "./button";\r\n\r\n// isDisabled\r\nexport const View = () => <><Save isDisabled>Save</Save><Button isDisabled /></>;\r\n`
  assert.equal(convert(t, 'heroui', source).text, `import { Button as Save } from "@umstack/react";\r\nimport { Button } from "./button";\r\n\r\n// isDisabled\r\nexport const View = () => <><Save disabled>Save</Save><Button isDisabled /></>;\r\n`)
})

test('heroui: does not touch packages on HeroUI 3', (t) => {
  const source = "import { Button } from '@heroui/react'\nexport const View = () => <Button isDisabled>Save</Button>\n"
  const root = commit(createProject(t, {
    'old/package.json': { dependencies: { '@heroui/react': '^2.8.0' } },
    'old/view.tsx': source,
    'new/package.json': { dependencies: { '@heroui/react': '^3.0.0' } },
    'new/view.tsx': source,
  }))
  const { stdout } = run(root, 'codemod', 'heroui', '--write')
  assert.match(stdout, /new\/view\.tsx:1[^]*HeroUI 3/)
  assert.match(read(root, 'old/view.tsx'), /@umstack\/react/)
  assert.equal(read(root, 'new/view.tsx'), source)
})

test('react-aria: leaves state styles, render functions and controlled parents', (t) => {
  const source = `import { Button, Checkbox, DialogTrigger, Popover } from 'react-aria-components'
export const View = () => (
  <>
    <DialogTrigger><Button>Open</Button><Popover>Text</Popover></DialogTrigger>
    <Checkbox className={({ isSelected }) => (isSelected ? 'on' : 'off')}>Agree</Checkbox>
  </>
)
`
  assertKept(t, 'react-aria', source, /`Button`[^\n]*DialogTrigger/, /`Checkbox`[^\n]*`className`/)
  assertKept(t, 'react-aria', "import { Checkbox } from 'react-aria-components'\nexport const View = () => <Checkbox>{({ isSelected }) => String(isSelected)}</Checkbox>\n", /`Checkbox`/)
})

test('stops before writing when work is not committed or a file cannot be read', (t) => {
  const source = "import { Button } from '@heroui/react'\nexport const View = () => <Button isLoading>Go</Button>\n"
  const root = commit(createProject(t, { 'a.tsx': source, 'b.tsx': source }))

  write(root, { 'notes.txt': 'not committed' })
  let before = snapshot(root)
  const dirty = run(root, 'codemod', 'heroui', '--write')
  assert.equal(dirty.status, 1)
  assert.match(dirty.stderr, /uncommitted changes. No files were changed/)
  assert.deepEqual(snapshot(root), before)

  chmodSync(join(root, 'b.tsx'), 0o000)
  const unreadable = run(root, 'codemod', 'heroui', '--write', '--allow-dirty')
  chmodSync(join(root, 'b.tsx'), 0o644)
  assert.equal(unreadable.status, 1)
  assert.match(unreadable.stderr, /Could not read b\.tsx[^]*No files were changed/)
  assert.deepEqual(snapshot(root), before)

  assert.equal(run(root, 'codemod', 'heroui', '--write', '--allow-dirty').status, 0)
  assert.match(read(root, 'a.tsx'), /<Button loading>/)
})

test('reports files with broken syntax or another encoding and leaves them', (t) => {
  const root = commit(createProject(t, {
    'broken.tsx': "import { Button } from '@heroui/react'\nexport const View = <Button\n",
    'latin.tsx': Buffer.from("import { Button } from '@heroui/react'\nexport const View = <Button isLoading>\xe9</Button>\n", 'latin1'),
  }))
  const before = snapshot(root)
  const { status, stdout } = run(root, 'codemod', 'heroui', '--write')
  assert.equal(status, 0)
  assert.match(stdout, /broken\.tsx:\d+ [^]*could not be parsed/)
  assert.match(stdout, /latin\.tsx:1 [^]*not UTF-8/)
  assert.deepEqual(snapshot(root), before)
})

test('lists the codemods and explains wrong input', (t) => {
  const root = createProject(t, {})
  assert.match(run(root, 'codemod', '--list').stdout, /heroui[^]*react-aria/)
  for (const [args, message] of [
    [[], /Missing codemod name\.\nAvailable: heroui, react-aria/],
    [['mui'], /Unknown codemod: mui/],
    [['heroui', '--wirte'], /Unknown option: --wirte/],
    [['heroui', 'missing'], /Not a directory: missing/],
  ]) {
    const { status, stderr } = run(root, 'codemod', ...args)
    assert.equal(status, 1)
    assert.match(stderr, message)
  }
})
