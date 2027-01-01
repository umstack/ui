import * as runtime from '@remix-run/component'
import type { Handle, RemixNode } from '@remix-run/component'
import * as jsxRuntime from '@remix-run/component/jsx-runtime'
import { afterEach, expect, it } from 'vitest'
import ts from 'typescript'
import templates from 'virtual:umstack-cli-templates'
import { cliTemplatesContract, type CounterTemplateProps, type ToggleTemplateProps } from '../../../core/test-support/cli-templates-contract.js'
import copiedCounter from '../../../cli/tests/fixtures/migrate/before/components/counter.tsx?raw'
import migratedCounter from '../../../cli/tests/fixtures/migrate/after/components/counter.tsx?raw'
import migratedPage from '../../../cli/tests/fixtures/migrate/after/src/remix-page.tsx?raw'

type Template<Props> = (handle: Handle<Props>) => () => RemixNode
const { Counter } = templates.counter as { Counter: Template<CounterTemplateProps> }
const { Toggle } = templates.toggle as { Toggle: Template<ToggleTemplateProps> }

let root: ReturnType<typeof runtime.createRoot>
afterEach(() => { root?.dispose(); document.body.replaceChildren() })

type Components<Props> = Record<string, (handle: Handle<Props>) => () => RemixNode>

function load<Props>(source: string, modules: Record<string, unknown> = {}): Components<Props> {
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, jsxImportSource: '@remix-run/component' },
  })
  const exports: Components<Props> = {}
  const require = (id: string) => {
    if (id === '@remix-run/component') return runtime
    if (id === '@remix-run/component/jsx-runtime') return jsxRuntime
    if (id in modules) return modules[id]
    throw new Error(`Unexpected generated dependency: ${id}`)
  }
  // Execute only our checked-in fixtures, against the actual Remix runtime.
  new Function('require', 'exports', outputText)(require, exports)
  return exports
}

function mount<Props>(view: (props: Props) => RemixNode) {
  return (props: Props) => {
    const container = document.createElement('div')
    document.body.append(container)
    const app = runtime.createRoot(container)
    const update = (next: Props) => {
      app.render(view(next))
      app.flush()
    }
    update(props)
    return { container, update, flush: () => app.flush(), destroy: () => app.dispose() }
  }
}

cliTemplatesContract('remix', { counter: mount(props => <Counter {...props} />), toggle: mount(props => <Toggle {...props} />) })

// packages/cli/tests/migrate.test.mjs proves that `library migrate` turns the "before" files into these.
it('components migrated by the CLI run on the current runtime, unlike the copies they came from', () => {
  const Copied = load<{ setup: { initial?: number } }>(copiedCounter).Counter!
  const container = document.createElement('div')
  document.body.append(container)
  const broken = runtime.createRoot(container)
  const errors: unknown[] = []
  broken.addEventListener('error', event => { errors.push((event as ErrorEvent).error) })
  broken.render(<Copied setup={{ initial: 3 }} />)
  broken.flush()
  expect(String(errors[0])).toMatch(/TypeError/)
  broken.dispose()

  const Page = load<{ name: string }>(migratedPage, { '../components/counter': load(migratedCounter) }).Page!
  root = runtime.createRoot(container)
  root.render(<Page name="Visitors" />)
  root.flush()
  expect(container.querySelector('section')!.dataset.tone).toBe('info')
  expect(container.querySelector('section > button')!.textContent).toBe('Visitors')
  expect(container.querySelector('p')!.textContent).toBe('Visits: 5')
  const [increase] = container.querySelectorAll<HTMLButtonElement>('section div button')
  increase!.click()
  root.flush()
  expect(container.querySelector('span')!.textContent).toBe('4')
})
