import { describe, expect, it, vi } from 'vitest'
import { CascadingSelectState } from '../cascading-select.js'
import type { CascadingSelectOption } from '../cascading-select.js'

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

describe('CascadingSelect core logic', () => {
  it('ignores late responses from superseded parent selections', async () => {
    const req1 = deferred<readonly CascadingSelectOption[]>()
    const req2 = deferred<readonly CascadingSelectOption[]>()
    const signals: AbortSignal[] = []

    const state = new CascadingSelectState('cs1', {
      levels: [
        {
          id: 'faculty',
          label: 'Faculty',
          options: [
            { value: 'cs', label: 'Computer Science' },
            { value: 'math', label: 'Mathematics' },
          ],
        },
        {
          id: 'department',
          label: 'Department',
          loadOptions: (parents, signal) => {
            signals.push(signal)
            return parents[0] === 'cs' ? req1.promise : req2.promise
          },
        },
      ],
    })

    const notify = vi.fn()
    state.setAsyncListener(notify)

    state.select(0, 'cs')
    expect(state.view.levels[1]!.status).toBe('loading')

    // User quickly switches to Mathematics before CS response returns
    state.select(0, 'math')
    expect(signals[0]!.aborted).toBe(true)
    expect(signals[1]!.aborted).toBe(false)

    // Fast response for Mathematics arrives first
    req2.resolve([{ value: 'algebra', label: 'Algebra' }])
    await Promise.resolve()
    await Promise.resolve()
    expect(state.view.levels[1]!.options.map(o => o.value)).toEqual(['algebra'])

    // Late response for CS arrives afterwards and MUST be ignored
    req1.resolve([{ value: 'ai', label: 'Artificial Intelligence' }])
    await Promise.resolve()
    await Promise.resolve()
    expect(state.view.levels[1]!.options.map(o => o.value)).toEqual(['algebra'])
    expect(notify).toHaveBeenCalledTimes(1)
  })

  it('reports loading error and retries cleanly', async () => {
    let attempts = 0
    const state = new CascadingSelectState('cs2', {
      levels: [
        { id: 'faculty', label: 'Faculty', options: [{ value: 'law', label: 'Law' }] },
        {
          id: 'department',
          label: 'Department',
          loadOptions: async () => {
            attempts++
            if (attempts === 1) throw new Error('Network offline')
            return [{ value: 'civil', label: 'Civil Law' }]
          },
        },
      ],
    })

    state.select(0, 'law')
    await Promise.resolve()
    await Promise.resolve()
    expect(state.view.levels[1]!.status).toBe('error')
    // The raw exception text is for developers, not for the person who fills in the form.
    expect(state.view.levels[1]!.error).toBe('Could not load Department. Try again.')

    state.retry(1)
    await Promise.resolve()
    await Promise.resolve()
    expect(state.view.levels[1]!.status).toBe('ready')
    expect(state.view.levels[1]!.options.map(o => o.value)).toEqual(['civil'])
  })

  it('clears deeper levels when an upper level changes and supports static nested trees', () => {
    const state = new CascadingSelectState('cs3', {
      levels: [
        {
          id: 'faculty',
          label: 'Факультет',
          options: [
            {
              value: 'f1',
              label: 'ФІОТ',
              children: [
                { value: 'd1', label: 'ІПІ', children: [{ value: 'g1', label: 'ІП-21' }] },
              ],
            },
            {
              value: 'f2',
              label: 'ФПМ',
              children: [{ value: 'd2', label: 'ПМ', children: [{ value: 'g2', label: 'КМ-21' }] }],
            },
          ],
        },
        { id: 'department', label: 'Кафедра' },
        { id: 'group', label: 'Група' },
      ],
    })

    state.select(0, 'f1')
    state.select(1, 'd1')
    state.select(2, 'g1')
    expect(state.values).toEqual(['f1', 'd1', 'g1'])

    state.select(0, 'f2')
    expect(state.values).toEqual(['f2', '', ''])
    expect(state.view.levels[1]!.options.map(o => o.value)).toEqual(['d2'])
    expect(state.view.levels[2]!.options).toEqual([])
  })

  it('starts an interrupted level again after the field was disconnected', async () => {
    const answers: ((options: { value: string; label: string }[]) => void)[] = []
    const signals: AbortSignal[] = []
    const state = new CascadingSelectState('cs4', {
      levels: [{
        id: 'group',
        label: 'Group',
        loadOptions: (_, signal) => {
          signals.push(signal)
          return new Promise(resolve => { answers.push(resolve) })
        },
      }],
    })
    expect(state.load()).toBe(true)
    state.dispose()
    expect(signals[0]!.aborted).toBe(true)

    expect(state.load()).toBe(true)
    answers[0]!([{ value: 'old', label: 'Old' }])
    answers[1]!([{ value: 'new', label: 'New' }])
    await Promise.resolve()
    await Promise.resolve()
    expect(state.view.levels[0]!.options.map(option => option.value)).toEqual(['new'])
  })

  it('reports a stored child of another parent once, and never empties a field nobody may change', () => {
    const levels = [
      { id: 'faculty', label: 'Faculty', options: [
        { value: 'law', label: 'Law', children: [{ value: 'civil', label: 'Civil law' }] },
        { value: 'it', label: 'IT', children: [{ value: 'ai', label: 'AI' }] },
      ] },
      { id: 'department', label: 'Department' },
    ]
    const state = new CascadingSelectState('cs5', { levels, value: ['law', 'ai'] })
    expect(state.takeCorrection()).toEqual(['law', ''])
    expect(state.view.error).toContain('Department')
    expect(state.takeCorrection()).toBeUndefined()

    const readOnly = new CascadingSelectState('cs6', { levels, value: ['law', 'ai'], readOnly: true })
    expect(readOnly.takeCorrection()).toBeUndefined()
    expect(readOnly.view.levels[1]!.hiddenValue).toBe('ai')
  })
})
