import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { transformSync } from '@babel/core'
import babelPluginReactCompiler from 'babel-plugin-react-compiler'
import { StrictMode, useState } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'
import { Button } from '../src/button.js'
import { Input } from '../src/input.js'
import { Pagination } from '../src/pagination.js'
import { Tab, TabList, TabPanel, Tabs } from '../src/tabs.js'

const srcDir = resolve(import.meta.dirname, '../src')

interface CompilerEvent {
  kind: string
  fnName?: string | null
  fnLoc?: { start: { line: number }; end: { line: number } } | null
}

/** A counter that nobody reads asks for a new render. The compiler sees no new input and shows the old result. */
const unreadCounter = /const \[\s*,\s*\w+\] = use(State|Reducer)\b/

/** The components and hooks that React Compiler changes, in the files where that can go wrong and in `button.tsx`. */
function compileSources() {
  return readdirSync(srcDir).filter(file => /\.tsx?$/.test(file)).flatMap(file => {
    const filename = resolve(srcDir, file)
    const code = readFileSync(filename, 'utf8')
    if (file !== 'button.tsx' && !unreadCounter.test(code)) return []
    const lines = code.split('\n')
    const events: CompilerEvent[] = []
    transformSync(code, {
      filename,
      configFile: false,
      babelrc: false,
      parserOpts: { plugins: ['typescript', 'jsx'] },
      plugins: [[babelPluginReactCompiler, { target: '19', logger: { logEvent: (_: string | null, event: CompilerEvent) => events.push(event) } }]],
    })
    return events.filter(event => event.kind === 'CompileSuccess' && event.fnLoc)
      .map(({ fnName, fnLoc }) => ({ name: `${file} ${fnName}`, source: lines.slice(fnLoc!.start.line - 1, fnLoc!.end.line).join('\n') }))
  })
}

describe('React Compiler compatibility', () => {
  afterEach(() => {
    document.body.replaceChildren()
  })

  it('leaves out every component that renders from an object that changes in place', () => {
    const compiled = compileSources()
    expect(compiled.map(({ name }) => name)).toContain('button.tsx Button')
    const stale = compiled.filter(({ source }) => unreadCounter.test(source))
    expect(stale.map(({ name }) => name), "start these with 'use no memo'").toEqual([])
    // Compiles every such component, which takes seconds on a busy computer.
  }, 30_000)

  it('preserves interactive behavior across re-renders', () => {
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)
    let clicks = 0

    function Demo() {
      const [page, setPage] = useState(1)
      const [name, setName] = useState('')
      return (
        <div>
          <Button onClick={() => { clicks += 1 }}>Click {clicks}</Button>
          <Input label="Name" value={name} onValueChange={setName} />
          <Pagination total={5} page={page} showControls onPageChange={setPage} />
          <Tabs defaultSelectedKey="one">
            <TabList>
              <Tab id="one">One</Tab>
              <Tab id="two">Two</Tab>
            </TabList>
            <TabPanel id="one">First</TabPanel>
            <TabPanel id="two">Second</TabPanel>
          </Tabs>
        </div>
      )
    }

    flushSync(() => root.render(<StrictMode><Demo /></StrictMode>))
    flushSync(() => container.querySelector<HTMLButtonElement>('button.btn')!.click())
    expect(clicks).toBe(1)
    flushSync(() => container.querySelector<HTMLButtonElement>('button[aria-label="Next page"]')!.click())
    expect(container.querySelector('[aria-current="page"]')?.textContent).toBe('2')
    flushSync(() => container.querySelector<HTMLButtonElement>('button[data-key="two"]')!.click())
    expect(container.querySelector<HTMLElement>('[role="tabpanel"][data-key="two"]')?.hidden).toBe(false)
    flushSync(() => root.unmount())
  })
})
