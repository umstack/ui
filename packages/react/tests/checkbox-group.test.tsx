import { act, Activity, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { checkboxGroupContract } from '../../core/test-support/checkbox-group-contract.js'
import type { CheckboxGroupTestOptions } from '../../core/test-support/checkbox-group-contract.js'
import { CheckboxGroup } from '../src/checkbox-group.js'
import { Checkbox } from '../src/checkbox.js'
import { DateInput } from '../src/date-input.js'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
})
afterEach(() => {
  vi.useRealTimers()
})

function Demo({ options }: { options: CheckboxGroupTestOptions }) {
  return (
    <form noValidate={options.noValidate}>
      <CheckboxGroup {...options.group}>
        {options.items?.map(item => (
          <div key={item.value}>
            <Checkbox {...item}>
              <strong>{item.label ?? item.value}</strong>
            </Checkbox>
          </div>
        ))}
        {options.nested && (
          <CheckboxGroup name="inner" label="Inner" description="Inner help">
            <Checkbox value="a">Inner a</Checkbox>
          </CheckboxGroup>
        )}
      </CheckboxGroup>
      <button type="submit">Submit</button>
      <button type="reset">Reset</button>
    </form>
  )
}

const testGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
const runAct = async (fn: () => void | Promise<void>) => {
  testGlobal.IS_REACT_ACT_ENVIRONMENT = true
  try {
    await act(fn)
  } finally {
    delete testGlobal.IS_REACT_ACT_ENVIRONMENT
  }
}

checkboxGroupContract('React', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let current = { ...initial }

  const flush = () =>
    runAct(async () => {
      vi.runAllTimers()
      await Promise.resolve()
      await Promise.resolve()
    })

  const draw = async () => {
    await runAct(async () => {
      root.render(
        <StrictMode>
          <Demo options={current} />
        </StrictMode>,
      )
    })
    await flush()
  }

  await draw()

  return {
    container,
    flush,
    update: async next => {
      current = { ...current, ...next }
      await draw()
    },
    destroy: () =>
      runAct(async () => {
        root.unmount()
      }),
  }
})

it('takes back browser validation that the form turned on while Activity hid the fields', async () => {
  const container = document.createElement('div')
  const form = document.createElement('form')
  form.noValidate = true
  form.append(container)
  document.body.append(form)
  const root = createRoot(container)
  const draw = (mode: 'visible' | 'hidden') => runAct(() => {
    root.render(
      <Activity mode={mode}>
        <CheckboxGroup label="Days" required><Checkbox value="mon">Monday</Checkbox></CheckboxGroup>
        <DateInput label="Start" required />
      </Activity>,
    )
  })
  const required = () => [container.querySelector('input[type="checkbox"]')!, container.querySelector('.date-input-proxy')!].map(input => input.matches(':required'))
  await draw('visible')
  expect(required()).toEqual([false, false])
  await draw('hidden')
  form.noValidate = false
  await draw('visible')
  expect(required()).toEqual([true, true])
  await runAct(() => { root.unmount() })
  form.remove()
})
