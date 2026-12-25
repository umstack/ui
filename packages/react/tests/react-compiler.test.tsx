import { readFileSync } from 'node:fs'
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

function compileWithReactCompiler(filename: string) {
  const fullPath = resolve(srcDir, filename)
  const code = readFileSync(fullPath, 'utf8')
  const result = transformSync(code, {
    filename: fullPath,
    configFile: false,
    babelrc: false,
    parserOpts: { plugins: ['typescript', 'jsx'] },
    plugins: [[babelPluginReactCompiler, { target: '19' }]],
  })
  return result?.code ?? ''
}

describe('React Compiler compatibility', () => {
  afterEach(() => {
    document.body.replaceChildren()
  })

  it('compiles pure React adapter components with react/compiler-runtime memoization', () => {
    const components = [
      'button.tsx',
      'modal.tsx',
      'pagination.tsx',
      'tabs.tsx',
      'alert.tsx',
      'badge.tsx',
      'card.tsx',
      'command-palette.tsx',
      'product-tour.tsx',
    ]
    for (const file of components) {
      const compiled = compileWithReactCompiler(file)
      expect(compiled, `${file} should import react/compiler-runtime`).toContain('react/compiler-runtime')
      expect(compiled, `${file} should emit memo cache calls`).toMatch(/\b_c\(\d+\)/)
    }
  })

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
