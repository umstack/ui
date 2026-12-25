import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { findPrivateText, isPublicGuide, readPublicChanges, readPublicGuides, toPublicMarkdown } from '../public-docs.ts'

const repository = fileURLToPath(new URL('../../', import.meta.url))
const temporary = []
after(() => temporary.forEach(folder => rmSync(folder, { recursive: true })))

function repositoryWith(files) {
  const root = mkdtempSync(join(tmpdir(), 'public-docs-'))
  temporary.push(root)
  for (const folder of ['docs/components', '.changeset']) mkdirSync(join(root, folder), { recursive: true })
  for (const [path, text] of Object.entries({ 'CHANGELOG.md': '# Changelog\n', ...files })) writeFileSync(join(root, path), text)
  return root
}

test('only guides for users of the components are public', () => {
  const published = readPublicGuides(repository).map(guide => guide.path)
  assert.deepEqual(published.filter(path => !path.startsWith('docs/components/')), ['docs/framework-support.md', 'docs/hooks.md'])
  // A new file in docs/ stays private until someone lists it.
  const others = readdirSync(join(repository, 'docs')).filter(name => name.endsWith('.md')).length
  assert.ok(others > 2)
  for (const path of ['docs/onboarding.md', 'docs/publishing.md', 'docs/AGENTS.md', 'docs/components/AGENTS.md', 'docs/decisions/2026-12-25-docs-site.md', 'docs/components/button/AGENTS.md']) {
    assert.equal(isPublicGuide(path), false, path)
  }
})

test('published text holds nothing private', () => {
  for (const { path, markdown } of readPublicGuides(repository)) {
    assert.deepEqual(findPrivateText(markdown), [], path)
    assert.doesNotMatch(markdown, /^#+ .*(?:verification|contributor)/im, path)
    assert.doesNotMatch(markdown, /\bpnpm (?:test|build|docs)|Playwright/i, path)
  }
})

test('private text of each kind is found, and public examples are not', () => {
  const secret = {
    'a local path': ['see /Users/someone/work', 'in /home/me/app', '`~/.npmrc`'],
    'an e-mail address': ['write to person@company.ua'],
    'a decision record': ['docs/decisions/2026-01-01-x.md'],
    'an agent folder': ['`.claude/hooks`', 'the .t3/worktrees folder'],
    'another project': ['copied from umsystem-ui', 'as in Documents.Api', 'the plagiarism app'],
    'words of the owner': ['the owner asked for it', 'owner’s request'],
    'a commit': ['at commit 0a1b2c3d', '`4308b031c`'],
    'a source path': ['`packages/core/src/dialog.ts`', 'packages/{web,react}/tests'],
  }
  for (const [label, texts] of Object.entries(secret)) {
    for (const text of texts) assert.deepEqual(findPrivateText(text).map(found => found.split(':')[0]), [label], text)
  }
  for (const text of ['ada@example.com', '+380671234567', '`12032024`', '@umstack/core', 'UA213223130000026007233566001', 'npm install @umstack/web@1.0.0', 'the owner of the value accepts it']) {
    assert.deepEqual(findPrivateText(text), [], text)
  }
})

test('contributor sections, comments and links to private files are removed', () => {
  const text = toPublicMarkdown('docs/components/a.md', `<!-- generated
by a tool -->
# A

See [the button](button/AGENTS.md), [parity](../heroui-parity.md) and [HTML](https://html.spec.whatwg.org).

## Verification boundary

Hidden.

### Hidden too

## Use

\`\`\`md
## Verification stays inside code [x](../secret.md)
\`\`\`

## 2026-01-01 review

Hidden.
`)
  assert.equal(text, `# A

See [the button](button/AGENTS.md), parity and [HTML](https://html.spec.whatwg.org).

## Use

\`\`\`md
## Verification stays inside code [x](../secret.md)
\`\`\`
`)
})

test('the build stops when a public file holds private text', () => {
  const guide = repositoryWith({ 'docs/hooks.md': '# Hooks\n\nSee /Users/someone/notes.\n' })
  assert.throws(() => readPublicGuides(guide), /docs\/hooks\.md cannot be published.*a local path/)
  const note = repositoryWith({ '.changeset/x.md': '---\n"@umstack/core": patch\n---\n\nThe owner asked for this.\n' })
  assert.throws(() => readPublicChanges(note), /\.changeset\/x\.md cannot be published.*words of the owner/)
})

test('release notes come without file names and without the text about how the file is kept', () => {
  const root = repositoryWith({
    '.changeset/README.md': '# About',
    '.changeset/secret-name.md': '---\n"@umstack/core": patch\n---\n\nFix the button.\n',
    'CHANGELOG.md': '# Changelog\n\nKept by a script.\n\n## 0.2.0\n\n### Fixes\n\n- **core:** b\n\n## 0.1.0\n\nReasons are in docs/decisions/.\n\n- **core:** a\n',
  })
  const { changesets, changelog } = readPublicChanges(root)
  assert.equal(changesets.length, 1)
  assert.doesNotMatch(JSON.stringify(changesets), /secret-name|About/)
  assert.equal(changelog, '## 0.2.0\n\n### Fixes\n\n- **core:** b\n\n## 0.1.0\n\n- **core:** a\n')
})
