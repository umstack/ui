import { glob, readFile } from 'node:fs/promises'
import { extname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { codeBlocks, compiledFrameworks, compileExamples } from './compile-examples.mjs'
import { SAMPLE_SNIPPETS } from '../playground/src/views/agent-tools-samples.ts'

const root = fileURLToPath(new URL('../', import.meta.url))
const examples = Object.fromEntries(compiledFrameworks.map(framework => [framework, []]))
const languages = { vue: ['vue'], svelte: ['svelte'], angular: ['ts'] }

const files = async pattern => (await Array.fromAsync(glob(pattern, { cwd: root }))).sort()

for (const framework of compiledFrameworks) {
  for (const file of await files(`skills/umstack-${framework}/**/*.md`)) {
    for (const { code, line } of await codeBlocks(`${root}/${file}`, languages[framework] ?? ['tsx'])) {
      examples[framework].push({ name: `${file}:${line}`, code })
    }
  }
  examples[framework].push({ name: `the good ${framework} sample in playground/src/views/agent-tools-samples.ts`, code: SAMPLE_SNIPPETS[framework].good })
}

const headings = { Remix: 'remix', React: 'react', Vue: 'vue', Svelte: 'svelte', Solid: 'solid', Angular: 'angular' }
for (const file of await files('docs/components/*/AGENTS.md')) {
  for (const { code, heading } of await codeBlocks(`${root}/${file}`, ['tsx', 'vue', 'svelte', 'ts'])) {
    const framework = headings[heading]
    if (framework) examples[framework].push({ name: `${file} (${heading})`, code })
  }
}

const tasks = JSON.parse(await readFile(`${root}/evals/agent-screens/tasks.json`, 'utf8'))
for (const file of await files('evals/agent-screens/fixtures/good/*')) {
  const task = tasks.find(({ id }) => file.endsWith(`/${id}${extname(file)}`))
  if (!task) throw new Error(`${file} belongs to no task.`)
  examples[task.framework]?.push({ name: file, code: await readFile(`${root}/${file}`, 'utf8') })
}

const check = async framework => {
  const problems = await compileExamples(framework, examples[framework])
  return `${framework}: ${examples[framework].length} examples ${problems ? `do not compile\n${problems}\n` : 'compile'}`
}
// Three compilers at a time, so that a run does not take over the computer.
const results = []
for (let i = 0; i < compiledFrameworks.length; i += 3) results.push(...await Promise.all(compiledFrameworks.slice(i, i + 3).map(check)))
console.log(results.join('\n'))
if (results.some(result => result.includes('do not compile'))) {
  console.error('Fix the examples above. They must compile against the built packages, so run `pnpm build` first.')
  process.exitCode = 1
}
