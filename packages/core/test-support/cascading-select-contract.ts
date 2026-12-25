import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CascadingSelectLevel, CascadingSelectOptions } from '../src/cascading-select.js'

export interface CascadingSelectContractProps
  extends Omit<CascadingSelectOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  onValueChange?: (value: string[]) => void
}

export interface CascadingSelectHarness {
  update(props: CascadingSelectContractProps): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

function makeLevels(failFirst = false): CascadingSelectLevel[] {
  let deptAttempts = 0
  return [
    {
      id: 'faculty',
      label: 'Faculty',
      name: 'faculty',
      options: [
        { value: 'science', label: 'Science' },
        { value: 'arts', label: 'Arts' },
      ],
    },
    {
      id: 'department',
      label: 'Department',
      name: 'department',
      loadOptions: async ([faculty]) => {
        deptAttempts++
        if (failFirst && deptAttempts === 1) throw new Error('Department service down')
        if (faculty === 'science') return [{ value: 'math', label: 'Mathematics' }]
        if (faculty === 'arts') return [{ value: 'music', label: 'Music' }]
        return []
      },
    },
    {
      id: 'group',
      label: 'Group',
      name: 'group',
      loadOptions: async ([, dept]) => {
        if (dept === 'math') return [{ value: 'ma-11', label: 'MA-11' }]
        if (dept === 'music') return [{ value: 'mu-11', label: 'MU-11' }]
        return []
      },
    },
  ]
}

/** Shared CascadingSelect contract mounted inside a native form across all seven adapters. */
export function cascadingSelectContract(
  name: string,
  mount: (host: HTMLElement, props: CascadingSelectContractProps) => CascadingSelectHarness | Promise<CascadingSelectHarness>,
  { controlled = true } = {},
) {
  describe(`${name} CascadingSelect`, () => {
    let host: HTMLElement
    let app: CascadingSelectHarness | undefined

    const start = async (props: CascadingSelectContractProps) => {
      app = await mount(host, props)
      await app.flush()
      return app
    }
    const settle = async () => {
      await app!.flush()
      await vi.advanceTimersByTimeAsync(0)
      await app!.flush()
      await Promise.resolve()
      await app!.flush()
    }
    const form = () => host.querySelector('form')!
    const selectAt = (idx: number) => host.querySelector<HTMLSelectElement>(`.cascading-select-control[data-level-index="${idx}"]`)!
    const choose = async (idx: number, val: string) => {
      const sel = selectAt(idx)
      sel.value = val
      sel.dispatchEvent(new Event('change', { bubbles: true }))
      await settle()
    }

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      host = document.createElement('div')
      document.body.append(host)
    })
    afterEach(async () => {
      await app?.destroy()
      app = undefined
      document.body.replaceChildren()
      vi.useRealTimers()
    })

    it('cascades through faculty, department, and group and submits all levels in FormData', async () => {
      await start({ label: 'Academic unit', levels: makeLevels(), required: true })
      expect(selectAt(1).disabled).toBe(true)
      expect(selectAt(2).disabled).toBe(true)

      await choose(0, 'science')
      expect(selectAt(1).disabled).toBe(false)
      expect([...selectAt(1).options].map(o => o.value)).toEqual(['', 'math'])

      await choose(1, 'math')
      expect(selectAt(2).disabled).toBe(false)

      await choose(2, 'ma-11')
      const data = new FormData(form())
      expect([data.get('faculty'), data.get('department'), data.get('group')]).toEqual(['science', 'math', 'ma-11'])
      expect(form().checkValidity()).toBe(true)

      // Switching faculty clears department & group
      await choose(0, 'arts')
      expect([selectAt(0).value, selectAt(1).value, selectAt(2).value]).toEqual(['arts', '', ''])
    })

    it('shows load error and recovers on retry', async () => {
      await start({ label: 'Academic unit', levels: makeLevels(true) })
      await choose(0, 'science')
      const retry = host.querySelector<HTMLButtonElement>('[data-cascade-retry="1"]')!
      expect(retry).not.toBeNull()
      expect(host.querySelector('.cascading-select-level-error')?.textContent).toContain('Department service down')

      retry.click()
      await settle()
      expect(host.querySelector('[data-cascade-retry="1"]')).toBeNull()
      expect([...selectAt(1).options].map(o => o.value)).toEqual(['', 'math'])
    })

    it('supports form reset, disabled, and readOnly', async () => {
      const levels = makeLevels()
      const view = await start({ label: 'Academic unit', levels })
      await choose(0, 'science')
      expect(selectAt(0).value).toBe('science')

      form().reset()
      await settle()
      expect(selectAt(0).value).toBe('')
      expect(selectAt(1).disabled).toBe(true)

      await view.update({ label: 'Academic unit', levels, disabled: true })
      await settle()
      expect(selectAt(0).disabled).toBe(true)

      await view.update({ label: 'Academic unit', levels, defaultValue: ['science', '', ''], readOnly: true })
      await settle()
      expect(selectAt(0).disabled).toBe(true)
    })

    it.runIf(controlled)('respects controlled value', async () => {
      const onValueChange = vi.fn()
      const levels = makeLevels()
      const props: CascadingSelectContractProps = { label: 'Academic unit', levels, value: ['science', '', ''], onValueChange }
      const view = await start(props)
      await choose(0, 'arts')
      expect(onValueChange).toHaveBeenCalledWith(['arts', '', ''])
      expect(selectAt(0).value).toBe('science')

      await view.update({ ...props, value: ['arts', '', ''] })
      await settle()
      expect(selectAt(0).value).toBe('arts')
    })
  })
}
