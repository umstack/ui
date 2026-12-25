import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const executable = fileURLToPath(new URL('../dist/index.js', import.meta.url))

function createRepo(t, files) {
  const root = mkdtempSync(join(tmpdir(), 'umstack-codemod-test-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  for (const [name, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, name)), { recursive: true })
    writeFileSync(join(root, name), content)
  }
  const git = (...args) => {
    const res = spawnSync(
      'git',
      ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...args],
      { cwd: root, encoding: 'utf8' },
    )
    assert.equal(res.status, 0, res.stderr)
  }
  git('init', '--quiet')
  git('add', '--all')
  git('commit', '--quiet', '--allow-empty', '--message', 'init')
  return root
}

function runCli(root, ...args) {
  const result = spawnSync(process.execPath, [executable, ...args], {
    cwd: root,
    encoding: 'utf8',
    timeout: 20_000,
  })
  assert.ifError(result.error)
  return result
}

test('codemod --list prints HeroUI and React Aria codemods', (t) => {
  const root = createRepo(t, {})
  const result = runCli(root, 'codemod', '--list')
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, /heroui/)
  assert.match(result.stdout, /react-aria/)
})

test('HeroUI codemod previews safely, transforms imports and props, reports manual items, and is idempotent', (t) => {
  const before = `import {
  Button,
  Checkbox,
  CircularProgress,
  HeroUIProvider,
  Input,
  Modal,
  ModalBody,
  ModalContent,
  ModalHeader,
  Tooltip,
  ToggleButton,
  useDisclosure,
} from '@heroui/react'

export function FormView({ onSave }: { onSave: (event: unknown) => void }) {
  const modal = useDisclosure()
  return (
    <HeroUIProvider>
      <Input label="Name" isRequired isReadOnly isInvalid />
      <Checkbox isSelected defaultSelected isIndeterminate>Agree</Checkbox>
      <Tooltip content="Hint" isDisabled><Button isIconOnly isLoading onPress={() => modal.onOpen()}>Go</Button></Tooltip>
      <Button isDisabled onPress={onSave} classNames={{ base: 'x' }}>Save</Button>
      <ToggleButton isSelected>Pinned</ToggleButton>
      <CircularProgress aria-label="Loading" />
      <Modal isOpen={modal.isOpen} isDismissable={false} isKeyboardDismissDisabled>
        <ModalContent>
          <ModalHeader>Title</ModalHeader>
          <ModalBody>Body</ModalBody>
        </ModalContent>
      </Modal>
    </HeroUIProvider>
  )
}
`
  const root = createRepo(t, { 'src/form.tsx': before })

  // 1. Dry run previews without modifying the file
  const preview = runCli(root, 'codemod', 'heroui')
  assert.equal(preview.status, 0, preview.stderr)
  assert.match(preview.stdout, /1 file would change/)
  assert.match(preview.stdout, /This was a dry run/)
  assert.equal(readFileSync(join(root, 'src/form.tsx'), 'utf8'), before)

  // 2. Write transforms supported imports/props and reports manual cases
  const written = runCli(root, 'codemod', 'heroui', '--write')
  assert.equal(written.status, 0, written.stderr)
  assert.match(written.stdout, /1 file changed/)
  assert.match(written.stdout, /HeroUIProvider/)
  assert.match(written.stdout, /ModalContent/)
  assert.match(written.stdout, /classNames/)
  assert.match(written.stdout, /PressEvent/)
  assert.match(written.stdout, /useDisclosure/)

  const after = readFileSync(join(root, 'src/form.tsx'), 'utf8')
  assert.match(after, /from '@umstack\/react'/)
  assert.match(after, /import \{ HeroUIProvider, ModalContent \} from '@heroui\/react'/)
  assert.match(after, /<Input label="Name" required readOnly validationState="invalid" \/>/)
  assert.match(after, /<Checkbox checked defaultChecked indeterminate>Agree<\/Checkbox>/)
  // Tooltip keeps isDisabled; ToggleButton keeps isSelected!
  assert.match(after, /<Tooltip content="Hint" isDisabled>/)
  assert.match(after, /<ToggleButton isSelected>Pinned<\/ToggleButton>/)
  // Zero-arg onPress becomes onClick; event-taking onPress stays for manual check
  assert.match(after, /<Button iconOnly loading onClick=\{\(\) => modal\.onOpen\(\)\}>Go<\/Button>/)
  assert.match(after, /<Button disabled onPress=\{onSave\} classNames=\{\{ base: 'x' \}\}>Save<\/Button>/)
  // CircularProgress renamed to ProgressCircle
  assert.match(after, /<ProgressCircle aria-label="Loading" \/>/)
  assert.match(after, /<Modal open=\{modal\.isOpen\} dismissable=\{false\} keyboardDismissDisabled>/)

  // 3. Running a second time produces 0 changes (idempotent)
  const second = runCli(root, 'codemod', 'heroui', '--write', '--allow-dirty')
  assert.equal(second.status, 0, second.stderr)
  assert.match(second.stdout, /0 files changed/)
  assert.equal(readFileSync(join(root, 'src/form.tsx'), 'utf8'), after)
})

test('React Aria codemod renames components and props, flags render props, and is idempotent', (t) => {
  const before = `import {
  Button,
  Checkbox,
  Column,
  DialogTrigger,
  ListBox,
  ListBoxItem,
  NumberField,
  Separator,
  Switch,
} from 'react-aria-components'

export function View({ toggle, setVal }: { toggle: (v: boolean) => void; setVal: (v: boolean) => void }) {
  return (
    <DialogTrigger>
      <Button isDisabled onPress={() => toggle(true)} className={({ isPressed }) => (isPressed ? 'a' : 'b')}>
        Save
      </Button>
      <Checkbox isSelected onChange={setVal}>Accept</Checkbox>
      <Switch isSelected onChange={setVal}>Emails</Switch>
      <NumberField isRequired />
      <Separator />
      <Column>Name</Column>
      <ListBox>
        <ListBoxItem>{({ isSelected }) => (isSelected ? 'Yes' : 'No')}</ListBoxItem>
      </ListBox>
    </DialogTrigger>
  )
}
`
  const root = createRepo(t, { 'src/aria.tsx': before })

  const preview = runCli(root, 'codemod', 'react-aria')
  assert.equal(preview.status, 0, preview.stderr)
  assert.match(preview.stdout, /1 file would change/)
  assert.equal(readFileSync(join(root, 'src/aria.tsx'), 'utf8'), before)

  const written = runCli(root, 'codemod', 'react-aria', '--write')
  assert.equal(written.status, 0, written.stderr)
  assert.match(written.stdout, /DialogTrigger/)
  assert.match(written.stdout, /render function/)
  assert.match(written.stdout, /render-prop child/)
  assert.match(written.stdout, /Switch/)

  const after = readFileSync(join(root, 'src/aria.tsx'), 'utf8')
  assert.match(after, /from '@umstack\/react'/)
  assert.match(after, /import \{ DialogTrigger \} from 'react-aria-components'/)
  assert.match(after, /<Button disabled onClick=\{\(\) => toggle\(true\)\}/)
  assert.match(after, /<Checkbox checked onValueChange=\{setVal\}>Accept<\/Checkbox>/)
  assert.match(after, /<Switch checked onChange=\{setVal\}>Emails<\/Switch>/)
  assert.match(after, /<NumberInput required \/>/)
  assert.match(after, /<Divider \/>/)
  assert.match(after, /<TableColumn>Name<\/TableColumn>/)
  assert.match(after, /<Listbox>/)
  assert.match(after, /<ListboxItem>/)

  // Second run is a clean no-op
  const second = runCli(root, 'codemod', 'react-aria', '--write', '--allow-dirty')
  assert.equal(second.status, 0, second.stderr)
  assert.match(second.stdout, /0 files changed/)
  assert.equal(readFileSync(join(root, 'src/aria.tsx'), 'utf8'), after)
})

test('codemod refuses dirty git tree unless --allow-dirty is given, and works via migrate --only', (t) => {
  const before = "import { Button } from '@heroui/button'\nexport const A = () => <Button isLoading>Go</Button>\n"
  const root = createRepo(t, { 'src/a.tsx': before })
  writeFileSync(join(root, 'untracked.txt'), 'dirty')

  const refused = runCli(root, 'codemod', 'heroui', '--write')
  assert.equal(refused.status, 1)
  assert.match(refused.stderr, /uncommitted changes/)
  assert.equal(readFileSync(join(root, 'src/a.tsx'), 'utf8'), before)

  const viaMigrate = runCli(root, 'migrate', '--only', 'from-heroui', '--write', '--allow-dirty')
  assert.equal(viaMigrate.status, 0, viaMigrate.stderr)
  assert.match(readFileSync(join(root, 'src/a.tsx'), 'utf8'), /<Button loading>Go<\/Button>/)
})
